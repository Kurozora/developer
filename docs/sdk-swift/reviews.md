---
description: Submit and manage ratings, reviews, and community Parental Guide content advisories in KurozoraKit.
---

# Ratings & Reviews

KurozoraKit provides a unified rating system across all catalog resource types — shows, literatures, games, characters, people, songs, episodes, and studios — alongside the community **Parental Guide** content advisory system.

---

## Rate a Resource

`RateRequest` is created through typed `kurozoraKit.rate(_:score:)` overloads so the compiler selects the right endpoint for each identity type:

```swift
// Rate a show
let _: KKSuccess = try await kurozoraKit
    .rate(showIdentity, score: 4.5)
    .response()

// Rate a literature with a written review
let _: KKSuccess = try await kurozoraKit
    .rate(literatureIdentity, score: 3.0)
    .description("A solid read with beautiful art.")
    .response()

// Rate a character
let _: KKSuccess = try await kurozoraKit
    .rate(characterIdentity, score: 5.0)
    .response()
```

Overloads exist for:

| Type | Factory Signature |
|------|-------------------|
| `ShowIdentity` | `.rate(_:score:)` |
| `GameIdentity` | `.rate(_:score:)` |
| `LiteratureIdentity` | `.rate(_:score:)` |
| `CharacterIdentity` | `.rate(_:score:)` |
| `PersonIdentity` | `.rate(_:score:)` |
| `SongIdentity` | `.rate(_:score:)` |
| `EpisodeIdentity` | `.rate(_:score:)` |
| `StudioIdentity` | `.rate(_:score:)` |

### `RateRequest` Modifier

- `.description(_:)` — Attaches an optional written review (`String?`) to the rating. Pass `nil` to submit a score-only rating.

### Response

All rating requests return `KKSuccess` on completion.

---

## Fetch Reviews

Fetch reviews for a catalog item via `kurozoraKit.reviews(for:)` (returns a `RelationshipRequest<ResourceCollection<Review>>`):

```swift
let reviews: ResourceCollection<Review> = try await kurozoraKit
    .reviews(for: showIdentity)
    .limit(10)
    .response()

for review in reviews.data {
    print("\(review.attributes.score) — \(review.attributes.description ?? "No comment")")
}
```

Overloads exist for `ShowIdentity`, `GameIdentity`, `LiteratureIdentity`, `CharacterIdentity`, `PersonIdentity`, `StudioIdentity`, `SongIdentity`, and `EpisodeIdentity`.

### Fetch a User's Reviews

To fetch reviews authored by a specific user, use `kurozoraKit.reviews(forUser:)`:

```swift
let userReviews: ResourceCollection<Review> = try await kurozoraKit
    .reviews(forUser: userIdentity)
    .limit(25)
    .response()
```

### Pagination

Use `page.nextCursor` to advance through paginated review collections:

```swift
var cursor: PageCursor? = nil
var allReviews: [Review] = []

repeat {
    let page = try await kurozoraKit
        .reviews(for: showIdentity)
        .cursor(cursor)
        .limit(25)
        .response()
    allReviews.append(contentsOf: page.data)
    cursor = page.nextCursor
} while cursor != nil
```

---

## Delete a Review

`DeleteReviewRequest` permanently removes your review:

```swift
let _: KKSuccess = try await kurozoraKit
    .deleteReview(reviewIdentity)
    .response()
```

---

## `Review` Model

`Review` is a value type (`struct`) conforming to `KurozoraItem`, `IdentityResource`, and `Hashable` with non-optional `attributes`:

```swift
public struct Review: KurozoraItem, IdentityResource, Hashable {
    public let id: KurozoraItemID
    public let type: String
    public let href: String
    public let attributes: Review.Attributes
    public let relationships: Review.Relationships?
}
```

`Review.Attributes` contains:

| Property | Type | Description |
|----------|------|-------------|
| `score` | `Double` | The numerical rating score |
| `description` | `String?` | Optional written review text |
| `createdAt` | `Date` | Timestamp when the review was created |

---

## `UserRating` & `MediaStat`

Catalog models expose aggregated community scores through `UserRating` and `MediaStat`:

```swift
public struct UserRating: Codable, Sendable {
    public let ratingCountList: [Int]   // Distribution per star
    public let averageRating: Double    // Weighted average
    public let ratingCount: Int         // Total votes
}
```

---

## Parental Guide System

The Parental Guide lets the community document content advisories for shows, literatures, and games. Each entry covers a single category with a severity rating, optional frequency and depiction, and an optional reason.

### Fetch Parental Guide

`FetchParentalGuideRequest` returns a `ParentalGuideResponse` whose `data` is `ParentalGuideResponseData` containing both aggregate `stats` and `entries`:

```swift
let guide: ParentalGuideResponse = try await kurozoraKit
    .parentalGuide(for: showIdentity)
    .response()

let stats: ParentalGuideStats = guide.data.stats
let entries: [ParentalGuideEntry] = guide.data.entries
print("Entries: \(entries.count)")
```

Overloads exist for `ShowIdentity`, `LiteratureIdentity`, and `GameIdentity`.

### Submit an Entry

`SubmitParentalGuideEntryRequest` creates or updates the authenticated user's entry using `ParentalGuideEntryRequest`:

```swift
let entry = ParentalGuideEntryRequest(
    category: .violenceAndGore,
    rating: .moderate,
    frequency: .occasional,
    depiction: .shown,
    reason: "Blood is shown during fight scenes but not in graphic detail.",
    isSpoiler: false
)

let response: ParentalGuideEntryResponse = try await kurozoraKit
    .submitParentalGuideEntry(for: showIdentity, request: entry)
    .response()
```

#### `ParentalGuideEntryRequest` Properties

| Property | Type | Description |
|----------|------|-------------|
| `category` | `ParentalGuideCategory` | The content category (required) |
| `rating` | `ParentalGuideRating` | Severity: `.none`, `.mild`, `.moderate`, `.severe` |
| `frequency` | `ParentalGuideFrequency?` | How often: `.brief`, `.occasional`, `.frequent` |
| `depiction` | `ParentalGuideDepiction?` | How shown: `.implied`, `.shown`, `.graphic` |
| `reason` | `String?` | Free-text explanation |
| `isSpoiler` | `Bool` | Whether the reason contains spoilers |

#### `ParentalGuideCategory`

| Case | Supports Depiction |
|------|--------------------|
| `.sexAndNudity` | Yes |
| `.violenceAndGore` | Yes |
| `.profanity` | No |
| `.alcoholDrugsAndSmoking` | No |
| `.frighteningAndIntenseScenes` | Yes |

### Vote on an Entry

`VoteOnParentalGuideEntryRequest` casts or clears a helpfulness vote. Pass a `ParentalGuideVoteRequest` containing an optional `ParentalGuideVote` (`.helpful` or `.unhelpful`; pass `nil` to clear the vote):

```swift
// Mark as helpful
let voteResponse = try await kurozoraKit
    .voteParentalGuideEntry(entryIdentity, request: ParentalGuideVoteRequest(vote: .helpful))
    .response()

// Clear vote (pass nil to clear)
_ = try await kurozoraKit
    .voteParentalGuideEntry(entryIdentity, request: ParentalGuideVoteRequest(vote: nil))
    .response()
```

::: info `ParentalGuideVote` vs. `ParentalGuideHelpfulness`
- **`ParentalGuideVote`** (`String`-backed: `.helpful`, `.unhelpful`) is used in **request payloads** (`ParentalGuideVoteRequest(vote:)`), with `nil` clearing an existing vote.
- **`ParentalGuideHelpfulness`** (`Int`-backed tri-state: `.helpful` = `1`, `.unhelpful` = `-1`, `.disabled` = `0`) is used on **response models** to represent the authenticated user's current vote state.
:::

### Report an Entry

`ReportParentalGuideEntryRequest` files a moderation report against an entry:

```swift
let _: KKSuccess = try await kurozoraKit
    .reportParentalGuideEntry(entryIdentity, reason: .inaccurate, details: nil)
    .response()
```

`ParentalGuideReportReason` cases: `.inaccurate`, `.spoiler`, `.spam`, `.inappropriate`, `.other` (requires `details`).

### Update an Entry

`UpdateParentalGuideEntryRequest` updates an existing entry in place:

```swift
let updatedEntry = ParentalGuideEntryRequest(
    category: .profanity,
    rating: .mild,
    frequency: .brief,
    depiction: nil,
    reason: "Minor cursing in one episode.",
    isSpoiler: false
)

let _: ParentalGuideEntryResponse = try await kurozoraKit
    .updateParentalGuideEntry(entryIdentity, request: updatedEntry)
    .response()
```

### Delete an Entry

```swift
let _: KKSuccess = try await kurozoraKit
    .deleteParentalGuideEntry(entryIdentity)
    .response()
```

---

## Error Handling

All rating, review, and Parental Guide requests throw `APIError`:

```swift
do {
    _ = try await kurozoraKit
        .rate(showIdentity, score: 4.0)
        .description("Great anime!")
        .response()
} catch let error as APIError {
    switch error.statusCode {
    case 401:
        print("Sign in required to submit ratings.")
    case 404:
        print("Resource or review not found.")
    case 409:
        print("Conflict: \(error.message)")
    case 422:
        for apiError in error.errors {
            print("[\(apiError.id)] \(apiError.title): \(apiError.detail)")
        }
    default:
        print("Request failed: \(error.message)")
    }
} catch {
    print("Unexpected error: \(error)")
}
```

See [Error Handling](/sdk-swift/error-handling) for full error handling guidance.
