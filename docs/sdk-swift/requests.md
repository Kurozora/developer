---
description: Learn how KurozoraKit typed request builders work across detail, batch detail, list, relationship, browse, and utility endpoints.
---

# Making Requests

KurozoraKit follows a consistent builder pattern: every API interaction starts with a factory method on `KurozoraKit`, returns a typed `Sendable` request struct, and executes via an `async throws` `.response()` call.

```text
KurozoraKit → factory method → Request struct → .response() → Decoded type
```

This guide covers the core request patterns — **detail**, **list**, and **relationship** — along with browse endpoints, pagination, relationship includes, and v2.1–v2.2 utility factories.

---

## Overview

All request types share common traits:

- **Builders, not performers** — Factory methods return a request struct describing *what* you want. The request does not execute until you call `.response()`.
- **Immutable modifiers** — Methods like `.limit(_:)`, `.cursor(_:)`, and `.including(_:)` return a modified copy of the request (value semantics).
- **Auth snapshot at creation** — Each request captures a snapshot of the `KurozoraKit` instance's current headers and `authenticationKey` when created, so in-flight requests are unaffected by subsequent credential changes.
- **Native `async throws`** — Every `.response()` is `async throws` and throws `APIError` on HTTP, transport, or decoding failure.

---

## Detail Requests

`DetailRequest<T: Fetchable>` fetches a single resource by its identity. Each identity type conforms to `Fetchable`, which defines its detail endpoint, batch endpoint, and associated response type (typically `ResourceCollection<Model>`).

### Basic usage

```swift
let showResponse: ResourceCollection<Show> = try await kurozoraKit
    .detail(showIdentity)
    .response()
```

### Including relationships

Use the typed `detail(_:including:)` overloads to embed related resources in the response and avoid extra network round-trips:

```swift
let showResponse = try await kurozoraKit
    .detail(showIdentity, including: [.cast, .characters, .seasons])
    .response()
```

Available typed `Relationship` enums per resource:

| Identity Type | Relationship Enum | Available Cases |
|---------------|-------------------|-----------------|
| `ShowIdentity` | `Show.Relationship` | `.cast`, `.characters`, `.people`, `.relatedShows`, `.relatedGames`, `.relatedLiteratures`, `.seasons`, `.showSongs`, `.songs`, `.staff`, `.studios` |
| `GameIdentity` | `Game.Relationship` | `.cast`, `.characters`, `.people`, `.relatedShows`, `.relatedGames`, `.relatedLiteratures`, `.songs`, `.staff`, `.studios` |
| `LiteratureIdentity` | `Literature.Relationship` | `.cast`, `.characters`, `.people`, `.relatedShows`, `.relatedGames`, `.relatedLiteratures`, `.staff`, `.studios` |
| `CharacterIdentity` | `Character.Relationship` | `.people`, `.shows`, `.games`, `.literatures` |
| `PersonIdentity` | `Person.Relationship` | `.characters`, `.shows`, `.games`, `.literatures` |
| `EpisodeIdentity` | `Episode.Relationship` | `.seasons`, `.shows`, `.previousEpisodes`, `.nextEpisodes` |
| `StudioIdentity` | `Studio.Relationship` | `.predecessors`, `.successors`, `.shows`, `.games`, `.literatures` |
| `SongIdentity` | `Song.Relationship` | `.shows`, `.games` |

### Generic detail method

For any `Fetchable` identity, you can also use the generic `detail(_:)` method with string relationship names:

```swift
let detail: ResourceCollection<Show> = try await kurozoraKit
    .detail(someShowIdentity)
    .including(["cast", "seasons"])
    .response()
```

### Batch detail

Fetch multiple resources by identity in a single call using `details(_:)`:

```swift
let shows: ResourceCollection<Show> = try await kurozoraKit
    .details([showID1, showID2, showID3])
    .including(["cast"])
    .response()
```

---

## List Requests

`ListRequest<T: Fetchable>` returns a paginated `ResourceCollection<T>` of resource identities.

### Basic list

```swift
let shows: ResourceCollection<ShowIdentity> = try await kurozoraKit
    .shows()
    .response()

print("Page has \(shows.data.count) items out of \(shows.total ?? 0) total")
```

### Available list factory methods

| Method | Returns |
|--------|---------|
| `kurozoraKit.shows()` | `ListRequest<ShowIdentity>` |
| `kurozoraKit.games()` | `ListRequest<GameIdentity>` |
| `kurozoraKit.literatures()` | `ListRequest<LiteratureIdentity>` |
| `kurozoraKit.characters()` | `ListRequest<CharacterIdentity>` |
| `kurozoraKit.people()` | `ListRequest<PersonIdentity>` |
| `kurozoraKit.songs()` | `ListRequest<SongIdentity>` |
| `kurozoraKit.studios()` | `ListRequest<StudioIdentity>` |
| `kurozoraKit.genres()` | `ListRequest<GenreIdentity>` |
| `kurozoraKit.themes()` | `ListRequest<ThemeIdentity>` |
| `kurozoraKit.upcomingShows()` | `ListRequest<ShowIdentity>` |
| `kurozoraKit.upcomingGames()` | `ListRequest<GameIdentity>` |
| `kurozoraKit.upcomingLiteratures()` | `ListRequest<LiteratureIdentity>` |

### Pagination

All list requests support cursor-based pagination through two modifiers:

| Modifier | Type | Description |
|----------|------|-------------|
| `.limit(_:)` | `Int` | Max items per page (default: 25) |
| `.cursor(_:)` | `PageCursor?` | Opaque cursor for the next page |

```swift
// First page
let page1 = try await kurozoraKit
    .shows()
    .limit(50)
    .response()

// Subsequent pages
if let nextCursor = page1.nextCursor {
    let page2 = try await kurozoraKit
        .shows()
        .cursor(nextCursor)
        .limit(50)
        .response()
}
```

### Filtering

Apply filters using the `.filter(_:)` modifier. Filters are Swift structs conforming to `Filterable`.

```swift
let filter = ShowFilter(
    status: 1,             // Currently airing
    mediaType: 1,          // TV
    countryOfOrigin: "JP"  // Japan
)

let results = try await kurozoraKit
    .shows()
    .filter(filter)
    .response()
```

Available filter types:

| Resource | Filter Type |
|----------|-------------|
| Shows | `ShowFilter` |
| Games | `GameFilter` |
| Literatures | `LiteratureFilter` |
| Characters | `CharacterFilter` |
| People | `PersonFilter` |
| Songs | `SongFilter` |
| Studios | `StudioFilter` |
| Episodes | `EpisodeFilter` |
| Users | `UserFilter` |
| App Themes | `AppThemeFilter` |

---

## Relationship Requests

`RelationshipRequest<Response>` fetches a paginated sub-resource for a parent resource.

### Show relationships

```swift
let cast: ResourceCollection<CastIdentity> = try await kurozoraKit.cast(for: showIdentity).response()
let characters: ResourceCollection<CharacterIdentity> = try await kurozoraKit.characters(for: showIdentity).response()
let people: ResourceCollection<PersonIdentity> = try await kurozoraKit.people(for: showIdentity).response()
let seasons: ResourceCollection<SeasonIdentity> = try await kurozoraKit.seasons(for: showIdentity).response()
let songs: ResourceCollection<ShowSong> = try await kurozoraKit.songs(for: showIdentity).response()
let studios: ResourceCollection<StudioIdentity> = try await kurozoraKit.studios(for: showIdentity).response()
let relatedShows: ResourceCollection<RelatedShow> = try await kurozoraKit.relatedShows(for: showIdentity).response()
let relatedLiteratures: ResourceCollection<RelatedLiterature> = try await kurozoraKit.relatedLiteratures(for: showIdentity).response()
let relatedGames: ResourceCollection<RelatedGame> = try await kurozoraKit.relatedGames(for: showIdentity).response()
let reviews: ResourceCollection<Review> = try await kurozoraKit.reviews(for: showIdentity).response()
let moreShows: ResourceCollection<ShowIdentity> = try await kurozoraKit.moreByStudio(for: showIdentity).response()
```

### Game relationships

```swift
let cast = try await kurozoraKit.cast(for: gameIdentity).response()
let characters = try await kurozoraKit.characters(for: gameIdentity).response()
let people = try await kurozoraKit.people(for: gameIdentity).response()
let studios = try await kurozoraKit.studios(for: gameIdentity).response()
let relatedShows = try await kurozoraKit.relatedShows(for: gameIdentity).response()
let relatedLiteratures = try await kurozoraKit.relatedLiteratures(for: gameIdentity).response()
let relatedGames = try await kurozoraKit.relatedGames(for: gameIdentity).response()
let reviews = try await kurozoraKit.reviews(for: gameIdentity).response()
let moreByStudio = try await kurozoraKit.moreByStudio(for: gameIdentity).response()
```

### Literature relationships

```swift
let cast = try await kurozoraKit.cast(for: literatureIdentity).response()
let characters = try await kurozoraKit.characters(for: literatureIdentity).response()
let people = try await kurozoraKit.people(for: literatureIdentity).response()
let studios = try await kurozoraKit.studios(for: literatureIdentity).response()
let relatedShows = try await kurozoraKit.relatedShows(for: literatureIdentity).response()
let relatedLiteratures = try await kurozoraKit.relatedLiteratures(for: literatureIdentity).response()
let relatedGames = try await kurozoraKit.relatedGames(for: literatureIdentity).response()
let reviews = try await kurozoraKit.reviews(for: literatureIdentity).response()
let moreByStudio = try await kurozoraKit.moreByStudio(for: literatureIdentity).response()
```

### Cross-resource relationships

```swift
// Character → People, Shows, Games, Literatures, Reviews
let people = try await kurozoraKit.people(for: characterIdentity).response()
let shows = try await kurozoraKit.shows(for: characterIdentity).response()
let games = try await kurozoraKit.games(for: characterIdentity).response()
let literatures = try await kurozoraKit.literatures(for: characterIdentity).response()
let charReviews = try await kurozoraKit.reviews(for: characterIdentity).response()

// Person → Characters, Shows, Games, Literatures, Reviews
let chars = try await kurozoraKit.characters(for: personIdentity).response()
let pShows = try await kurozoraKit.shows(for: personIdentity).response()
let pGames = try await kurozoraKit.games(for: personIdentity).response()
let pLiteratures = try await kurozoraKit.literatures(for: personIdentity).response()
let pReviews = try await kurozoraKit.reviews(for: personIdentity).response()

// Studio → Shows, Games, Literatures, Reviews
let sShows = try await kurozoraKit.shows(for: studioIdentity).response()
let sGames = try await kurozoraKit.games(for: studioIdentity).response()
let sLiteratures = try await kurozoraKit.literatures(for: studioIdentity).response()
let sReviews = try await kurozoraKit.reviews(for: studioIdentity).response()

// Song → Shows, Games, Reviews
let songShows = try await kurozoraKit.shows(for: songIdentity).response()
let songGames = try await kurozoraKit.games(for: songIdentity).response()
let songReviews = try await kurozoraKit.reviews(for: songIdentity).response()

// Episode → Reviews, Suggestions
let episodeReviews = try await kurozoraKit.reviews(for: episodeIdentity).response()
let suggestions = try await kurozoraKit.suggestions(for: episodeIdentity).response()
```

### Relationship request modifiers

`RelationshipRequest` supports pagination and ordering:

```swift
let cast = try await kurozoraKit
    .cast(for: showIdentity)
    .limit(50)
    .cursor(nextCursor)
    .reversed(true)
    .response()
```

---

## Browse Requests

### Explore

```swift
// Home explore page
let explore: ResourceCollection<ExploreCategory> = try await kurozoraKit
    .explore()
    .response()

// Filtered by genre or theme (KurozoraItemID?)
let filtered = try await kurozoraKit
    .explore()
    .genre(genreID)        // KurozoraItemID?
    .theme(themeID)        // KurozoraItemID?
    .response()

// Paginated explore category contents
let categoryContent = try await kurozoraKit
    .exploreCategory(categoryIdentity)
    .limit(20)
    .cursor(nextCursor)
    .response()
```

### Schedule

```swift
let schedule: ResourceCollection<Schedule> = try await kurozoraKit
    .schedule(for: .shows, in: Date())
    .response()
```

`KKScheduleType` determines which media schedule to fetch.

### Browse Season

```swift
let season: ResourceCollection<BrowseSeason> = try await kurozoraKit
    .browseSeason(.shows, year: 2026, season: .spring)
    .response()

// With media type filter
let filteredSeason = try await kurozoraKit
    .browseSeason(.shows, year: 2026, season: .fall, mediaTypeIDs: [1, 3])
    .response()
```

`BrowseSeasonType` options: `.shows`, `.literatures`, `.games`.

---

## Additional Factory Methods (v2.1–v2.2)

Beyond core catalog lists and details, `KurozoraKit` exposes typed request factories for user directories, achievements, recaps, themes, stickers, StoreKit verification, and service metadata:

| Category | Factory Method | Response Type |
|----------|----------------|---------------|
| Browse Season | `browseSeason(_:year:season:mediaTypeIDs:)` | `ResourceCollection<BrowseSeason>` |
| Users | `userIndex()` | `ResourceCollection<UserIdentity>` |
| Achievements | `achievements(forUser:)` | `ResourceCollection<Achievement>` |
| Recaps | `recaps()` | `ResourceCollection<Recap>` |
| Recaps | `recap(year:month:)` | `ResourceCollection<RecapItem>` |
| Theme Store | `themeStore()` | `ResourceCollection<AppTheme>` |
| Theme Store | `themeStoreDetail(_:)` | `ResourceCollection<AppTheme>` |
| Theme Store | `themeDownload(_:)` | `Data` |
| Stickers | `whatsAppStickerBundle()` | `Data` |
| StoreKit (Legacy) | `verifyReceipt(_:)` | `ResourceCollection<Receipt>` |
| StoreKit 2 | `verifyTransactions(_:)` | `ReceiptResponse` |
| StoreKit | `storeTransactions()` | `StoreTransactionsResponse` |
| Metadata | `info()` | `MetaResponse` |
| Metadata | `settings()` | `SettingsResponse` |
| Media | `randomImages(of:from:)` | `ResourceCollection<Media>` |
| Legal | `privacyPolicy()` | `LegalResponse` |
| Legal | `termsOfUse()` | `LegalResponse` |

```swift
// StoreKit 2 JWS verification
let receipt = try await kurozoraKit
    .verifyTransactions(signedJWSTransactions)
    .response()

// Recaps
let recaps = try await kurozoraKit.recaps().response()
let monthly = try await kurozoraKit.recap(year: "2025", month: "12").response()

// Theme Store & random media
let themes = try await kurozoraKit.themeStore().response()
let randomPosters = try await kurozoraKit
    .randomImages(of: .shows, from: .poster)
    .response()
```

For user profiles, social graphs, notifications, achievements, and moderation timeouts, see [Users & Moderation](/sdk-swift/users-moderation).

---

## Complete Pagination Example

Here is a complete pattern for loading all pages of a list:

```swift
func loadAllShows() async throws -> [ShowIdentity] {
    var allShows: [ShowIdentity] = []
    var nextCursor: PageCursor? = nil

    repeat {
        let page = try await kurozoraKit
            .shows()
            .limit(50)
            .cursor(nextCursor)
            .response()

        allShows.append(contentsOf: page.data)
        nextCursor = page.nextCursor
    } while nextCursor != nil

    return allShows
}
```

---

## Complete Relationship Include Example

This example fetches a show's detail with cast, characters, and seasons in a single network call while fetching reviews concurrently:

```swift
func loadShowDetailWithRelationships(showID: ShowIdentity) async throws {
    async let detail = kurozoraKit
        .detail(showID, including: [.cast, .characters, .seasons])
        .response()

    async let reviews = kurozoraKit
        .reviews(for: showID)
        .response()

    let (showResponse, reviewsResponse) = try await (detail, reviews)
    print("Show detail received: \(showResponse.data.count) item(s)")
    print("Reviews: \(reviewsResponse.data.count)")
}
```

---

## Request Pattern Summary

```text
                    ┌─────────────────────────┐
                    │     KurozoraKit          │
                    │  (apiKey, auth, client)  │
                    └────────┬────────────────┘
                             │
              factory method (e.g. .shows(), .detail(...))
                             │
                             ▼
                    ┌─────────────────────────┐
                    │   Typed Request Struct   │
                    │  (ListRequest,           │
                    │   DetailRequest,         │
                    │   RelationshipRequest,   │
                    │   SearchRequest, etc.)   │
                    └────────┬────────────────┘
                             │
              modifier chain (.limit(), .cursor(), .including())
                             │
                             ▼
                    ┌─────────────────────────┐
                    │     .response()          │
                    │   async throws → T       │
                    └─────────────────────────┘
```
