---
description: Search the global Kurozora catalog or the authenticated user's library with typed SearchFilter structs, suggestions, and cursor pagination.
---

# Search & Filtering

KurozoraKit provides a powerful search API covering both the global Kurozora catalog and the authenticated user's personal library. This guide covers search execution, filtering, suggestions, and pagination.

---

## Search Overview

The search entry point is `kurozoraKit.search(_:types:query:)`, which returns a `SearchRequest`. Chain modifiers to configure pagination and filters, then call `.response()`.

```swift
let response: SearchResponse = try await kurozoraKit
    .search(.kurozora, types: [.shows, .games], query: "Attack on Titan")
    .response()
```

---

## `SearchRequest`

```swift
public struct SearchRequest: Sendable {
    public func cursor(_ cursor: PageCursor?) -> Self
    public func limit(_ limit: Int) -> Self
    public func filter(_ filter: SearchFilter?) -> Self

    public func response() async throws -> SearchResponse
}
```

| Modifier | Type | Description | Default |
|----------|------|-------------|---------|
| `.cursor(_:)` | `PageCursor?` | Opaque cursor for paginating results | `nil` |
| `.limit(_:)` | `Int` | Maximum items per resource type per page | `5` |
| `.filter(_:)` | `SearchFilter?` | Type-safe filter for narrowing results | `nil` |

---

## `SearchScope`

`SearchScope` defines where to search:

| Case | Query Value | Description |
|------|-------------|-------------|
| `.kurozora` | `"kurozora"` | Search the global Kurozora catalog |
| `.library` | `"library"` | Search within the authenticated user's library (requires valid `authenticationKey`) |

```swift
// Global catalog search
let global = try await kurozoraKit
    .search(.kurozora, types: [.shows], query: "One Piece")
    .response()

// User library search (requires authentication)
let inLibrary = try await kurozoraKit
    .search(.library, types: [.shows], query: "One Piece")
    .response()
```

---

## `SearchType`

`SearchType` specifies which resource types to include in the search. Pass an array to search across multiple types simultaneously.

| Case | Raw Value |
|------|-----------|
| `.characters` | `"characters"` |
| `.episodes` | `"episodes"` |
| `.games` | `"games"` |
| `.literatures` | `"literatures"` |
| `.people` | `"people"` |
| `.shows` | `"shows"` |
| `.songs` | `"songs"` |
| `.studios` | `"studios"` |
| `.users` | `"users"` |

```swift
// Search only shows
try await kurozoraKit
    .search(.kurozora, types: [.shows], query: "Demon Slayer")
    .response()

// Search shows and characters simultaneously
try await kurozoraKit
    .search(.kurozora, types: [.shows, .characters], query: "Naruto")
    .response()
```

---

## `SearchResponse`

`SearchResponse` wraps a `Search` object containing optional typed collections for every searchable resource type:

```swift
public struct SearchResponse: Codable, Sendable {
    public let data: Search
}

public struct Search: Codable, Sendable {
    public let characters: ResourceCollection<CharacterIdentity>?
    public let episodes: ResourceCollection<EpisodeIdentity>?
    public let games: ResourceCollection<GameIdentity>?
    public let literatures: ResourceCollection<LiteratureIdentity>?
    public let people: ResourceCollection<PersonIdentity>?
    public let seasons: ResourceCollection<SeasonIdentity>?
    public let shows: ResourceCollection<ShowIdentity>?
    public let songs: ResourceCollection<SongIdentity>?
    public let studios: ResourceCollection<StudioIdentity>?
    public let users: ResourceCollection<UserIdentity>?
}
```

Each collection is optional — only the types you requested (and that returned results) are present.

### Accessing results

```swift
let response = try await kurozoraKit
    .search(.kurozora, types: [.shows, .games, .characters], query: "Dragon Ball")
    .limit(10)
    .response()

if let shows = response.data.shows {
    print("Found \(shows.data.count) shows")
    for show in shows.data {
        print("  Show ID: \(show.id.rawValue)")
    }
}

if let games = response.data.games {
    print("Found \(games.data.count) games")
}

if let characters = response.data.characters {
    print("Found \(characters.data.count) characters")
}
```

---

## Pagination

Search results use cursor-based pagination, identical to `ListRequest`.

```swift
// First page
let page1 = try await kurozoraKit
    .search(.kurozora, types: [.shows], query: "One Piece")
    .limit(20)
    .response()

// Next page (preserve all original parameters)
if let nextCursor = page1.data.shows?.nextCursor {
    let page2 = try await kurozoraKit
        .search(.kurozora, types: [.shows], query: "One Piece")
        .cursor(nextCursor)
        .limit(20)
        .response()
}
```

::: info Forward-Only Cursors
The cursor applies to all resource types within the search. Pagination is forward-only; there is no previous-page cursor.
:::

---

## Filters

Use `SearchFilter` with associated `Filterable` structs to narrow search results. Each `SearchFilter` case corresponds to a resource type and carries its specific filter struct.

```swift
public enum SearchFilter: Sendable {
    case appTheme(_ filter: AppThemeFilter)
    case character(_ filter: CharacterFilter)
    case episode(_ filter: EpisodeFilter)
    case game(_ filter: GameFilter)
    case literature(_ filter: LiteratureFilter)
    case person(_ filter: PersonFilter)
    case show(_ filter: ShowFilter)
    case song(_ filter: SongFilter)
    case studio(_ filter: StudioFilter)
    case user(_ filter: UserFilter)
}
```

### `ShowFilter` example

`ShowFilter` provides the richest set of filter options:

```swift
public struct ShowFilter {
    public init(
        airDay: Int? = nil,              // Day of week (0=Sunday, 1=Monday, etc.)
        airSeason: Int? = nil,           // Airing season identifier
        airTime: String? = nil,          // Airing time string
        countryOfOrigin: String? = nil,  // ISO 3166-1 country code
        duration: Int? = nil,            // Episode duration in minutes
        isNSFW: Bool? = nil,             // NSFW content filter
        startedAt: TimeInterval? = nil,  // Air start date (time interval)
        endedAt: TimeInterval? = nil,    // Air end date (time interval)
        mediaType: Int? = nil,           // Media type identifier (TV, Movie, OVA, etc.)
        source: Int? = nil,              // Source material identifier
        status: Int? = nil,              // Airing status (currently airing, finished, etc.)
        tvRating: Int? = nil,            // TV rating identifier
        seasonCount: Int? = nil,         // Number of seasons
        episodeCount: Int? = nil         // Number of episodes
    )
}
```

### Applying filters to search

```swift
let filter = SearchFilter.show(ShowFilter(
    status: 1,        // Currently airing
    mediaType: 1,     // TV series
    countryOfOrigin: "JP"
))

let results = try await kurozoraKit
    .search(.kurozora, types: [.shows], query: "Attack on Titan")
    .filter(filter)
    .response()
```

### `GameFilter` example

```swift
let filter = SearchFilter.game(GameFilter(
    status: 1,
    mediaType: 3
))

let results = try await kurozoraKit
    .search(.kurozora, types: [.games], query: "Zelda")
    .filter(filter)
    .response()
```

::: tip Automatic Encoding
Filter parameters are encoded as base-64 JSON strings automatically by the SDK. Pass a `SearchFilter` with the typed filter struct — you never need to construct the base-64 payload manually.
:::

---

## Search Suggestions

Get autocomplete suggestions for partial queries with `searchSuggestions(_:types:query:)`:

```swift
let suggestions: [String] = try await kurozoraKit
    .searchSuggestions(.kurozora, types: [.shows], query: "Atta")
    .response()
    .data

for suggestion in suggestions {
    print(suggestion)
}
```

`SearchSuggestionsRequest` mirrors `SearchRequest` without pagination or filter modifiers — it returns a `SearchSuggestionsResponse` whose `data` property is `[String]`.

### Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `scope` | `SearchScope` | Search scope (`.kurozora` or `.library`) |
| `types` | `[SearchType]` | Resource types for suggestion context |
| `query` | `String` | Partial search text |

---

## Complete Examples

### Search shows by title with filtering

```swift
func searchAiringShows(query: String) async throws -> [ShowIdentity] {
    let filter = SearchFilter.show(ShowFilter(status: 1)) // Currently airing

    let response = try await kurozoraKit
        .search(.kurozora, types: [.shows], query: query)
        .limit(25)
        .filter(filter)
        .response()

    return response.data.shows?.data ?? []
}
```

### Search within library

```swift
func searchMyLibrary(query: String) async throws -> SearchResponse {
    try await kurozoraKit
        .search(.library, types: [.shows, .games, .literatures], query: query)
        .limit(10)
        .response()
}
```

### Search with suggestions

```swift
@MainActor
func searchWithSuggestions(query: String) async throws -> (suggestions: [String], results: SearchResponse?) {
    async let suggestions = kurozoraKit
        .searchSuggestions(.kurozora, types: [.shows], query: query)
        .response()

    async let results = query.count >= 3 ? kurozoraKit
        .search(.kurozora, types: [.shows], query: query)
        .limit(20)
        .response() : nil

    return try await (suggestions.data, results)
}
```

### Multi-type search with filters

```swift
func comprehensiveSearch() async throws {
    let showFilter = SearchFilter.show(ShowFilter(
        status: 1,
        mediaType: 1,
        seasonCount: 2
    ))

    let response = try await kurozoraKit
        .search(.kurozora, types: [.shows, .games, .literatures], query: "Sword Art Online")
        .limit(15)
        .filter(showFilter)
        .response()

    if let shows = response.data.shows {
        print("\(shows.data.count) shows")
    }
    if let games = response.data.games {
        print("\(games.data.count) games")
    }
    if let literatures = response.data.literatures {
        print("\(literatures.data.count) literatures")
    }
}
```

---

## Best Practices for Search UX

1. **Debounce input** — Wait 300–500 ms after the user stops typing before firing a search request to avoid unnecessary traffic.
2. **Use suggestions for early queries** — Display `searchSuggestions(_:types:query:)` while the query is short, then switch to full `search(_:types:query:)` once the user submits or types 3+ characters.
3. **Show loading states per section** — `SearchResponse` returns separate collections per resource type, allowing independent rendering.
4. **Handle empty results gracefully** — Check `response.data.shows?.data.isEmpty` and show an empty state per section.
5. **Combine with `.limit(_:)`** — Start with a small limit (5–10) for fast initial display and offer a "See All" page for paginated results.
6. **Preserve search parameters when paginating** — Keep `scope`, `types`, `query`, and `filter` identical and update only `.cursor(_:)`.
7. **Scope to library only when signed in** — Check `User.isSignedIn` before using `.library` scope to avoid `401` responses.
8. **Use `SearchScope.library` for server-side library search** — Instead of fetching the entire library with `kurozoraKit.library(_:status:)` and filtering locally, use `.search(.library, ...)` with filters.
