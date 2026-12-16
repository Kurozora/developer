---
description: Understand KurozoraKit v2.0.0's 5-module architecture (:api, :core, :data, :domain, :shared), request pipeline, mock engine, and testing design.
---

# Architecture

KurozoraKit is organized into a clean, lightweight 5-module architecture that separates transport, domain contracts, serializable models, shared primitives, and the top-level SDK facade.

## Overview

KurozoraKit follows the **Repository Pattern** with five focused Gradle modules:

```text
┌──────────────────────────────────────────────┐
│              Application Layer               │
│       (Android App / ViewModels / JVM)       │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                 :core Module                 │
│   KurozoraKit (Facade & Builder),            │
│   KurozoraApi, KurozoraMockEngine/State,     │
│   KKWebSocket (Next / master)                │
└──────────────────────┬───────────────────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                :domain Module                │
│   Repository Interfaces & *Impl Classes      │
│   (27 repositories in v2.0.0; 29 on master)  │
└──────────┬───────────────────────┬───────────┘
           │                       │
┌──────────▼──────────┐ ┌──────────▼───────────┐
│    :data Module     │ │     :api Module      │
│  @Serializable      │ │  KurozoraApiClient,  │
│  models, filters,   │ │  KKEndpoint,         │
│  enums,             │ │  RetryConfig,        │
│  DefaultTokenProv.  │ │  TokenProvider,      │
│                     │ │  Platform,           │
│                     │ │  AccountUser         │
└──────────┬──────────┘ └──────────┬───────────┘
           │                       │
           └───────────┬───────────┘
                       │
┌──────────────────────▼───────────────────────┐
│                :shared Module                │
│   Result<T>, KurozoraError (9 subtypes),     │
│   Meta, MetaResponse, UserAgent,             │
│   Multi-sink Logging System                  │
└──────────────────────────────────────────────┘
```

## Module Structure

### 1. `:api` Module

**Purpose:** HTTP transport, endpoint definitions, and auth/platform contracts.

**Location:** `api/src/main/kotlin/`

**Key Classes:**
- `KurozoraApiClient` — Ktor HTTP client with `ContentNegotiation`, conditional `Logging`, `HttpRequestRetry`, `HttpTimeout`, `HttpResponseValidator`, and a custom `HttpSendPipeline.Before` Bearer token interceptor
- `KKEndpoint` — Sealed class hierarchy defining every REST API endpoint and cursor `KKEndpoint.Url`
- `RetryConfig` — Retry attempts, backoff delays, multiplier, and optional 429 retry toggle
- `TokenProvider` — Interface (`saveToken`, `getToken`) for auth token persistence
- `Platform` — Device and OS metadata contract
- `AccountUser` — Serializable authenticated user session descriptor
- `BroadcastAuthResponse` — Signed auth payload for private/presence WebSocket channels (<Badge type="tip" text="Next / master" />)

**Key Behaviors:**
- **Bearer auth injection:** Rather than Ktor's built-in `Auth` plugin (which caches bearer tokens across sessions), `KurozoraApiClient` installs a `httpClient.sendPipeline.intercept(HttpSendPipeline.Before)` interceptor that reads `tokenProvider?.getToken()` dynamically on every request.
- **Offline fail-fast:** When `isOnline?.invoke() == false`, requests short-circuit with `Result.Error(KurozoraError.OfflineError("No internet connection"))` without touching the network.
- **Session expiration:** HTTP `401` triggers `onSessionExpired?.invoke()` before throwing `KurozoraError.AuthenticationError`.
- **HTTP body logging:** Only installed when `KurozoraLogger.getMinLogLevel() <= LogLevel.DEBUG`, automatically redacting `Authorization`, `X-API-Key`, `Cookie`, and `Set-Cookie`.
- **Timeouts:** 30s request timeout, 15s connect timeout, 30s socket timeout.
- **Binary downloads:** `download()` returns `Result<ByteArray>` for theme bundles and iCal exports.

```kotlin
val apiClient = KurozoraApiClient(
    baseUrl = "https://api.kurozora.app/v1",
    apiKey = apiKey,
    tokenProvider = tokenProvider,
    platform = platform,
    userAgent = userAgent,
    onSessionExpired = onSessionExpired,
    isOnline = isOnline,
)

val result = apiClient.get<ShowResponse>(KKEndpoint.Show.Details("1"))
```

### 2. `:core` Module

**Purpose:** Main SDK facade, configuration builder, offline mock backend, and real-time client.

**Location:** `core/src/main/kotlin/`

**Key Classes:**
- `KurozoraKit` & `KurozoraKit.Builder` — Unified entry point wiring up logging, `KurozoraApiClient`, and all repositories
- `KurozoraApi` — API version constants (`KurozoraApi.V1.baseUrl`)
- `KurozoraMockEngine`, `KurozoraMockConfig`, `KurozoraMockState`, `MockPlatform` — Built-in stateful offline API simulator
- `KKWebSocket`, `ReverbConfig`, `UserNotificationEvent`, `UserStatusEvent` — Laravel Reverb / Pusher v7 real-time client (<Badge type="tip" text="Next / master" />)

**Core Capabilities:**
- `isOnline(() -> Boolean)` — Pre-flight connectivity guard producing `KurozoraError.OfflineError`
- `onSessionExpired(() -> Unit)` — Centralized HTTP `401` callback
- `httpClientEngine(HttpClientEngine)` — Custom Ktor engine injection for proxies or tests
- `mockMode(enabled, configure)` & `KurozoraKit.mock { ... }` — Offline mock backend backed by `kit.mockState`
- `reverbConfig(ReverbConfig)` & `kit.webSocket()` — Real-time notifications and presence (<Badge type="tip" text="Next / master" />)

### 3. `:data` Module

**Purpose:** Serializable API models, search filters, enumerations, and default in-memory token provider.

**Location:** `data/src/main/kotlin/kurozorakit/data/`

```text
data/
├── models/                 # @Serializable data classes & response envelopes
│   ├── show/              # Show, ShowResponse, ShowIdentityResponse, Cast, Song, Mapping
│   ├── literature/        # Literature models
│   ├── game/              # Game models
│   ├── character/         # Character models
│   ├── person/            # Person models
│   ├── user/              # User, Achievement, Notification, Session, Settings, Note, Timeout
│   ├── search/            # Search, SearchResponse, FilterValue, ShowFilter, LiteratureFilter, ...
│   ├── review/            # Review, RatingCategory, MediaRatingRevision
│   ├── parentalguide/     # ParentalGuideEntry, ParentalGuideStats, ParentalGuideEntryRequest
│   ├── library/           # Library, LibraryResponse, LibraryUpdateResponse, LibrarySync
│   ├── feed/              # FeedMessage, FeedMessageRequest, FeedMessageResponse
│   ├── kotodama/          # Kotodama minigame models (Next / master)
│   └── ...
├── enums/                 # KKLibrary, KKSearchScope, KKSearchType, ParentalGuide*, ...
└── DefaultTokenProvider.kt
```

### 4. `:domain` Module

**Purpose:** Repository contracts **and** their `*Impl` implementations.

**Location:** `domain/src/main/kotlin/kurozorakit/data/repositories/`

In v2.0.0, both each `*Repository` interface and its `*RepositoryImpl` class live together in `:domain` (27 repositories in v2.0.0; 29 on `master`). Every implementation talks directly to `KurozoraApiClient` with no hidden local database layer inside the SDK.

| Repository | Accessor | Version | Description |
|------------|----------|---------|-------------|
| `AirSeasonRepository` | `kit.airSeason()` | v2.0.0 | Seasonal airing catalog |
| `AuthRepository` | `kit.auth()` | v2.0.0 | Sign up, sign in, 2FA, Apple OAuth, password reset, public user profiles/follows/blocks |
| `CastRepository` | `kit.cast()` | v2.0.0 | Cast entry details |
| `CharacterRepository` | `kit.character()` | v2.0.0 | Characters, appearances, people, reviews |
| `ChartsRepository` | `kit.charts()` | v2.0.0 | Ranked charts across 8 catalog types |
| `EpisodeRepository` | `kit.episode()` | v2.0.0 | Episode details, suggestions, watched status, ratings |
| `ExploreRepository` | `kit.explore()` | v2.0.0 | Curated discovery categories |
| `FeedRepository` | `kit.feed()` | v2.0.0 | Home/explore feeds, posts, replies, quotes, re-shares, hearts, pins, reports |
| `GameRepository` | `kit.game()` | v2.0.0 | Games, trailers, museum, cast, staff, songs, editorial, related media, ratings |
| `GenreRepository` | `kit.genre()` | v2.0.0 | Genre listings and details |
| `ImageRepository` | `kit.image()` | v2.0.0 | Random catalog imagery |
| `LegalRepository` | `kit.legal()` | v2.0.0 | Privacy Policy and Terms of Use |
| `LiteratureRepository` | `kit.literature()` | v2.0.0 | Manga/novels, adapted, museum, gallery, staff, editorial, related media, ratings |
| `MiscRepository` | `kit.misc()` | v2.0.0 | System info, app settings, global ratings |
| `ParentalGuideRepository` | `kit.parentalGuide()` | v2.0.0 | Content advisories CRUD, voting, and reporting |
| `PersonRepository` | `kit.people()` | v2.0.0 | Voice actors, creators, staff works, relationships |
| `ReviewRepository` | `kit.review()` | v2.0.0 | Review details, revisions, rating categories, votes, reports, elevation, deletion |
| `ScheduleRepository` | `kit.schedule()` | v2.0.0 | Release schedules |
| `SearchRepository` | `kit.search()` | v2.0.0 | Global & library search with typed filters and suggestions |
| `SeasonRepository` | `kit.season()` | v2.0.0 | Show seasons, episodes, watch status |
| `ShowRepository` | `kit.show()` | v2.0.0 | Anime details, trailers, museum, external mappings, cast, staff, videos, editorial, ratings |
| `SongRepository` | `kit.song()` | v2.0.0 | Theme songs, lyrics, shows, games |
| `StoreRepository` | `kit.kurozoraStore()` | v2.0.0 | In-app purchase verification and transactions |
| `StudioRepository` | `kit.studio()` | v2.0.0 | Production studios and catalogs |
| `ThemeRepository` | `kit.theme()` | v2.0.0 | Catalog themes |
| `ThemeStoreRepository` | `kit.themeStore()` | v2.0.0 | App theme marketplace and binary theme downloads |
| `UserRepository` | `kit.user()` | v2.0.0 | Authenticated user profile, library, favorites, reminders, notifications, sessions, settings, digest, recaps, episodes |
| `KotodamaRepository` | `kit.kotodama()` | <Badge type="tip" text="Next / master" /> | Kotodama daily/unlimited/archive/versus word puzzle minigame & leaderboards |
| `LeaderboardRepository` | `kit.leaderboard()` | <Badge type="tip" text="Next / master" /> | Community reputation leaderboard |

```kotlin
// Interface and implementation both live in :domain
interface ShowRepository {
    suspend fun getShows(
        next: String? = null,
        limit: Int = 20,
        filter: ShowFilter? = null
    ): Result<ShowIdentityResponse>

    suspend fun getShow(
        id: String,
        relationships: List<String> = emptyList(),
        forceRefresh: Boolean = false
    ): Result<ShowResponse>
}

open class ShowRepositoryImpl(
    private val apiClient: KurozoraApiClient
) : ShowRepository {
    override suspend fun getShow(
        id: String,
        relationships: List<String>,
        forceRefresh: Boolean
    ): Result<ShowResponse> {
        return apiClient.get(KKEndpoint.Show.Details(id)) {
            url { relationships.forEach { parameters.append("include[]", it) } }
        }
    }
}
```

### 5. `:shared` Module

**Purpose:** Common primitives shared across every module.

**Location:** `shared/src/main/kotlin/`

**Key Components:**
- `Result<T>` — Discriminated union (`Result.Success` / `Result.Error`) with `isSuccess`, `isError`, `getOrNull()`, `errorOrNull()`, `map()`, `onSuccess()`, `onError()`
- `KurozoraError` — Sealed hierarchy with **9 subtypes**: `NetworkError`, `OfflineError`, `ApiError`, `AuthenticationError`, `StorageError`, `ValidationError`, `NotFoundError`, `RateLimitError`, `UnknownError` — plus `toException()` and `fromException(Throwable)`
- `Meta`, `MetaResponse`, `ApiError` — Kurozora API metadata and error payload envelopes
- `UserAgent` — Structured client identification (`appName`, `appVersion`, `appID`, `platformName`, `platformVersion`)
- Logging system — `LogLevel`, `LogPacket`, `Logger`, `KurozoraLogger`, `ConsoleLogger`, `RotatingFileLogger` (`RotationStrategy`), `MemoryBufferSink`, `CompositeLogger`, `LogFormatter`

## Request & Error Flow

```text
Caller (ViewModel / UseCase)
    │
    ▼
Repository (:domain)
    │
    ▼
KurozoraApiClient (:api)
    ├── 1. Pre-flight isOnline() check ──(false)──► Result.Error(OfflineError)
    ├── 2. HttpSendPipeline.Before ──► attaches fresh Bearer token from TokenProvider
    ├── 3. Ktor Plugins:
    │      ├── defaultRequest (X-API-Key, Accept, X-Client-ID, User-Agent)
    │      ├── ContentNegotiation (Kotlinx Serialization JSON)
    │      ├── Logging (if LogLevel <= DEBUG; sensitive headers redacted)
    │      ├── HttpRequestRetry (5xx & IOException exponential backoff)
    │      └── HttpTimeout (30s req / 15s connect / 30s socket)
    ▼
HTTP Transport (real network or KurozoraMockEngine)
    │
    ▼
HttpResponseValidator
    ├── 401 ──► onSessionExpired() ──► AuthenticationError
    ├── 403 ──► AuthenticationError
    ├── 404 ──► NotFoundError
    ├── 429 ──► RateLimitError(retryAfter)
    ├── 4xx/5xx with JSON MetaResponse ──► ApiError
    └── Other 4xx/5xx ──► NetworkError(code, message)
    │
    ▼
JSON Deserialization ──► Result.Success<T> or Result.Error
```

## Threading & Performance

- **Coroutines-first:** Every repository call is a `suspend` function running non-blocking Ktor I/O. Never blocks the main thread.
- **Connection pooling:** Reusing a single `KurozoraKit` instance shares Ktor's connection pool across all 27+ repositories.
- **Compile-time serialization:** Kotlinx Serialization parses JSON with zero reflection (`ignoreUnknownKeys = true`, `coerceInputValues = true`, `isLenient = true`).
- **Cursor-based pagination:** List responses expose a top-level `next: String?` cursor URL:

```kotlin
// First page
val page1 = kurozoraKit.show().getShows(limit = 20)
val nextCursor = page1.getOrNull()?.next

// Next page
if (nextCursor != null) {
    val page2 = kurozoraKit.show().getShows(next = nextCursor)
}
```

## Testing Architecture

### Unit Testing with Built-in Mock Mode

Use `KurozoraKit.mock { ... }` to exercise real repositories, serialization, and stateful mutations with zero network I/O:

```kotlin
import kotlinx.coroutines.test.runTest
import kurozorakit.core.KurozoraKit
import kurozorakit.data.enums.KKLibrary
import kotlin.test.Test
import kotlin.test.assertTrue

class LibraryFlowTest {
    @Test
    fun `adds show to library offline`() = runTest {
        val kit = KurozoraKit.mock()

        val result = kit.user().addToLibrary(
            libraryKind = KKLibrary.Kind.SHOWS,
            libraryStatus = KKLibrary.Status.INPROGRESS,
            modelIDs = listOf("1")
        )

        assertTrue(result.isSuccess)
        kit.mockState?.reset()
    }
}
```

### Unit Testing with Mocked `KurozoraApiClient`

Repository interfaces in `:domain` can also be mocked directly with MockK or fakes, or backed by a custom Ktor `MockEngine` passed to `Builder.httpClientEngine(...)`.

## Next Steps

- [Builder Pattern](/sdk-kotlin/builder-pattern) — Deep dive into `KurozoraKit.Builder`
- [Mock Mode](/sdk-kotlin/mock-mode) — Stateful offline simulation and testing patterns
- [Result Handling](/sdk-kotlin/result-handling) — Working with `Result<T>`
- [Error Handling](/sdk-kotlin/error-handling) — Handling all 9 `KurozoraError` subtypes
