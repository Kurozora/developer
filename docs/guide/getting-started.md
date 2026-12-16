---
description: Get started building apps with the Kurozora REST API v1.15.0 and official Swift and Kotlin SDKs.
---

# Getting Started

Welcome to the Kurozora developer documentation. Kurozora is an open-source platform for discovering, sharing, and tracking anime, manga, games, and music.

## What is Kurozora?

Kurozora provides a comprehensive ecosystem for Japanese media enthusiasts:

- **Web Platform** — [kurozora.app](https://kurozora.app) built with Laravel 12, PHP 8.5, Laravel Octane (FrankenPHP), Laravel Reverb, and the TALL stack (Tailwind CSS 3, Alpine.js, Livewire 3, Laravel)
- **Apple App** — Native Swift app (`kurozora-app` v1.15.1) for iOS, iPadOS, macOS, and watchOS with widgets and Siri/Spotlight support
- **Android App** — Native Android app (`kurozora-android` v1.0.0) built with Kotlin 2.2, Jetpack Compose, and Material 3
- **Linux App** — Desktop client built with C++ and GTK4
- **Browser Extension** — Search engine for anime, manga, and games on Firefox and Chrome
- **Discord Bot** — Community bot with access to Kurozora services

## Architecture at a Glance

```text
Apple App   ─── KurozoraKit (Swift v2.2.0)  ───┐
Android App ─── KurozoraKit (Kotlin v2.0.0) ───┼── Kurozora API v1.15.0 ─── MySQL / Meilisearch / Redis
Web App     ───────────────────────────────────┘    (Laravel 12 + Octane + Reverb)
```

## Choose Your Path

### I want to use the API directly

The [Kurozora API](/api/) is a RESTful JSON API (`v1.15.0`) that powers all Kurozora client applications. Every `/v1/*` request requires an `X-API-Key` and client identification via `X-Client-ID` (or a structured `User-Agent`).

```bash
curl -X GET https://api.kurozora.app/v1/explore \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"
```

[Go to API Documentation](/api/)

### I want to build an Apple app

[KurozoraKit (Swift)](/sdk-swift/) (v2.2.0) is the official SDK for iOS, iPadOS, macOS, and watchOS. Install via Swift Package Manager.

```swift
import KurozoraKit

let kurozoraKit = KurozoraKit(apiKey: "your-api-key")
let explore = try await kurozoraKit.explore().response()
let shows = try await kurozoraKit.shows().limit(25).response()
```

[Go to Swift SDK](/sdk-swift/)

### I want to build an Android or JVM app

[KurozoraKit (Kotlin)](/sdk-kotlin/) (v2.0.0) is the official SDK for Android (API 21+) and JVM (17+). Install via Gradle from Maven Central.

```kotlin
val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .userAgent(userAgent)
    .build()

kurozoraKit.explore()
    .getExplore(limit = 10, next = null)
    .onSuccess { res -> /* handle */ }

kurozoraKit.show()
    .getShows(limit = 25)
    .onSuccess { res -> /* handle */ }
```

[Go to Kotlin SDK](/sdk-kotlin/)

## All SDK Features

Both SDKs cover the full Kurozora API. Here's what you can do:

| Feature | Swift SDK (v2.2.0) | Kotlin SDK (v2.0.0) |
|---------|:------------------:|:-------------------:|
| Explore & Browse (incl. Seasonal & Museum) | ✅ | ✅ |
| Anime, Manga, Games & Music Catalog | ✅ | ✅ |
| Episodes, Seasons & Schedules | ✅ | ✅ |
| Characters, People, Studios & Staff | ✅ | ✅ |
| Charts & Parental Guide | ✅ | ✅ |
| Search & Filtering | ✅ | ✅ |
| Library, Favorites & Reminders | ✅ | ✅ |
| Ratings & Reviews | ✅ | ✅ |
| Feed & Social (Re-shares, Quotes, Blocks) | ✅ | ✅ |
| Authentication (Sign In/Up, 2FA, Apple) | ✅ | ✅ |
| User Profiles, Achievements & Re:CAP | ✅ | ✅ |
| Theme Store & In-App Purchase Verification | ✅ | ✅ |
| Real-time Events (Laravel Reverb WebSocket) | ✅ | On `master` |
| Built-in Offline Mock Mode (`KurozoraKit.mock()`) | — | ✅ |
| Multi-Sink Logging | ✅ | ✅ |
| watchOS Support | ✅ | — |

## Base URL

All API requests go through:

```text
https://api.kurozora.app/v1/
```

## Requirements

| Platform / Tool | Minimum Version | Notes |
|-----------------|----------------|-------|
| **iOS / iPadOS** | `15.0+` (SDK) / `15.6+` (app) | `KurozoraKit` v2.2.0 / `kurozora-app` v1.15.1 |
| **macOS** | `12.0+` (SDK) / `12.4+` (app) | Monterey |
| **watchOS** | `10.0+` (SDK) / `10.6+` (app) | Watch companion |
| **Android** | `API 21+` (SDK) / `API 26+` (app) | `kurozorakit-android` v2.0.0 / `kurozora-android` v1.0.0 (`targetSdk 36`) |
| **JVM** | `17+` | Kotlin SDK JVM target |
| **Swift** | `6.1` tools | Supports Swift 5 and Swift 6 language modes |
| **Kotlin** | `2.2.0+` | Ktor 3.2.2, `kotlinx.serialization` 1.9.0 |
| **Xcode** | `16.3+` | Required for Swift 6.1 tools |
| **Android Studio** | `Ladybug / Meerkat+` | Recommended for Android app and Kotlin SDK |

## Next Steps

- Read the [Architecture Overview](/guide/architecture) to understand how Kurozora works
- Explore [Platform Support](/guide/platforms) for a full list of clients and features
- Check out [Authentication](/api/authentication) to configure your API key and Bearer tokens
- Jump into a [Swift Quick Start](/sdk-swift/quickstart) or [Kotlin Quick Start](/sdk-kotlin/quickstart)
- Join the [Discord community](https://discord.gg/IijDhE6) for help and discussion
