---
description: Official KurozoraKit v2.0.0 SDK for Kotlin, Android, and JVM applications — modular repository architecture, type-safe Result handling, offline mock mode, and multi-sink logging.
---

# KurozoraKit (Kotlin)

KurozoraKit for Kotlin is the official SDK for integrating Kurozora services into Android and JVM applications. Built with Ktor `3.2.2`, Kotlinx Serialization, and coroutines-first networking across a clean 5-module architecture, it provides a type-safe, lightweight bridge to the entire Kurozora API.

## It Provides

- **5-module architecture** — Clean separation across `:api`, `:core`, `:data`, `:domain`, and `:shared`
- **Coroutines-first** — Every network call is a `suspend` function returning a type-safe `Result<T>`
- **27 repositories (29 on `master`)** — Dedicated interfaces and implementations covering anime, manga, games, charts, parental guides, social feeds, user libraries, and more
- **Type-safe models & errors** — Zero-reflection Kotlinx Serialization and a 9-subtype `KurozoraError` sealed hierarchy (including fail-fast `OfflineError`)
- **Built-in offline Mock Mode** — Stateful in-memory backend via `KurozoraKit.mock()` for Compose Previews, unit tests, and offline demos with zero network calls
- **Multi-sink logging** — Console, rotating file (`SIZE`, `DAILY`, `SIZE_AND_DAILY`), in-memory ring buffer, and custom sinks with automatic sensitive header redaction
- **DI-friendly** — Constructor-based injection works seamlessly with Hilt, Koin, or manual dependency injection

## Key Features

### 1. Easy Integration (Builder Pattern)

Configure the SDK once using the fluent builder API:

```kotlin
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import kurozorakit.shared.logging.LogLevel

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .userAgent(
        UserAgent(
            appName = "MyKurozoraApp",
            appVersion = "1.0.0",
            appID = "com.example.kurozora",
            platformName = "Android",
            platformVersion = "15"
        )
    )
    .logLevel(LogLevel.DEBUG)
    .build()
```

### 2. Repository Pattern

Access all Kurozora resources through 27 dedicated repositories in v2.0.0 (29 on `master`, adding `kotodama()` and `leaderboard()`):

```kotlin
val shows = kurozoraKit.show()
val literature = kurozoraKit.literature()
val charts = kurozoraKit.charts()
val parentalGuide = kurozoraKit.parentalGuide()
val auth = kurozoraKit.auth()
```

### 3. Type-Safe Responses & Errors

All operations return a `Result<T>` wrapping either `Result.Success` or `Result.Error` with one of 9 `KurozoraError` subtypes:

```kotlin
import kurozorakit.shared.Result

when (val result = kurozoraKit.show().getShow("1")) {
    is Result.Success -> {
        val show = result.data.data.first()
        println(show.attributes.title)
    }
    is Result.Error -> {
        handleError(result.error)
    }
}
```

### 4. Built-in Offline Mock Mode

Prototype UIs, write deterministic tests, or run Compose `@Preview` functions without an API key or network connection:

```kotlin
val mockKit = KurozoraKit.mock {
    latencyMs = 150
    requireAuthForMeEndpoints = false
}

val show = mockKit.show().getShow("1").getOrNull()?.data?.first()
println(show?.attributes?.title) // "One Piece"
```

See the [Mock Mode](/sdk-kotlin/mock-mode) guide for status overrides, custom routes, and state inspection.

### 5. Multi-Sink Logging

Route SDK diagnostics to the console, rotating log files, an in-memory ring buffer for debug overlays, or your own analytics sink:

```kotlin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.RotationStrategy

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .logLevel(LogLevel.DEBUG)
    .consoleLogging(true)
    .fileLogging(
        path = "/path/to/logs/kurozora.log",
        maxSize = 5 * 1024 * 1024,
        maxBackupFiles = 3,
        rotationStrategy = RotationStrategy.SIZE_AND_DAILY
    )
    .memoryBuffer(capacity = 500)
    .loggingScope(CoroutineScope(SupervisorJob() + Dispatchers.IO))
    .build()
```

See the [Logging](/sdk-kotlin/logging) guide for details.

### 6. Comprehensive Filtering

Build rich catalog and library queries using typed filters and `FilterValue(include = ..., exclude = ...)`:

```kotlin
import kurozorakit.data.models.search.filters.FilterValue
import kurozorakit.data.models.search.filters.ShowFilter

val filter = ShowFilter(
    mediaType = FilterValue(include = "1"), // e.g., TV
    airSeason = FilterValue(include = "1"), // e.g., Winter
    status = FilterValue(include = "4"),    // e.g., Finished Airing
    isNSFW = false
)

val identities = kurozoraKit.show().getShows(limit = 20, filter = filter)
```

## Quick Example

List endpoints such as `getShows(limit = 20)` return lightweight identity stubs (`ShowIdentityResponse`). Hydrate them in a single batch call with `getShows(ids = ...)` or fetch a single item with `getShow(id)`:

```kotlin
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.Result
import kurozorakit.shared.logging.LogLevel

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(myPlatform)
    .userAgent(userAgent)
    .logLevel(LogLevel.INFO)
    .build()

// 1. Fetch show identities
when (val idResult = kurozoraKit.show().getShows(limit = 20)) {
    is Result.Success -> {
        val ids = idResult.data.data.map { it.id }

        // 2. Batch-hydrate full Show models
        kurozoraKit.show().getShows(ids = ids)
            .onSuccess { response ->
                response.data.forEach { show ->
                    println("${show.attributes.title} (${show.attributes.episodeCount} episodes)")
                }
            }
            .onError { error ->
                println("Hydration error: ${error.message}")
            }
    }
    is Result.Error -> {
        println("Error: ${idResult.error.message}")
    }
}
```

## Module Summary

| Module | Artifact | Purpose |
|--------|----------|---------|
| `:api` | `app.kurozora:kurozorakit-api` | Ktor HTTP client (`KurozoraApiClient`), `KKEndpoint` sealed hierarchy, `RetryConfig`, `TokenProvider`, `Platform`, `AccountUser`, `BroadcastAuthResponse` |
| `:core` | `app.kurozora:kurozorakit-core` | Main entry point (`KurozoraKit` & `Builder`), `KurozoraApi`, `KurozoraMockEngine` / `KurozoraMockState`, and `KKWebSocket` (<Badge type="tip" text="Next / master" />) |
| `:data` | `app.kurozora:kurozorakit-data` | All `@Serializable` API models, response envelopes, search filters, enumerations, and `DefaultTokenProvider` |
| `:domain` | `app.kurozora:kurozorakit-domain` | Both repository interfaces and `*Impl` implementations (27 repositories in v2.0.0; 29 on `master`) |
| `:shared` | `app.kurozora:kurozorakit-shared` | `Result<T>`, `KurozoraError` (9 subtypes), `Meta`, `MetaResponse`, `UserAgent`, and the multi-sink logging system |

## Requirements

| Requirement | Minimum |
|-------------|---------|
| Kotlin | `2.2.0+` |
| Android | API 21+ (Android 5.0+) |
| JVM / JDK | `17+` |
| Gradle | `8.0+` |

## Dependencies

KurozoraKit v2.0.0 is built on modern, lightweight Kotlin libraries:

| Library | Version | Purpose |
|---------|---------|---------|
| [Ktor Client](https://ktor.io/) | `3.2.2` | Coroutines-first HTTP client, timeouts, retries, and mock engine |
| [Kotlinx Serialization](https://github.com/Kotlin/kotlinx.serialization) | `1.9.0` | Compile-time JSON serialization |
| [Kotlin Coroutines](https://github.com/Kotlin/kotlinx.coroutines) | `1.10.2` | Structured concurrency and flows |
| [Kotlinx DateTime](https://github.com/Kotlin/kotlinx-datetime) | `0.4.0` | Cross-platform date and timestamp types |

## Repository

- **GitHub:** [Kurozora/kurozorakit-android](https://github.com/Kurozora/kurozorakit-android)
- **Maven Central:** `app.kurozora:kurozorakit:2.0.0`
- **License:** MIT

## API Reference

::: tip Full Reference
For complete class, method, and interface documentation, see the [Full API Reference (Dokka)](/dokka-kotlin/index.html){target="_blank"}.
:::

## Next Steps

- [Installation](/sdk-kotlin/installation) — Add KurozoraKit `2.0.0` to your Android or JVM project
- [Quick Start](/sdk-kotlin/quickstart) — Build your first app in minutes
- [Configuration](/sdk-kotlin/configuration) — Configure networking, logging, and lifecycle callbacks
- [Migration Guide (v1.x → v2.0)](/sdk-kotlin/migration-v2) — Upgrading from KurozoraKit 1.x
