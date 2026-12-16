---
description: Official Kurozora client applications, SDKs, minimum platform requirements, and feature comparison across Apple, Android, Web, and Linux.
---

# Platform Support

Kurozora is available across multiple platforms, each with its own open-source repository.

## Client Applications

### Apple (iOS / iPadOS / macOS / watchOS)

| | |
|---|---|
| **Repository** | [kurozora-app](https://github.com/Kurozora/kurozora-app) (`v1.15.1`) |
| **Language** | Swift (Swift 5/6) |
| **UI Framework** | UIKit with SwiftUI adoption (widgets, watchOS) |
| **SDK** | [KurozoraKit (Swift)](/sdk-swift/) (`v2.2.0`) |
| **Min. Version (App)** | iOS 15.6+, macOS 12.4+, watchOS 10.6+ |
| **Min. Version (SDK)** | iOS 15.0+, macOS 12.0+, watchOS 10.0+ |
| **App Store** | [Download](https://apps.apple.com/app/kurozora/id1476153872) |
| **License** | GPL-3.0 |

**Highlights:**
- watchOS companion app (Explore, Library, Profile)
- Home Screen and Lock Screen widgets (UpNext, Date, Launch)
- iMessage sticker pack (Kuro-chan)
- Siri Intents (search, launch) and Spotlight search integration
- Sign in with Apple and real-time Laravel Reverb WebSocket updates

### Android

| | |
|---|---|
| **Repository** | [kurozora-android](https://github.com/Kurozora/kurozora-android) (`v1.0.0`) |
| **Architecture** | Native Android (single-module `:app`) |
| **Language** | Kotlin 2.2 |
| **UI Framework** | Jetpack Compose & Material 3 |
| **SDK** | [KurozoraKit (Kotlin)](/sdk-kotlin/) (`app.kurozora:kurozorakit:2.0.0`) |
| **Min. / Target SDK** | `minSdk 26` (Android 8.0+) / `targetSdk 36` |
| **IDE** | Android Studio Ladybug / Meerkat+ |
| **License** | GPL-3.0 |

**Highlights:**
- Jetpack Glance home-screen widget
- ML Kit on-device translation across 7 languages (including RTL Arabic)
- Offline snapshot caching with an automatic background sync queue
- Theme Store and built-in Custom Theme Studio
- 78 selectable app icons
- WorkManager airing reminders

::: info Native Android Architecture
`kurozora-android` is a native Android application built with Kotlin 2.2 and Jetpack Compose (not Kotlin Multiplatform, and without a Compose Desktop target). Meanwhile, the `KurozoraKit` Kotlin SDK (`kurozorakit-android`) supports both Android (API 21+) and JVM (17+).
:::

### Linux / Desktop

| | |
|---|---|
| **Repository** | [kurozora-linux](https://github.com/Kurozora/kurozora-linux) |
| **Language** | C++ |
| **UI Framework** | GTK4 |
| **License** | GPL-3.0 |

### Web

| | |
|---|---|
| **Repository** | [kurozora-web](https://github.com/Kurozora/kurozora-web) (`v1.15.0`) |
| **Stack** | PHP 8.5, Laravel 12, Octane (FrankenPHP), Reverb, Tailwind CSS 3, Alpine.js, Livewire 3 |
| **URL** | [kurozora.app](https://kurozora.app) |
| **License** | GPL-3.0 |

### Browser Extension

| | |
|---|---|
| **Repository** | [kurozora-extension](https://github.com/Kurozora/kurozora-extension) |
| **Platforms** | Firefox, Chrome |
| **Manifest** | V3 |
| **License** | GPL-3.0 |

### Discord Bot

| | |
|---|---|
| **Repository** | [kurozora-discord-bot](https://github.com/Kurozora/kurozora-discord-bot) |
| **Language** | Discord.js |
| **Description** | A versatile Discord bot with access to Kurozora services |

## SDKs

| SDK | Platforms | Language / Version | Distribution | Doc Reference |
|-----|-----------|--------------------|-------------|---------------|
| [KurozoraKit (Swift)](https://github.com/Kurozora/KurozoraKit) | iOS 15+, macOS 12+, watchOS 10+ | Swift Tools 6.1 (Swift 5/6) — `v2.2.0` | Swift Package Manager | [DocC](/sdk-swift/documentation) |
| [KurozoraKit (Kotlin)](https://github.com/Kurozora/kurozorakit-android) | Android API 21+, JVM 17+ | Kotlin 2.2+ — `v2.0.0` | Maven Central (`app.kurozora:kurozorakit`) | [Dokka](/dokka-kotlin/index.html){target="_blank"} |

## Feature Comparison

| Feature | Apple (iOS/macOS) | Android | Web | Linux |
|---------|:-----------------:|:-------:|:---:|:-----:|
| Browse Catalog | ✅ | ✅ | ✅ | ✅ |
| Search & Filter | ✅ | ✅ | ✅ | ✅ |
| User Library | ✅ | ✅ | ✅ | — |
| Episodes & Seasons | ✅ | ✅ | ✅ | — |
| Ratings & Reviews | ✅ | ✅ | ✅ | — |
| Feed & Social | ✅ | ✅ | ✅ | — |
| Watch Status | ✅ | ✅ | ✅ | — |
| Favorites & Reminders | ✅ | ✅ | ✅ | — |
| Themes | ✅ | ✅ | ✅ | — |
| Widgets | ✅ | ✅ (Jetpack Glance) | — | — |
| watchOS Companion | ✅ | — | — | — |
| Siri / Spotlight | ✅ | — | — | — |
| Offline Caching | Partial | ✅ (Snapshots + sync queue) | ✅ (Browser) | — |
| Real-time Events | ✅ (Laravel Reverb) | Planned / SDK `master` | ✅ (Laravel Reverb) | — |

## Packages

| Package | Description |
|---------|-------------|
| [Laravel Cooldown](https://github.com/Kurozora/laravel-cooldown) | Laravel package for implementing global or model-specific cooldowns |
| [KurozoraKit (Swift)](https://github.com/Kurozora/KurozoraKit) | Official Swift SDK for Apple platforms |
| [KurozoraKit (Kotlin)](https://github.com/Kurozora/kurozorakit-android) | Official Kotlin SDK for Android and JVM |
