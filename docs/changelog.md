---
description: Release history and notable changes across the Kurozora REST API, KurozoraKit (Swift), and KurozoraKit (Kotlin).
---

# Changelog

All notable changes to the Kurozora platform, API, and official SDKs are documented here.

## Convention

This project follows [Semantic Versioning](https://semver.org/). Each release is categorized as:

- **Breaking Changes** for backwards-incompatible API or module changes
- **Added** for new features
- **Changed** for changes in existing functionality
- **Deprecated** for soon-to-be removed features
- **Fixed** for bug fixes
- **Security** for vulnerability fixes

---

## API (`kurozora-web`)

### v1.15.0 (2026-10-24)

**Added**
- Playback scrobbling endpoints (`/v1/me/scrobble/start`, `pause`, `stop`, `history`, `DELETE /v1/me/scrobble`) secured by scoped `scrobble` Sanctum tokens and dedicated burst/sustained rate limiting (`api.scrobble`)
- Media players (`/v1/players`) and streaming providers (`/v1/providers`) endpoints
- Available catalog languages per title (`/v1/anime/{id}/languages`, `/v1/manga/{id}/languages`, `/v1/games/{id}/languages`)
- External library imports by username
- Filtering and sorting on user ratings/reviews by kind, review presence, stars, date, title, or rating
- Person relationships (`/v1/people/{id}/relationships`) and studio/TV rating metadata in library sync payloads
- Localized push notifications with screen routing paths

**Changed**
- Replaced episode boolean filler flag with structured filler kind
- Production Laravel Telescope configured to capture errors and their requests

### v1.14.0 (2026-06-07)

**Added**
- Moderation timeout system (`/v1/users/{user}/timeout`, `/v1/me/timeout/appeal`, `user.not-timed-out` middleware returning `423 Locked` / error `40023`)
- Real-time user presence and live activity status updates backed by Laravel Reverb and Redis `PresenceTracker`
- Apple Music developer token provisioning via `GET /v1/settings`
- Incremental shard-based sitemap generation and Anubis PoW reverse-proxy support
- Dedicated `scrape-worker` queue role and spider rate limiting

### v1.13.0 (2025-10-25)

**Added**
- Seasonal browsing endpoints (`GET /v1/anime/seasons`, `/v1/manga/seasons`, `/v1/games/seasons`)
- Cursor pagination support for `ExploreCategory` API endpoints
- Laravel Pulse observability integration
- Family/child account invitation and linking workflows
- `tvRating` included on episode suggestion responses

**Changed**
- Switched session geolocation resolution to IP-API

### v1.12.0

**Added**
- Music endpoints: songs and soundtracks associated with anime and games
- Explore categories for seasonal content discovery
- User achievement and badge system
- Yearly and monthly Re:CAP endpoints

**Changed**
- Improved search relevance scoring with Meilisearch
- Rate limit headers include `X-RateLimit-Remaining` and `X-RateLimit-Reset`

**Fixed**
- Pagination cursor consistency for large collections
- Character relationship ordering in cast responses

### v1.11.0

**Added**
- Game tracking support in library
- Studio relationship endpoints
- Advanced filtering by season and year
- Theme store with downloadable app themes

**Changed**
- Standardized JSON response envelope across v1 endpoints
- Migration to Laravel 12

---

## KurozoraKit (Swift)

### v2.2.0

**Added**
- User timeout APIs and `userTimedOut`, `userTimeoutExpired`, and `userMention` notification types
- User achievements API (`UserAchievementsRequest` and `achievements(forUser:)`)
- Real-time user activity streaming via `userStatusEvents` and multi-channel `KKWebSocket` subscriptions, plus `/v1/broadcasting/auth` support
- Parental Guide APIs (models, enums, fetching, submitting, voting, reporting, and deleting entries)
- Seasonal browsing (`BrowseSeason` API and seasonal `ExploreCategoryType` cases)
- StoreKit transaction history API (`storeTransactions`)
- Batch notification deletion (`DeleteNotificationRequest`), theme download API, media focal point properties, and WhatsApp/Signal/Telegram sticker pack URLs

**Fixed**
- Rebuilds WebSocket `URLSession` on network path recovery (`NWPathMonitor`)
- Defaulted unsupported `UserNotificationType` values safely to `.other`

### v2.1.0

**Added**
- Two-Factor Authentication support (`TwoFactorChallengeRequest` with OTP or recovery codes, updated `SignInRequest`)
- Batch library operations (`add`, `remove`, `update`, `toggleFavorite`, `toggleReminder` via `itemIDs`)
- Blocked users list (`MyBlockListRequest`, `isBlockedBy`)
- Feed message re-shares and quote re-shares (`FeedMessageReSharesRequest`, `FeedMessageQuotesRequest`, `ReSharesSortType`)
- Global user directory request (`UserIndexRequest`)

**Fixed**
- Resolved Swift method resolution ambiguity that could trigger infinite recursion

### v2.0.0

**Added**
- Full Swift 6 `Sendable` compliance
- WebSocket real-time support via `KKWebSocket` (Laravel Reverb / Pusher-compatible)
- `AsyncStream`-based event streams
- `KurozoraAPIOptions` for client-level configuration (log level, timeout, custom headers)
- `KKMultipartFormData` for multipart requests
- watchOS 10+ support

**Changed**
- Complete rewrite of networking layer using native `URLSession` via `KKNetworkClient` (replaced TRON/Alamofire)
- All APIs migrated to `async`/`await` (completion handlers removed)
- Simplified `KurozoraKit` initialization (`KKServices` optional)
- `KKEndpoint` converted to nested enum namespace for type-safe paths
- `ResourceCollection` pagination updated to `PageCursor`
- Minimum targets raised to iOS 15.0+, macOS 12.0+, watchOS 10.0+; Swift tools version raised to 6.1

**Fixed**
- Thread safety in concurrent request scenarios
- Token refresh race condition

### v1.5.0

**Added**
- Music service for song/soundtrack fetching
- Explore category support, reminder scheduling API, and Sign in with Apple support

**Changed**
- Began migration from Alamofire to native `URLSession` `async`/`await`
- Minimum deployment target raised to iOS 15

### v1.4.0

**Added**
- Game model and game-related endpoints
- User badge/achievement fetching and library import from MyAnimeList and Kitsu

---

## KurozoraKit (Kotlin)

### Unreleased (`master`)

**Added**
- Laravel Reverb `KKWebSocket` client and `/v1/broadcasting/auth` endpoint support
- `KotodamaRepository`, models, enums, and stateful mock backend
- `LeaderboardRepository` for reputation leaderboards (`leaderboards/reputation`)
- Delta sync cursors, category ratings, private notes, moderation timeouts, and filter upgrades (29 repositories total)

### v2.0.0 (2026-11-26)

**Breaking Changes**
- Removed the `:store` module along with Store5, SQLDelight, and `atomicfu` dependencies (`DatabaseDriverFactory`, `KurozoraStore`, `Builder.databaseDriverFactory`, and `kit.store()`). All 27 repositories now execute directly against `KurozoraApiClient` across 5 modules (`api`, `core`, `data`, `domain`, `shared`).
- Extracted domain repositories into a dedicated `:domain` module (`app.kurozora:kurozorakit-domain`).
- Upgraded `getShowStaff`, `getLiteratureStaff`, and `getGameStaff` to return `Result<StaffResponse>`.
- Updated `Literature.Relationships` and `Game.Relationships` to use full `CharacterResponse` and `StaffResponse` models.
- Made `User.Attributes.activityStatus` nullable.

**Added**
- **Charts Repository (`kit.charts()`):** Full support for all 8 ranked chart endpoints (`anime`, `manga`, `games`, `episodes`, `songs`, `characters`, `people`, `studios`).
- **Offline Mock Mode (`KurozoraKit.mock()`):** Built-in stateful in-memory mock engine (`KurozoraMockEngine`, `KurozoraMockState`, `KurozoraMockConfig`) and `Builder.httpClientEngine(...)` injection.
- **Parental Guide APIs (`kit.parentalGuide()`):** Full CRUD, voting, and reporting support for content advisories.
- **Two-Factor Authentication (2FA):** `SignInResult` sealed class, `TwoFactorChallenge` endpoint, and `submitTwoFactorChallenge(...)` in `AuthRepository`.
- **Multi-Sink Logging Architecture:** Console, rotating file, in-memory ring buffer, and custom `Logger` sinks integrated into `KurozoraKit.Builder`.
- **Expanded API v1 Parity (27 Repositories):** Blocked users list, feed re-share/quote/report, batch notification deletion, theme download (`ByteArray`), paginated achievements, batch library operations, trailers, museum/year archives, editorial, videos, gallery, anime mappings, song lyrics, person relationships, studio predecessors/successors, review voting/reporting/revisions, `/me` digest/settings/up-next/watched/recap-stats/library-sync/batch-token-and-session deletion, and batch `getSeasons`, `getUsers`, and cast hydration.
- **20 New Data Models & 14 Resilient Enum Serializers:** Safe fallback deserialization for unknown backend enum values.
- **Comprehensive Unit Test Suite:** Contract, client, mock mode, and serialization test suites across `:api`, `:core`, `:data`, and `:domain`, plus an opt-in `LiveApiSmokeTest`.

**Changed & Fixed**
- Upgraded to Ktor 3.2.2 and `kotlinx.serialization` 1.9.0 targeting Android API 21+ and JVM 17+
- Normalized pagination cursor URLs in `KurozoraApiClient` (`resolveUrl` and `appendMissingParameters`) to prevent duplicate `/v1/v1/` path segments or query parameters
- Fixed Ktor bearer token caching issue across account/session switches
- Enabled lenient/coercing JSON deserialization, gated HTTP body logging behind `LogLevel.DEBUG` with header redaction, ordered `HttpRequestRetry` before `HttpTimeout`, and added `DELETE` request body support
- Fixed root Maven POM metadata and added unit test gating to Maven Central publishing

### v1.2.5 (2026-02-11)

**Added**
- Unified Maven Central publishing configuration and multi-module Dokka API documentation
- Custom `UserAgent` support during `KurozoraKit` initialization with extended platform fields
- Domain enum definitions and updated filter enum field types

**Changed & Fixed**
- Migrated date serialization from `LocalDate` to `Instant` with a custom serializer
- Fixed `FeedRepository` behavior and ensured library values serialize as `String` in `FormData`

### v1.2.4 (2025-11-27)

**Added**
- Initial Maven Central publishing under `app.kurozora:kurozorakit`
- Staff endpoints, batch fetching endpoints in `KKEndpoint`, simplified `TokenProvider`, and `Platform` abstraction
- Project governance files and Gradle Wrapper 8.14

### v1.2.0

**Added**
- Music endpoints integration
- Library statistics API
- Sign in with Apple and initial two-factor authentication support
