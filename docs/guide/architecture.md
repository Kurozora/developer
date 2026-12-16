---
description: System architecture of the Kurozora platform, Laravel 12 backend, Swift and Kotlin SDKs, and Laravel Reverb real-time infrastructure.
---

# Architecture Overview

Kurozora follows a client-server architecture with a centralized RESTful API (`v1.15.0`) powered by Laravel 12, PHP 8.5, and Laravel Octane, serving multiple client applications through official SDKs.

## System Architecture

```text
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│  Apple App   │     │ Android App  │     │  Linux App   │
│   (Swift)    │     │  (Kotlin)    │     │   (C++)      │
└──────┬───────┘     └──────┬───────┘     └──────┬───────┘
       │                    │                    │
       │  KurozoraKit       │  KurozoraKit       │
       │  (Swift v2.2.0)    │  (Kotlin v2.0.0)   │
       │                    │                    │
       └────────────┬───────┴────────────────────┘
                    │
                    ▼
          ┌───────────────────────┐
          │   Kurozora API v1     │
          │ (Laravel 12 + Octane) │
          │   api.kurozora.app    │
          └─────┬──────┬─────┬────┘
                │      │     │
        ┌───────┘      │     └───────────┐
        ▼              ▼                 ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│    MySQL     │ │ Meilisearch  │ │    Redis &   │
│  (117 Models)│ │ (Full-text)  │ │Laravel Reverb│
└──────────────┘ └──────────────┘ └──────────────┘
```

## Backend (`kurozora-web` v1.15.0)

The Kurozora backend (`kurozora-web`) powers both the public REST API and the web frontend:

- **Runtime & Framework:** PHP 8.5, Laravel 12, and Laravel Octane (FrankenPHP)
- **Frontend:** TALL Stack — Tailwind CSS 3, Alpine.js, Livewire 3, Laravel
- **Database:** MySQL with Eloquent ORM (**119 migrations, 117 models**)
- **Search:** Meilisearch via Laravel Scout for full-text search and faceted filtering
- **API:** RESTful JSON API (**59 API v1 controllers, 109 API resources, 277 API v1 routes**)
- **Authentication:** API Key (`X-API-Key` + `X-Client-ID`) and Bearer tokens via Laravel Sanctum 4 (with scoped abilities and 2FA)
- **Real-time:** **Laravel Reverb** WebSocket server using the Pusher-compatible protocol
- **Queues & Caching:** Redis for async queues (imports, notifications, scraping, image processing), cache, session storage, and user presence tracking
- **Admin & Monitoring:** Laravel Nova for platform management; Laravel Pulse and Laravel Telescope for observability
- **Storage:** AWS S3 for media assets

### Data Model (117 Models)

The database schema spans 15 core domains:

| Domain | Key Models |
|--------|------------|
| **Media** | Anime, Manga, Game, Episode, Season, Song, Video, Image |
| **People** | Character, Person, Studio, Staff, Cast |
| **Taxonomy** | Genre, Theme, TV Rating, Language, Country, Provider, Player |
| **Users** | User (UUID PK), Badge, Achievement, Session, PersonalAccessToken, UserSetting |
| **Library** | UserLibrary, UserFavorite, UserReminder, UserWatchedEpisode, UserNote |
| **Social** | FeedMessage, Notification, UserFollow, UserBlock, UserActivity |
| **Reviews** | MediaRating, RatingCategory, MediaRatingRevision, MediaRatingVote |
| **Parental Guide** | ParentalGuideEntry, ParentalGuideStat, ParentalGuideVote |
| **Store** | Receipt, StoreTransaction, AppTheme |
| **Recaps** | Recap (monthly and yearly user activity summaries and stats) |
| **Minigames (Kotodama)** | KotodamaGame, KotodamaGuess, KotodamaArchive, KotodamaLeaderboard |
| **Moderation / Timeouts** | Timeout, TimeoutAppeal, Report |
| **Streaming / Scrobbling** | ScrobbleSession, ScrobbleHistory, MediaProvider, MediaPlayer |
| **Editorials** | Editorial, ExploreCategory, Museum |
| **Charts** | Chart (ranked anime, manga, games, episodes, songs, characters, people, studios) |

## SDKs

### KurozoraKit (Swift v2.2.0)

The Swift SDK wraps the API with a type-safe, concurrency-first interface:

- **Networking:** Native `URLSession` via internal `KKNetworkClient`
- **Security:** `KeychainAccess` (4.2.2+) for secure token storage
- **Concurrency:** Swift Concurrency (`async`/`await`, `AsyncStream` for real-time events)
- **Real-time:** `KKWebSocket` client speaking the Laravel Reverb / Pusher-compatible protocol with exponential backoff reconnection and `NWPathMonitor` recovery
- **Distribution:** Swift Package Manager (Swift Tools 6.1, supporting Swift 5 and Swift 6 language modes, Xcode 16.3+)
- **Documentation:** DocC reference documentation
- **Platforms:** iOS 15.0+, macOS 12.0+, watchOS 10.0+ (note: the official `kurozora-app` v1.15.1 targets iOS 15.6+, macOS 12.4+, watchOS 10.6+)

Key design patterns:
- **Factory methods** on `KurozoraKit` create type-safe request objects
- **Builder pattern** with immutability for request configuration (`.limit()`, `.cursor()`, `.including()`)
- **`RequestContext`** snapshots authentication state at request creation time
- **`async`/`await`** for all network calls; `AsyncStream` for real-time events

### KurozoraKit (Kotlin v2.0.0)

The Kotlin SDK uses a clean **5-module** architecture (the legacy `:store` / SQLDelight module was removed in v2.0.0 in favor of direct API execution and app-layer caching):

| Module | Responsibility |
|--------|---------------|
| `api` | Ktor 3.2.2 HTTP client, `KurozoraApiClient`, `KKEndpoint` sealed hierarchy, `TokenProvider`, `KurozoraMockEngine` |
| `core` | Main entry point (`KurozoraKit` with `Builder` and `KurozoraKit.mock()`), `KurozoraApi`, `KKServices` |
| `data` | Domain models with `kotlinx.serialization` 1.9.0 and resilient enum serializers |
| `domain` | Repository interfaces (**27 repositories** in v2.0.0; **29 on `master`** including Kotodama and Leaderboards) |
| `shared` | `Result<T>` type, `KurozoraError` sealed class (9 subtypes), multi-sink logging system, `UserAgent` |

- **Networking:** Ktor 3.2.2 (OkHttp engine on Android, CIO on JVM, plus injectable `HttpClientEngine` and built-in offline `KurozoraKit.mock()`)
- **Serialization:** `kotlinx.serialization` 1.9.0 with lenient/coercing deserialization
- **Concurrency:** Kotlin Coroutines + Flow
- **Logging:** Multi-sink logging (console, rotating file, in-memory ring buffer, custom `Logger`)
- **DI Ready:** First-class support for Hilt and Koin
- **Distribution:** Maven Central (`app.kurozora:kurozorakit:2.0.0`)
- **Platforms:** Android API 21+ and JVM 17+
- **Documentation:** Dokka

## Data Flow

```text
User Action
    │
    ▼
SDK Method Call (e.g. kurozoraKit.shows().limit(25))
    │
    ▼
Auth Snapshot / TokenProvider attaches Bearer Token (+ X-API-Key, X-Client-ID / User-Agent)
    │
    ▼
Kurozora API v1.15.0 (Laravel 12 Route → Middleware → Controller → Service → Eloquent)
    │
    ▼
Database Query (MySQL) / Search Query (Meilisearch) / Cache (Redis)
    │
    ▼
JSON Response (data + top-level next + meta)
    │
    ▼
SDK Deserialization → Domain Model (ResourceCollection<T> / Result<T>)
    │
    ▼
UI Update
```

## Real-time Architecture

Real-time notifications and user presence updates are broadcast via **Laravel Reverb** using a Pusher-compatible WebSocket protocol, authenticated through `POST /v1/broadcasting/auth`:

```text
KurozoraKit ─── KKServices.webSocketAppKey ─── KKWebSocket (Laravel Reverb)
                                                     │
                                          ┌──────────┴──────────┐
                                          │                     │
                                   userNotificationEvents()   userStatusEvents(for:)
                                          │                     │
                                    AsyncStream<UserNotification.Event>
```

- **Protocol:** Laravel Reverb (Pusher-compatible WebSocket)
- **Swift SDK (v2.2.0):** Auto-connects on init, auto-reconnects with exponential backoff, rebuilds `URLSession` on network path recovery (`NWPathMonitor`), and exposes `AsyncStream` APIs
- **Kotlin SDK:** `KKWebSocket` with Laravel Reverb and `/v1/broadcasting/auth` support is implemented on `master` (upcoming release after v2.0.0)
- **Channels:** Private channels for authenticated users, public channels for visitors

## Content Types

The Kurozora catalog covers:

| Type | Description |
|------|-------------|
| **Anime** | TV series, movies, OVAs, ONAs, specials |
| **Manga** | Manga series, light novels, one-shots |
| **Games** | Video games related to anime/manga |
| **Music** | Soundtracks, opening/ending themes, lyrics |
| **Characters** | Character profiles with relationships and galleries |
| **People** | Voice actors (seiyuu), directors, staff, relationships |
| **Studios** | Animation and production studios with predecessors/successors |
