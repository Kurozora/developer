---
description: Complete reference for KurozoraKit.Builder — required and optional configuration methods, defaults, offline checks, session hooks, mock mode, and DI patterns.
---

# Builder Pattern

KurozoraKit uses the Builder pattern to provide a fluent, type-safe configuration API that produces an immutable, thread-safe SDK instance.

## Overview

The Builder pattern in KurozoraKit provides:

- **Fluent API** — Chain only the options you need to customize
- **Sensible defaults** — Production endpoint, `DefaultTokenProvider`, `LogLevel.INFO`, console logging, and exponential backoff retries out of the box
- **Type safety** — Compile-time validation of configuration values
- **Immutability** — Once built, `KurozoraKit` is safe to share as a singleton across coroutines and threads

## Basic Usage

```kotlin
import kurozorakit.core.KurozoraKit

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .userAgent(userAgent)
    .build()
```

## Builder Methods

### Core Configuration

#### `platform()`

Sets the `Platform` implementation describing the current device and OS.

::: info Required vs. Mock Mode
`platform()` is **required** whenever `mockMode` is disabled — calling `build()` without it throws `UninitializedPropertyAccessException`. When `mockMode(true)` is enabled, `platform` automatically defaults to `MockPlatform` if omitted.
:::

```kotlin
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

#### `apiKey()`

Sets the API key sent in the `X-API-Key` header. Defaults to `""` (required for live API requests; automatically defaults to `"mock-api-key"` in mock mode).

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key-here")
    .platform(AndroidPlatform)
    .build()
```

#### `userAgent()`

Sets structured client metadata formatted into the `User-Agent` header and `X-Client-ID` header (when `appID` is non-blank). Defaults to `UserAgent()`.

```kotlin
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

### API & Session Options

#### `apiEndpoint()`

Overrides the API base URL.

- **Default:** `KurozoraApi.V1.baseUrl` (`"https://api.kurozora.app/v1"`)

```kotlin
KurozoraKit.Builder()
    .apiEndpoint("https://staging-api.kurozora.app/v1")
    .apiKey("staging-api-key")
    .platform(AndroidPlatform)
    .build()
```

#### `tokenProvider()`

Provides persistent storage for Bearer authentication tokens.

- **Default:** `DefaultTokenProvider` (in-memory only)

```kotlin
class MyTokenProvider : TokenProvider {
    override suspend fun saveToken(user: AccountUser) {
        // Persist user.token securely
    }

    override suspend fun getToken(): String? = loadSavedToken()
}

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .tokenProvider(MyTokenProvider())
    .build()
```

#### `isOnline()`

Registers a connectivity predicate evaluated before every HTTP request. When it returns `false`, the SDK fails fast with `Result.Error(KurozoraError.OfflineError("No internet connection"))` without attempting network I/O.

- **Default:** `null` (no pre-flight check)

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .isOnline { connectivityMonitor.isConnected() }
    .build()
```

#### `onSessionExpired()`

Registers a callback invoked whenever any request receives HTTP `401 Unauthorized`, allowing your app to clear local auth state and navigate to sign-in.

- **Default:** `null`

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .tokenProvider(tokenProvider)
    .onSessionExpired { sessionManager.logoutAndPromptSignIn() }
    .build()
```

#### `httpClientEngine()`

Injects a custom Ktor `HttpClientEngine` (for example, `OkHttp`, `CIO`, a proxy-configured engine, or Ktor's `MockEngine` in tests).

- **Default:** `null` (Ktor selects the default engine on the classpath)

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .httpClientEngine(customEngine)
    .build()
```

#### `mockMode()`

Enables or disables the built-in stateful offline simulator (`KurozoraMockEngine` + `KurozoraMockState`). When enabled, `platform` defaults to `MockPlatform` and `maxRetries` defaults to `0`.

- **Default:** disabled (`null`)

```kotlin
KurozoraKit.Builder()
    .mockMode(enabled = true) {
        latencyMs = 100
        requireAuthForMeEndpoints = false
    }
    .build()
```

For quick setup in previews and tests, use the `KurozoraKit.mock { ... }` shorthand described in [Mock Mode](/sdk-kotlin/mock-mode).

#### `reverbConfig()` <Badge type="tip" text="Next / master" />

Configures the Laravel Reverb / Pusher v7 WebSocket client returned by `kurozoraKit.webSocket()`.

- **Default:** `ReverbConfig()` (`wss://ws.kurozora.app:443`)

```kotlin
import kurozorakit.core.realtime.ReverbConfig

KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .reverbConfig(ReverbConfig(appKey = BuildConfig.REVERB_APP_KEY))
    .build()
```

### Logging Options

#### `logLevel()`

Sets the minimum severity threshold across logging sinks. Setting `LogLevel.DEBUG` or `LogLevel.VERBOSE` also enables Ktor HTTP body logging (with automatic header redaction).

- **Default:** `LogLevel.INFO`
- **Options:** `VERBOSE`, `DEBUG`, `INFO`, `WARN`, `ERROR`, `ASSERT`, `NONE`

```kotlin
KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(AndroidPlatform)
    .logLevel(LogLevel.DEBUG)
    .build()
```

#### `consoleLogging()`

Enables or disables `ConsoleLogger`.

- **Default:** `true`

```kotlin
KurozoraKit.Builder()
    .consoleLogging(BuildConfig.DEBUG)
    .platform(AndroidPlatform)
    .build()
```

#### `fileLogging()`

Enables `RotatingFileLogger`. Pass a **file path** (not a directory) and configure `loggingScope()` for background I/O.

- **Defaults:** `maxSize = 5 * 1024 * 1024` (5 MB), `maxBackupFiles = 3`, `rotationStrategy = RotationStrategy.SIZE`

```kotlin
KurozoraKit.Builder()
    .platform(AndroidPlatform)
    .fileLogging(
        path = "/path/to/logs/kurozora.log",
        maxSize = 5 * 1024 * 1024,
        maxBackupFiles = 3,
        rotationStrategy = RotationStrategy.SIZE_AND_DAILY
    )
    .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
    .build()
```

#### `memoryBuffer()`

Adds a `MemoryBufferSink` ring buffer storing recent `LogPacket` entries for in-app debug overlays.

- **Default:** disabled (`capacity = 500` when invoked without arguments)

```kotlin
KurozoraKit.Builder()
    .platform(AndroidPlatform)
    .memoryBuffer(capacity = 500)
    .build()
```

#### `customSink()`

Appends a custom `Logger` implementation to the logging pipeline. Can be called multiple times.

```kotlin
KurozoraKit.Builder()
    .platform(AndroidPlatform)
    .customSink(MyAnalyticsLogger())
    .build()
```

#### `loggingScope()`

Supplies the `CoroutineScope` used by asynchronous logging sinks such as `RotatingFileLogger`. Calling `fileLogging()` without `loggingScope()` throws `IllegalStateException`.

```kotlin
KurozoraKit.Builder()
    .platform(AndroidPlatform)
    .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
    .build()
```

### Retry & Backoff Options

#### `maxRetries()`

Maximum number of retry attempts for HTTP 5xx responses and transient `IOException` failures.

- **Default:** `3` (`0` in mock mode unless explicitly overridden)

#### `initialBackoffDelayMs()`

Base delay before the first retry attempt.

- **Default:** `1000` (1 second)

#### `maxBackoffDelayMs()`

Upper cap for exponential backoff delays.

- **Default:** `30000` (30 seconds)

#### `backoffFactor()`

Multiplier applied to the backoff delay after each retry.

- **Default:** `2.0` (1s → 2s → 4s, capped at `maxBackoffDelayMs`)

## Complete Production Example

```kotlin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.RotationStrategy

val kurozoraKit = KurozoraKit.Builder()
    .apiEndpoint("https://api.kurozora.app/v1")
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .userAgent(userAgent)
    .tokenProvider(SecureTokenProvider(context))
    .isOnline { connectivityMonitor.isConnected() }
    .onSessionExpired { sessionManager.handleExpiredSession() }
    .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
    .consoleLogging(BuildConfig.DEBUG)
    .fileLogging(
        path = "${context.filesDir}/logs/kurozora.log",
        rotationStrategy = RotationStrategy.SIZE_AND_DAILY
    )
    .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
    .maxRetries(3)
    .initialBackoffDelayMs(1000)
    .maxBackoffDelayMs(30000)
    .backoffFactor(2.0)
    .build()
```

## Testing with Builder & `KurozoraKit.mock`

For unit tests, UI tests, and Compose `@Preview` functions, prefer `KurozoraKit.mock { ... }` — no API key, `Platform`, or network connection needed:

```kotlin
// Zero-boilerplate offline mock instance
val mockKit = KurozoraKit.mock {
    latencyMs = 0
    requireAuthForMeEndpoints = true
    overrideStatus("anime/999", 404)
}

// Or configure verbose logs and custom engine directly via Builder
val testKit = KurozoraKit.Builder()
    .apiKey(TEST_KEY)
    .platform(TestPlatform)
    .httpClientEngine(customMockEngine)
    .logLevel(LogLevel.VERBOSE)
    .maxRetries(0)
    .build()
```

## Builder with Dependency Injection

### Hilt

```kotlin
@Module
@InstallIn(SingletonComponent::class)
object KurozoraModule {

    @Provides
    @Singleton
    fun provideKurozoraKit(
        platform: Platform,
        userAgent: UserAgent,
        tokenProvider: TokenProvider,
    ): KurozoraKit = KurozoraKit.Builder()
        .apiKey(BuildConfig.KUROZORA_API_KEY)
        .platform(platform)
        .userAgent(userAgent)
        .tokenProvider(tokenProvider)
        .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.INFO)
        .build()
}
```

### Koin

```kotlin
val kurozoraModule = module {
    single {
        KurozoraKit.Builder()
            .apiKey(getProperty("kurozora.apiKey"))
            .platform(get())
            .userAgent(get())
            .tokenProvider(get())
            .build()
    }
}
```

## Next Steps

- [Platform & UserAgent](/sdk-kotlin/platform) — Configure device metadata and request headers
- [Logging](/sdk-kotlin/logging) — Multi-sink architecture and diagnostics
- [Mock Mode](/sdk-kotlin/mock-mode) — Stateful offline API simulation
- [Result Handling](/sdk-kotlin/result-handling) — Working with `Result<T>`
