---
description: Configure KurozoraKit v2.0.0 with Builder options — endpoints, authentication, connectivity checks, session expiration, logging sinks, retries, custom HTTP engines, mock mode, and Hilt/Koin DI.
---

# Configuration

KurozoraKit uses a fluent builder pattern for configuration. This guide covers every available `KurozoraKit.Builder` option and dependency-injection pattern.

## Basic Configuration

For live API requests, provide an API key, `Platform`, and `UserAgent`:

```kotlin
import kurozorakit.core.KurozoraKit

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .userAgent(userAgent)
    .build()
```

## Configuration Options

### API Endpoint

Customize the API base URL (defaults to `KurozoraApi.V1.baseUrl`, which is `https://api.kurozora.app/v1`):

```kotlin
KurozoraKit.Builder()
    .apiEndpoint("https://api.kurozora.app/v1") // Default
    .platform(platformInfo)
    .build()
```

For staging or local development:

```kotlin
KurozoraKit.Builder()
    .apiEndpoint("https://staging-api.kurozora.app/v1")
    .platform(platformInfo)
    .build()
```

### API Key

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .build()
```

### Platform Information

Device and OS metadata sent on authentication and session requests. Required unless `mockMode(true)` is enabled (which defaults to `MockPlatform`):

```kotlin
import android.os.Build
import kurozorakit.api.Platform

object AndroidPlatform : Platform {
    override val platform = "Android"
    override val platformVersion = Build.VERSION.RELEASE
    override val deviceVendor = Build.MANUFACTURER
    override val deviceModel = Build.MODEL
}

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .build()
```

### User Agent

Identifies your application in the `User-Agent` header and sends `appID` in the `X-Client-ID` header when non-blank:

```kotlin
import kurozorakit.shared.UserAgent

val userAgent = UserAgent(
    appName = "MyKurozoraApp",
    appVersion = "1.0.0",
    appID = "com.example.kurozora",
    platformName = "Android",
    platformVersion = "15"
)

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .userAgent(userAgent)
    .build()
```

### Token Provider

Persist and retrieve Bearer tokens for authenticated requests. Defaults to `DefaultTokenProvider` (in-memory only); provide a custom `TokenProvider` for persistent storage:

```kotlin
import kurozorakit.api.AccountUser
import kurozorakit.api.TokenProvider

class MyTokenProvider : TokenProvider {
    private var currentToken: String? = null

    override suspend fun saveToken(user: AccountUser) {
        currentToken = user.token
        saveToEncryptedStorage(user)
    }

    override suspend fun getToken(): String? {
        return currentToken ?: loadFromEncryptedStorage()
    }
}

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .tokenProvider(MyTokenProvider())
    .build()
```

::: warning Keep Tokens Secure
Never hardcode authentication tokens or store them in plain `SharedPreferences`. Use Android's `EncryptedSharedPreferences`, Jetpack DataStore with Tink encryption, or Android Keystore.
:::

### Connectivity Check (`isOnline`)

Provide a fast connectivity check invoked before every HTTP call. When it returns `false`, KurozoraKit immediately returns `Result.Error(KurozoraError.OfflineError("No internet connection"))` with zero network I/O:

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .isOnline { connectivityMonitor.isConnected() }
    .build()
```

### Session Expiration Callback (`onSessionExpired`)

Register a callback invoked whenever any API request receives HTTP `401 Unauthorized`. Use it to clear local session state and navigate the user to sign in:

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .tokenProvider(tokenProvider)
    .onSessionExpired {
        sessionManager.handleExpiredSession()
    }
    .build()
```

### Custom HTTP Client Engine (`httpClientEngine`)

Inject a custom Ktor `HttpClientEngine` (for example, `OkHttp`, `CIO`, a proxy-configured engine, or Ktor's `MockEngine` in unit tests):

```kotlin
import io.ktor.client.engine.okhttp.OkHttp

val okHttpEngine = OkHttp.create {
    config {
        retryOnConnectionFailure(true)
    }
}

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .httpClientEngine(okHttpEngine)
    .build()
```

### Built-in Offline Mock Mode (`mockMode`)

Enable the built-in stateful offline backend directly on the builder (or via the `KurozoraKit.mock { ... }` shorthand). When `mockMode(true)` is active, `platform` defaults to `MockPlatform` and `maxRetries` defaults to `0`:

```kotlin
KurozoraKit.Builder()
    .mockMode(enabled = true) {
        latencyMs = 150
        jitterMs = 50
        requireAuthForMeEndpoints = true
        overrideStatus("anime/999", 404)
    }
    .build()
```

See the [Mock Mode](/sdk-kotlin/mock-mode) guide for the full DSL reference.

### Real-Time WebSocket Configuration (`reverbConfig`) <Badge type="tip" text="Next / master" />

Configure the Laravel Reverb / Pusher v7 WebSocket server used by `kurozoraKit.webSocket()`:

```kotlin
import kurozorakit.core.realtime.ReverbConfig

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .reverbConfig(
        ReverbConfig(
            host = "ws.kurozora.app",
            port = 443,
            scheme = "wss",
            appKey = BuildConfig.KUROZORA_REVERB_APP_KEY,
            heartbeatIntervalMs = 120_000L,
            initialReconnectBackoffMs = 1_000L,
            maxReconnectBackoffMs = 60_000L,
        )
    )
    .build()
```

See the [Real-Time WebSockets](/sdk-kotlin/realtime) guide for lifecycle and event handling details.

### Log Level

Configure the minimum log level (defaults to `LogLevel.INFO`):

```kotlin
import kurozorakit.shared.logging.LogLevel

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .logLevel(LogLevel.DEBUG)
    .build()
```

Available log levels:

- `LogLevel.VERBOSE` (`0`) — Most verbose
- `LogLevel.DEBUG` (`1`) — Debug information (also enables Ktor HTTP body logging with header redaction)
- `LogLevel.INFO` (`2`) — General information (default)
- `LogLevel.WARN` (`3`) — Warnings
- `LogLevel.ERROR` (`4`) — Errors only
- `LogLevel.ASSERT` (`5`) — Critical assertion failures
- `LogLevel.NONE` (`6`) — Disables all logging

### Multi-Sink Logging Configuration

KurozoraKit routes logs through one or more sinks (`CompositeLogger`). Note that `fileLogging(path = ...)` takes a **file path** (not a directory path) and requires `loggingScope(...)`:

```kotlin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.RotationStrategy

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .logLevel(LogLevel.DEBUG)
    // Console logging (enabled by default)
    .consoleLogging(true)
    // File logging — pass a full file path; requires loggingScope()
    .fileLogging(
        path = "/path/to/logs/kurozora.log",
        maxSize = 5 * 1024 * 1024, // 5 MB (default)
        maxBackupFiles = 3,        // default: 3
        rotationStrategy = RotationStrategy.SIZE_AND_DAILY
    )
    // In-memory ring buffer for debug overlays
    .memoryBuffer(capacity = 500)
    // Optional custom Logger sink
    .customSink(MyCrashlyticsLogger())
    // Required when fileLogging() is enabled
    .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
    .build()
```

Supported `RotationStrategy` values:

| Strategy | Behavior |
|----------|----------|
| `RotationStrategy.SIZE` | Rotates `kurozora.log` → `.1`, `.2`, ..., up to `maxBackupFiles` whenever file size exceeds `maxSize` |
| `RotationStrategy.DAILY` | Writes to `kurozora_YYYY-MM-DD.log` and rolls over automatically at midnight |
| `RotationStrategy.SIZE_AND_DAILY` | Combines daily dated filenames with size-based rotation within each day |

See the [Logging](/sdk-kotlin/logging) guide for inspecting `MemoryBufferSink` and building custom sinks.

### Retry Configuration

Configure automatic exponential backoff retries for 5xx responses and transient `IOException` failures:

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .maxRetries(3)                // Default: 3
    .initialBackoffDelayMs(1000)  // Default: 1000 ms
    .maxBackoffDelayMs(30000)     // Default: 30000 ms
    .backoffFactor(2.0)           // Default: 2.0
    .build()
```

With the default parameters:
- 1st retry: ~1 second delay
- 2nd retry: ~2 seconds delay
- 3rd retry: ~4 seconds delay
- Upper cap: 30 seconds

## Complete Configuration Example

```kotlin
import android.app.Application
import android.content.Context
import android.os.Build
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kurozorakit.api.Platform
import kurozorakit.api.TokenProvider
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.RotationStrategy
import java.io.File

class KurozoraConfig(
    private val context: Context,
    private val apiKey: String,
    private val tokenProvider: TokenProvider,
    private val isOnline: () -> Boolean,
    private val onSessionExpired: () -> Unit,
) {
    private object AppPlatform : Platform {
        override val platform = "Android"
        override val platformVersion = Build.VERSION.RELEASE
        override val deviceVendor = Build.MANUFACTURER
        override val deviceModel = Build.MODEL
    }

    private val userAgent = UserAgent(
        appName = "MyKurozoraApp",
        appVersion = BuildConfig.VERSION_NAME,
        appID = context.packageName,
        platformName = "Android",
        platformVersion = Build.VERSION.RELEASE
    )

    private val loggingScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    fun build(): KurozoraKit {
        val logFile = File(context.filesDir, "logs/kurozora.log").absolutePath
        return KurozoraKit.Builder()
            .apiEndpoint("https://api.kurozora.app/v1")
            .apiKey(apiKey)
            .platform(AppPlatform)
            .userAgent(userAgent)
            .tokenProvider(tokenProvider)
            .isOnline(isOnline)
            .onSessionExpired(onSessionExpired)
            .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
            .consoleLogging(BuildConfig.DEBUG)
            .fileLogging(
                path = logFile,
                maxSize = 5 * 1024 * 1024,
                maxBackupFiles = 3,
                rotationStrategy = RotationStrategy.SIZE_AND_DAILY
            )
            .loggingScope(loggingScope)
            .maxRetries(3)
            .initialBackoffDelayMs(1000)
            .maxBackoffDelayMs(30000)
            .backoffFactor(2.0)
            .build()
    }
}

class MyApplication : Application() {
    lateinit var kurozoraKit: KurozoraKit
        private set

    override fun onCreate() {
        super.onCreate()
        kurozoraKit = KurozoraConfig(
            context = this,
            apiKey = BuildConfig.KUROZORA_API_KEY,
            tokenProvider = MyTokenProvider(this),
            isOnline = { checkNetworkAvailable(this) },
            onSessionExpired = { handleSessionExpired() },
        ).build()
    }
}
```

## Environment-Specific Configuration

Switch endpoints, keys, and log levels per build variant:

```kotlin
fun createKurozoraKit(tokenProvider: TokenProvider): KurozoraKit {
    return KurozoraKit.Builder()
        .apiEndpoint(
            if (BuildConfig.DEBUG) "https://staging-api.kurozora.app/v1"
            else "https://api.kurozora.app/v1"
        )
        .apiKey(
            if (BuildConfig.DEBUG) BuildConfig.KUROZORA_DEV_API_KEY
            else BuildConfig.KUROZORA_PROD_API_KEY
        )
        .platform(AppPlatform)
        .userAgent(userAgent)
        .tokenProvider(tokenProvider)
        .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
        .build()
}
```

## Configuration with Dependency Injection

### Hilt Example

```kotlin
import android.content.Context
import android.os.Build
import dagger.Module
import dagger.Provides
import dagger.hilt.InstallIn
import dagger.hilt.android.qualifiers.ApplicationContext
import dagger.hilt.components.SingletonComponent
import kurozorakit.api.Platform
import kurozorakit.api.TokenProvider
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import kurozorakit.shared.logging.LogLevel
import javax.inject.Singleton

@Module
@InstallIn(SingletonComponent::class)
object KurozoraModule {

    @Provides
    @Singleton
    fun providePlatform(): Platform = object : Platform {
        override val platform = "Android"
        override val platformVersion = Build.VERSION.RELEASE
        override val deviceVendor = Build.MANUFACTURER
        override val deviceModel = Build.MODEL
    }

    @Provides
    @Singleton
    fun provideUserAgent(@ApplicationContext context: Context): UserAgent = UserAgent(
        appName = "MyKurozoraApp",
        appVersion = BuildConfig.VERSION_NAME,
        appID = context.packageName,
        platformName = "Android",
        platformVersion = Build.VERSION.RELEASE
    )

    @Provides
    @Singleton
    fun provideTokenProvider(@ApplicationContext context: Context): TokenProvider =
        MyTokenProvider(context)

    @Provides
    @Singleton
    fun provideKurozoraKit(
        platform: Platform,
        userAgent: UserAgent,
        tokenProvider: TokenProvider,
        connectivityMonitor: ConnectivityMonitor,
        sessionManager: SessionManager,
    ): KurozoraKit {
        return KurozoraKit.Builder()
            .apiKey(BuildConfig.KUROZORA_API_KEY)
            .platform(platform)
            .userAgent(userAgent)
            .tokenProvider(tokenProvider)
            .isOnline { connectivityMonitor.isConnected() }
            .onSessionExpired { sessionManager.onExpired() }
            .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.INFO)
            .build()
    }
}
```

### Koin Example

```kotlin
import android.os.Build
import kurozorakit.api.Platform
import kurozorakit.api.TokenProvider
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import org.koin.android.ext.koin.androidContext
import org.koin.dsl.module

val kurozoraModule = module {
    single<Platform> {
        object : Platform {
            override val platform = "Android"
            override val platformVersion = Build.VERSION.RELEASE
            override val deviceVendor = Build.MANUFACTURER
            override val deviceModel = Build.MODEL
        }
    }

    single<TokenProvider> { MyTokenProvider(androidContext()) }

    single<UserAgent> {
        UserAgent(
            appName = "MyKurozoraApp",
            appVersion = BuildConfig.VERSION_NAME,
            appID = androidContext().packageName,
            platformName = "Android",
            platformVersion = Build.VERSION.RELEASE
        )
    }

    single<KurozoraKit> {
        KurozoraKit.Builder()
            .apiKey(getProperty("kurozora.apiKey"))
            .platform(get())
            .userAgent(get())
            .tokenProvider(get())
            .build()
    }
}
```

## Best Practices

### 1. Keep a Single Instance

Create one `KurozoraKit` instance at startup and inject or share it everywhere so Ktor reuses sockets and connection pools.

### 2. Store API Keys Outside Version Control

Inject keys through `BuildConfig` or environment variables:

```kotlin
// build.gradle.kts
android {
    defaultConfig {
        buildConfigField(
            "String",
            "KUROZORA_API_KEY",
            "\"${project.findProperty("kurozora.apiKey") ?: ""}\""
        )
    }
}
```

```text
# local.properties or gradle.properties (git-ignored)
kurozora.apiKey=your-api-key-here
```

### 3. Tune Log Levels Per Build

```kotlin
.logLevel(
    when {
        BuildConfig.DEBUG -> LogLevel.DEBUG
        BuildConfig.BUILD_TYPE == "staging" -> LogLevel.INFO
        else -> LogLevel.WARN
    }
)
```

## Next Steps

- [Builder Pattern](/sdk-kotlin/builder-pattern) — Complete reference of every `Builder` method and default
- [Logging](/sdk-kotlin/logging) — Multi-sink architecture, rotation, and in-memory overlays
- [Mock Mode](/sdk-kotlin/mock-mode) — Configure offline simulation for previews and tests
- [Authentication](/sdk-kotlin/authentication) — Implement persistent token storage and 2FA
