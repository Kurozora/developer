---
description: Production best practices for KurozoraKit v2.0.0 — singleton DI, secure TokenProvider, offline & session hooks, Identity-to-Detail hydration, Mock Mode, logging, ProGuard, and WebSocket lifecycle.
---

# Best Practices

Recommended architecture, security, performance, and testing patterns for building production Android and JVM apps with KurozoraKit v2.0.0+.

## 1. Maintain a Single `KurozoraKit` Instance

Build one `KurozoraKit` instance for the lifetime of your application so Ktor reuses its HTTP connection pool and logging sinks cleanly.

```kotlin
import android.app.Application
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.RotationStrategy
import java.io.File

class KurozoraApplication : Application() {

    lateinit var kurozoraKit: KurozoraKit
        private set

    override fun onCreate() {
        super.onCreate()
        kurozoraKit = KurozoraKit.Builder()
            .apiKey(BuildConfig.KUROZORA_API_KEY)
            .platform(AndroidPlatform)
            .userAgent(appUserAgent(this))
            .tokenProvider(SecureTokenProvider(this))
            .isOnline { connectivityMonitor.isConnected() }
            .onSessionExpired { sessionManager.handleExpiredSession() }
            .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
            .consoleLogging(BuildConfig.DEBUG)
            .fileLogging(
                path = File(filesDir, "logs/kurozora.log").absolutePath,
                maxSize = 5 * 1024 * 1024,
                maxBackupFiles = 3,
                rotationStrategy = RotationStrategy.SIZE_AND_DAILY
            )
            .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
            .maxRetries(3)
            .build()
    }
}
```

## 2. Dependency Injection (Hilt / Koin)

Prefer constructor injection over global singletons so ViewModels and repositories remain easy to test.

### Hilt

```kotlin
@Module
@InstallIn(SingletonComponent::class)
object KurozoraModule {

    @Provides
    @Singleton
    fun providePlatform(): Platform = AndroidPlatform

    @Provides
    @Singleton
    fun provideTokenProvider(@ApplicationContext context: Context): TokenProvider =
        SecureTokenProvider(context)

    @Provides
    @Singleton
    fun provideKurozoraKit(
        platform: Platform,
        userAgent: UserAgent,
        tokenProvider: TokenProvider,
        connectivityMonitor: ConnectivityMonitor,
        sessionManager: SessionManager,
    ): KurozoraKit = KurozoraKit.Builder()
        .apiKey(BuildConfig.KUROZORA_API_KEY)
        .platform(platform)
        .userAgent(userAgent)
        .tokenProvider(tokenProvider)
        .isOnline { connectivityMonitor.isConnected() }
        .onSessionExpired { sessionManager.handleExpiredSession() }
        .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
        .build()
}
```

### Koin

```kotlin
val kurozoraModule = module {
    single<Platform> { AndroidPlatform }
    single<TokenProvider> { SecureTokenProvider(androidContext()) }
    single {
        KurozoraKit.Builder()
            .apiKey(BuildConfig.KUROZORA_API_KEY)
            .platform(get())
            .userAgent(get())
            .tokenProvider(get())
            .build()
    }
}
```

## 3. Implement a Secure `TokenProvider`

`TokenProvider` defines exactly two `suspend` methods (`saveToken(user: AccountUser)` and `getToken(): String?`), and all fields on `AccountUser` except `profileUrl` are non-null `String`s:

```kotlin
import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kurozorakit.api.AccountUser
import kurozorakit.api.TokenProvider

class SecureTokenProvider(context: Context) : TokenProvider {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs = EncryptedSharedPreferences.create(
        context,
        "kurozora_auth_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    override suspend fun saveToken(user: AccountUser) = withContext(Dispatchers.IO) {
        prefs.edit()
            .putString("user_id", user.id)
            .putString("username", user.username)
            .putString("token", user.token)
            .putString("profile_url", user.profileUrl)
            .putString("user_json", user.userJson)
            .apply()
    }

    override suspend fun getToken(): String? = withContext(Dispatchers.IO) {
        prefs.getString("token", null)
    }

    /** App-level helper invoked on sign-out or Builder.onSessionExpired. */
    fun clearSession() {
        prefs.edit().clear().apply()
    }
}
```

| Storage Option | Recommendation |
|----------------|----------------|
| `EncryptedSharedPreferences` / Tink DataStore | Recommended for production |
| Plain `SharedPreferences` | Never use in production |
| `DefaultTokenProvider` (in-memory) | Development/testing only |

## 4. Wire `isOnline` + `onSessionExpired` Together

Combine pre-flight offline checks with centralized 401 handling:

- **`isOnline`** prevents waiting 15–30 seconds for socket timeouts when the device is offline, immediately returning `KurozoraError.OfflineError`.
- **`onSessionExpired`** guarantees that any 401 response across all 27+ repositories triggers one unified logout/re-auth flow.

## 5. Use Identity-to-Detail Hydration Efficiently

List endpoints (`getShows()`, `getChartsAnime()`, `search()`, `getMyUpNextEpisodes()`) return lightweight identity objects (`id`, `type`, `href`). Hydrate them in bounded batches (`getShows(ids = ...)`, `getLiteratures(ids = ...)`, `getGames(ids = ...)`) rather than issuing N individual `getShow(id)` calls in a loop:

```kotlin
// Good: 1 batch request for 20 shows
val identities = kit.charts().getChartsAnime(limit = 20).getOrNull()?.data.orEmpty()
val shows = kit.show().getShows(ids = identities.map { it.id }).getOrNull()?.data.orEmpty()

// Avoid: N+1 loop of 20 separate HTTP calls
```

And only request the `relationships` you actually render on screen.

## 6. Handle All 9 `KurozoraError` Subtypes Exhaustively

Avoid catching non-existent error types; match the real 9 subtypes:

```kotlin
when (val error = result.error) {
    is KurozoraError.OfflineError -> showOfflineState()
    is KurozoraError.NetworkError -> showRetry("HTTP ${error.code}: ${error.message}")
    is KurozoraError.ApiError -> showError(error.message)
    is KurozoraError.AuthenticationError -> navigateToSignIn()
    is KurozoraError.NotFoundError -> showNotFound()
    is KurozoraError.RateLimitError -> scheduleRetry(error.retryAfter ?: 60)
    is KurozoraError.ValidationError -> showValidationError(error.message)
    is KurozoraError.StorageError -> showStorageError(error.message)
    is KurozoraError.UnknownError -> reportUnexpected(error)
}
```

## 7. Leverage `KurozoraKit.mock()` for Tests & Compose Previews

Replace brittle network stubs with KurozoraKit's built-in stateful offline simulator:

```kotlin
@Test
fun `toggles favorite offline`() = runTest {
    val kit = KurozoraKit.mock()

    val res = kit.user().updateMyFavorites(
        libraryKind = KKLibrary.Kind.SHOWS,
        modelIDs = listOf("1"),
        isFavorited = true
    )

    assertTrue(res.isSuccess)
    kit.mockState?.reset()
}
```

When testing against `KurozoraApiClient` directly with MockK, pass both `code` and `message` to `KurozoraError.NetworkError`:

```kotlin
val error = KurozoraError.NetworkError(code = 503, message = "Service unavailable")
```

See [Mock Mode](/sdk-kotlin/mock-mode) for status overrides, error injection, and Compose `@Preview` tips.

## 8. Manage `KKWebSocket` Lifecycle Cleanly <Badge type="tip" text="Next / master" />

If you use `kit.webSocket()`, connect it to your process lifecycle and network monitor so background sockets never drain battery:

- Call `ws.onForeground()` / `ws.onBackground()` from `ProcessLifecycleOwner`.
- Call `ws.onConnectivityChanged(isOnline)` from `ConnectivityManager.NetworkCallback`.
- Always balance `subscribeUserStatus(userId)` with `unsubscribeUserStatus(userId)` (for example, inside `DisposableEffect` in Compose).
- Call `ws.disconnect()` on user sign-out.

See [Real-Time WebSockets](/sdk-kotlin/realtime) for complete integration examples.

## 9. Multi-Sink Logging & In-App Debug Overlays

Keep a reference to a `MemoryBufferSink` and register it via `customSink(...)` when building an in-app log viewer (instead of looking for static buffer methods on `KurozoraLogger`):

```kotlin
val memorySink = MemoryBufferSink(capacity = 500)

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
    .consoleLogging(BuildConfig.DEBUG)
    .fileLogging(
        path = File(context.filesDir, "logs/kurozora.log").absolutePath,
        maxSize = 5 * 1024 * 1024,
        maxBackupFiles = 3,
        rotationStrategy = RotationStrategy.SIZE_AND_DAILY
    )
    .customSink(memorySink)
    .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
    .build()

// Snapshot or collect reactively in a Compose debug overlay
val recentPackets: List<LogPacket> = memorySink.snapshot()
val livePacketsFlow: Flow<List<LogPacket>> = memorySink.logFlow
```

See [Logging](/sdk-kotlin/logging) for full sink configuration and automatic header redaction details.

## 10. ProGuard / R8 Rules

Include these rules in `proguard-rules.pro` for minified release builds:

```text
# KurozoraKit
-keep class kurozorakit.** { *; }
-keep interface kurozorakit.** { *; }

# Kotlinx Serialization
-keepattributes *Annotation*, InnerClasses, Signature
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}
-keep,includedescriptorclasses class kurozorakit.**$$serializer { *; }
-keepclassmembers class kurozorakit.** {
    *** Companion;
}
-keepclasseswithmembers class kurozorakit.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Ktor & Kotlinx libraries
-keep class io.ktor.** { *; }
-dontwarn io.ktor.**
-keep class kotlinx.datetime.** { *; }
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}
```

## Summary Checklist

| Practice | Recommendation |
|----------|----------------|
| SDK Lifecycle | Single `KurozoraKit` instance provided via Hilt/Koin |
| API Key | `BuildConfig` field or environment variable (never committed) |
| Token Storage | `EncryptedSharedPreferences` implementing 2-method `TokenProvider` |
| Connectivity & Auth | Wire `isOnline` + `onSessionExpired` on `Builder` |
| List Hydration | Batch-hydrate identity responses with `get*(ids = ...)` |
| Error Handling | Exhaustive `when` across all 9 `KurozoraError` subtypes |
| Testing & Previews | `KurozoraKit.mock { ... }` with `mockState?.reset()` |
| Logging | `LogLevel.WARN` + file logging in release; `MemoryBufferSink` for debug overlays |
| Real-Time (<Badge type="tip" text="Next / master" />) | Hook `onForeground` / `onBackground` / `onConnectivityChanged` |

## Next Steps

- [Logging](/sdk-kotlin/logging) — Multi-sink architecture and diagnostics
- [Mock Mode](/sdk-kotlin/mock-mode) — Offline testing and Compose Previews
- [Migration Guide (v1.x → v2.0)](/sdk-kotlin/migration-v2) — Upgrade from v1.x cleanly
