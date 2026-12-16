---
description: Overview of the Kurozora REST API v1.15.0 including base URL, required headers, response format, pagination, rate limiting, and endpoint categories.
---

# Kurozora API

The Kurozora API is a RESTful JSON API (`v1.15.0`) powered by Laravel 12, PHP 8.5, and Laravel Octane. It provides access to the entire Kurozora catalog of anime, manga, games, music, characters, people, studios, charts, parental guides, and social features, powering all official Kurozora client applications.

## Base URL

```text
https://api.kurozora.app/v1/
```

## API Versioning

The API version is specified in the URL path (`/v1/`). The current version is **v1.15.0** (returned in every response's `meta.version`). Breaking changes are only introduced in new major versions.

## Request Headers

Every request to `/v1/*` (except the `/v1` index) must identify the calling client with an API key and client identifier:

| Header | Required | Description |
|--------|----------|-------------|
| `X-API-Key` | **Yes** | Your application's API key (validated with `X-Client-ID`; missing/invalid returns `401`, error `40001`) |
| `X-Client-ID` | **Yes**\* | Your application identifier (e.g., `com.example.app`). \*Can alternatively be parsed from a structured `User-Agent` such as `AppName/1.0.0 (com.example.app; build:1; iOS 18.5.0) Client/1.0.0` |
| `Authorization` | Conditional | `Bearer {token}` (Laravel Sanctum token) for authenticated or optional-auth endpoints |
| `Accept` | Recommended | `application/json` (enforced server-side) |
| `Content-Type` | Conditional | `application/json` for `POST`/`PATCH`/`DELETE` requests with a JSON body |
| `X-Localization` | Optional | ISO language code for unauthenticated requests (default: `en`) |
| `X-Timezone` | Optional | IANA timezone for unauthenticated requests (default: `UTC`) |
| `X-TV-Rating` | Optional | Maximum TV rating level for unauthenticated requests (default: `4`) |

::: info Client Identification Pair
The server validates the `(identifier, token)` pair from `X-Client-ID` (or structured `User-Agent`) and `X-API-Key` against registered `APIClientToken` records. Requests missing or mismatching either value fail with `401 Unauthorized` (`id: 40001`).
:::

## Response Format

All API responses follow a consistent JSON structure with `data`, a top-level `next` pagination URL (when paginated), and `meta`:

```json
{
  "data": [
    {
      "id": "1",
      "type": "show",
      "href": "/v1/anime/1",
      "attributes": {
        "slug": "cowboy-bebop",
        "title": "Cowboy Bebop",
        "synopsis": "Spike Spiegel and his ragtag crew...",
        "startedAt": 891561600,
        "endedAt": 924912000,
        "status": {
          "name": "Finished Airing",
          "description": "This anime has finished airing."
        },
        "tvRating": {
          "name": "R15+",
          "description": "Violence & Profanity"
        },
        "type": {
          "name": "TV",
          "description": "An anime broadcast on television."
        },
        "episodeCount": 26,
        "seasonCount": 1,
        "duration": "24 min"
      },
      "relationships": {
        "cast": { "href": "/v1/anime/1/cast" },
        "characters": { "href": "/v1/anime/1/characters" },
        "studios": { "href": "/v1/anime/1/studios" }
      }
    }
  ],
  "next": "/v1/anime?limit=25&cursor=eyJpZCI6MX0",
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  }
}
```

### Response Fields

| Field | Description |
|-------|-------------|
| `data` | Array of requested resources |
| `data[].id` | Unique resource identifier (numeric ID or UUID depending on resource) |
| `data[].type` | Resource type string (e.g., `show`, `literature`, `game`, `user`) |
| `data[].href` | Relative API URL to the resource |
| `data[].attributes` | Resource-specific properties (dates are Unix timestamps; enums like `status`, `tvRating`, and `type` are structured `{ name, description }` objects) |
| `data[].relationships` | Related resources or relative links (hydrated when requested via `include`) |
| `next` | Top-level relative URL for the next page, or `null` / omitted when no further pages exist |
| `meta` | API version (`version`), minimum supported client version (`minimumAppVersion`), and maintenance status (`isMaintenanceModeEnabled`) |

## HTTP Methods

| Method | Usage |
|--------|-------|
| `GET` | Retrieve resources |
| `POST` | Create new resources, toggle states, or perform actions |
| `PATCH` | Partially update existing resources |
| `DELETE` | Remove resources or clear state |

## Status Codes

| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created |
| `204` | No Content |
| `400` | Bad Request (or multi-error validation response) |
| `401` | Unauthorized — missing/invalid `X-API-Key` + `X-Client-ID` or failed credentials |
| `403` | Forbidden — missing/invalid Bearer token or insufficient permissions/abilities |
| `404` | Not Found |
| `409` | Conflict |
| `422` | Unprocessable Entity — single validation error |
| `423` | Locked — user account is currently in a moderation timeout |
| `429` | Too Many Requests — rate limit exceeded |
| `500` | Internal Server Error |
| `501` | Not Implemented |
| `503` | Service Unavailable — maintenance mode |

## Error Response Format

Errors return `meta` alongside an `errors` array using 5-digit integer error IDs and integer HTTP status codes:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40022,
      "status": 422,
      "title": "Validation Error",
      "detail": "The email field is required."
    }
  ]
}
```

See the [Error Handling](/api/errors) page for the full error code reference.

## Endpoint Categories

The API exposes 277 routes across 35 resource categories:

| Category | Description |
|----------|-------------|
| [Explore](/api/endpoints#explore) | Curated discovery sections and category listings |
| [Anime](/api/endpoints#anime) | Anime catalog, seasonal browsing, trailers, museum, editorial, cast, seasons, parental guide |
| [Manga](/api/endpoints#manga) | Manga catalog, adapted titles, gallery, editorial, cast, studios, parental guide |
| [Games](/api/endpoints#games) | Game catalog, adapted titles, trailers, museum, cast, songs, parental guide |
| [Episodes](/api/endpoints#episodes) | Episode details, suggestions, watch tracking, ratings & reviews |
| [Seasons](/api/endpoints#seasons) | Season details, episode listings, bulk watch status |
| [Characters](/api/endpoints#characters) | Character profiles, galleries, appearances, ratings & reviews |
| [People](/api/endpoints#people) | Voice actors, staff, galleries, relationships, credits, reviews |
| [Studios](/api/endpoints#studios) | Production studios, predecessors/successors, catalogs, reviews |
| [Songs](/api/endpoints#songs) | Music, anime/game associations, lyrics, ratings & reviews |
| [Cast](/api/endpoints#cast) | Show, literature, and game cast hydration |
| [Charts](/api/endpoints#charts) | Ranked charts across anime, manga, games, episodes, songs, characters, people, studios |
| [Search](/api/endpoints#search) | Full-text Meilisearch queries, filtering, sorting, and suggestions |
| [Schedule](/api/endpoints#schedule) | Airing schedule for anime, manga, and games |
| [Feed](/api/endpoints#feed) | Social feed, messages, hearts, pins, replies, quotes, re-shares, reports |
| [Users](/api/endpoints#users) | Registration, sign-in, 2FA, Sign in with Apple, profiles, follows, blocks, moderation timeouts |
| [Me](/api/endpoints#me-authenticated-user) | Authenticated user's library, favorites, reminders, notifications, sessions, tokens, digest, notes, settings, Re:CAP |
| [Scrobble](/api/endpoints#scrobble) | Playback scrobbling (`start`, `pause`, `stop`, `history`, cancel) with scoped tokens |
| [Reviews](/api/endpoints#reviews) | Rating categories, review details, revision history, elevation, voting, reporting |
| [Parental Guide](/api/endpoints#parental-guide) | Content advisory entry updates, deletion, voting, and reporting |
| [Kotodama](/api/endpoints#kotodama) | Daily, unlimited, archive, and versus word minigame modes, leaderboards, and stats |
| [Broadcasting](/api/endpoints#broadcasting) | Laravel Reverb private WebSocket channel authentication |
| [Genres](/api/endpoints#genres) | Genre taxonomy |
| [Themes](/api/endpoints#themes) | Theme taxonomy |
| [Languages](/api/endpoints#languages) | Supported audio/subtitle/catalog languages |
| [Providers](/api/endpoints#providers) | Streaming and external service providers |
| [Players](/api/endpoints#players) | Supported media players for scrobbling |
| [Theme Store](/api/endpoints#theme-store) | In-app theme marketplace and downloads |
| [Store](/api/endpoints#store) | In-app purchase receipt verification, restore orders, and transactions |
| [Images](/api/endpoints#images) | Random media artwork |
| [Stickers](/api/endpoints#stickers) | Kuro-chan WhatsApp sticker bundle |
| [Face Detections](/api/endpoints#face-detections) | Batch image face detection focal points |
| [MyAnimeList](/api/endpoints#myanimelist) | Direct anime and manga lookup by MAL ID |
| [Legal](/api/endpoints#legal) | Privacy policy and terms of use |
| [Misc](/api/endpoints#misc) | API info, client settings (including Apple Music token), and connectivity test |

See the [Endpoints Reference](/api/endpoints) for the complete list of every endpoint.

## Authentication

All `/v1/*` requests require application identification, and user-specific routes additionally require a Sanctum Bearer token:

- **API Key & Client ID** (`X-API-Key` + `X-Client-ID` or structured `User-Agent`) — **required** on every request
- **Bearer Token** (`Authorization: Bearer {token}`) — authenticates a user session or scoped integration token

Learn more on the [Authentication](/api/authentication) page.

## Pagination & Filtering

- Paginated responses return a **top-level `next`** relative URL (`null` when on the final page).
- Most collection and relationship endpoints use **cursor-based pagination** (`cursor` + `limit` from `1` to `100`, default `25`).
- `/v1/search` and search-backed catalog index endpoints use **page-based pagination** (`page` + `limit`) and accept **Base64-encoded JSON** `filter` and `sort` parameters.
- Catalog index endpoints also support batch lookup via `ids` (up to 25 IDs per request).

Learn more on the [Pagination](/api/pagination) page.

## Rate Limiting

Rate limits are enforced per endpoint bucket:

| Bucket | Limit |
|--------|-------|
| Global `GET` | 3,600 requests / minute |
| Global non-`GET` (`POST`, `PATCH`, `DELETE`) | 60 requests / minute |
| Feed (`/v1/feed/*`) & Library (`/v1/me/library/*`, `/v1/users/{user}/library`) | 120 requests / minute |
| Search (`/v1/search*`) | 60 requests / minute |
| Scrobble (`/v1/me/scrobble/*`) | 3 requests / second burst + 60 requests / minute sustained |

Learn more on the [Rate Limiting](/api/rate-limiting) page.

## Using with SDKs

Instead of calling the API directly, consider using the official SDKs which handle headers, authentication, pagination, filtering, and error handling automatically:

- [KurozoraKit (Swift)](/sdk-swift/) (`v2.2.0`) — for iOS, iPadOS, macOS, and watchOS
- [KurozoraKit (Kotlin)](/sdk-kotlin/) (`v2.0.0`) — for Android (API 21+) and JVM (17+)

### Swift

```swift
import KurozoraKit

let kurozoraKit = KurozoraKit(apiKey: "your-api-key")

// Fetch a paginated list of shows
let shows = try await kurozoraKit.shows()
    .limit(25)
    .response()

// Fetch a single show by identity
let show = try await kurozoraKit
    .detail(showIdentity, including: [.cast, .characters])
    .response()
```

### Kotlin

```kotlin
val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .userAgent(userAgent)
    .build()

// Fetch a paginated list of shows
kurozoraKit.show()
    .getShows(limit = 25)
    .onSuccess { response ->
        val shows = response.data
    }

// Fetch a single show by ID
kurozoraKit.show()
    .getShow(id = "1")
    .onSuccess { response ->
        val show = response.data
    }
```

::: tip Interactive API Reference
For an interactive reference with live schema details, see [api.kurozora.app/v1/](https://api.kurozora.app/v1/){target="_blank"}.
:::
