---
description: Manage a user's shows, literatures, and games libraries in KurozoraKit, including sorting, pagination, batch updates, favorites, reminders, and imports.
---

# Library Management

The Kurozora library tracks what a user has watched, read, and played across three media kinds: **shows** (anime), **literatures** (manga), and **games**. Each item in a library carries a status, optional rating and review, favorite/reminder/hidden toggles, and a rewatch count inside its `attributes.library` (`LibraryAttributes`) payload.

All library write operations and personal library queries require an authenticated user session.

---

## `LibraryKind`

`LibraryKind` is an `Int`-backed enum that selects which media collection you are targeting:

```swift
public enum LibraryKind: Int, CaseIterable, Sendable {
    case shows      = 0
    case literatures = 1
    case games      = 2
}
```

Every library method accepts a `LibraryKind` as its first argument.

---

## `LibraryStatus`

`LibraryStatus` models where an item sits in a user's collection. Use the enum cases for readability:

```swift
public enum LibraryStatus: Int, Codable, Sendable {
    case none       = -1  // no status assigned
    case inProgress =  0  // currently watching/reading/playing
    case dropped    =  1  // stopped
    case planning   =  2  // plan to start
    case completed  =  3  // finished
    case onHold     =  4  // paused
    case ignored    =  5  // explicitly ignored
    case interested =  6  // considering
}
```

The `.sectionValue` property returns the API section string (for example, `"InProgress"`, `"OnHold"`), and `LibraryStatus.all` lists all active status buckets.

---

## Fetch the Library

Create a `LibraryRequest` through `kurozoraKit.library(_:status:)`, configure sorting and pagination with modifiers, then call `.response()`:

```swift
let response: LibraryResponse = try await kurozoraKit
    .library(.shows, status: .inProgress)
    .sorted(by: .alphabetically, .ascending)
    .limit(25)
    .response()

// response.data is a Library struct with typed arrays per kind
for show in response.data.shows ?? [] {
    print(show.attributes.title)
}
```

### Sorting

`LibrarySortType` and `LibrarySortOption` work together. Each sort type accepts specific sort options:

| Sort Type | Valid Options |
|-----------|---------------|
| `.alphabetically` | `.ascending`, `.descending` |
| `.popularity` | `.most`, `.least` |
| `.date` | `.newest`, `.oldest` |
| `.rating` | `.best`, `.worst` |
| `.myRating` | `.best`, `.worst` |

```swift
let topRated = try await kurozoraKit
    .library(.games, status: .completed)
    .sorted(by: .rating, .best)
    .response()
```

### Pagination

Use `.cursor(_:)` with `response.nextCursor` for cursor-based pagination:

```swift
var cursor: PageCursor? = nil
var allShows: [Show] = []

repeat {
    let response = try await kurozoraKit
        .library(.shows, status: .inProgress)
        .cursor(cursor)
        .limit(25)
        .response()
    allShows.append(contentsOf: response.data.shows ?? [])
    cursor = response.nextCursor
} while cursor != nil
```

---

## Add to Library

`LibraryAddRequest` adds one or more items with a given status. Pass String-backed `KurozoraItemID` values; items are automatically chunked in batches of 25:

```swift
let response: LibraryUpdateResponse = try await kurozoraKit
    .addToLibrary(.shows, status: .planning, itemIDs: ["123", "456"])
    .response()

// response.data is a single LibraryUpdate (typealias for LibraryAttributes)
print("Assigned status: \(response.data.status?.stringValue ?? "None")")
```

---

## Update Library Entries

`LibraryUpdateRequest` modifies existing library entries. Set any combination of modifiers then call `.response()`:

```swift
let response: LibraryUpdateResponse = try await kurozoraKit
    .updateInLibrary(.shows, itemIDs: ["123"])
    .rewatchCount(3)
    .hidden(false)
    .response()

print("Rewatch count: \(response.data.rewatchCount ?? 0)")
```

Available modifiers:

| Modifier | Type | Description |
|----------|------|-------------|
| `.rewatchCount(_:)` | `Int?` | Sets the number of times rewatched/reread/replayed |
| `.hidden(_:)` | `Bool?` | Controls whether the entry is hidden from public profile views |

---

## Remove from Library

`LibraryRemoveRequest` removes one or more items from the user's library:

```swift
let response: LibraryUpdateResponse = try await kurozoraKit
    .removeFromLibrary(.shows, itemIDs: ["789"])
    .response()
```

---

## Clear Library

`ClearLibraryRequest` removes every item from a given library kind. Requires the account password for confirmation:

```swift
let success: KKSuccess = try await kurozoraKit
    .clearLibrary(.shows, password: "••••••••")
    .response()
```

---

## Import Library

`ImportLibraryRequest` imports a library export file from MyAnimeList or Kitsu as multipart form data:

```swift
let fileURL = Bundle.main.url(forResource: "myanimelist_export", withExtension: "xml")!
let success: KKSuccess = try await kurozoraKit
    .importLibrary(.shows, service: .mal, behavior: .merge, filePath: fileURL)
    .response()
```

### `LibraryImport.Service`

| Case | Raw Value | Description |
|------|-----------|-------------|
| `.mal` | `0` | MyAnimeList export |
| `.kitsu` | `1` | Kitsu export |

### `LibraryImport.Behavior`

| Case | Raw Value | Description |
|------|-----------|-------------|
| `.overwrite` | `0` | Overwrites existing entries in the library with imported entries |
| `.merge` | `1` | Merges imported entries with existing library entries |

::: tip Incremental Imports
Choose `.merge` when importing updates on top of an existing Kurozora library. Use `.overwrite` only when replacing existing entries intentionally.
:::

---

## Favorites

`FavoriteRequest` toggles the favorite state for one or more library items and returns a `FavoriteResponse` whose `data` (`Favorite`) exposes `favoriteStatus: FavoriteStatus`:

```swift
let response: FavoriteResponse = try await kurozoraKit
    .toggleFavorite(inLibrary: .shows, itemIDs: ["123"])
    .response()

print("Favorite status: \(response.data.favoriteStatus)")
```

`FavoriteStatus` is a tri-state enum:

| Case | Raw Value | `Bool?` Init |
|------|-----------|--------------|
| `.notFavorited` | `-1` | `false` |
| `.disabled` | `0` | `nil` |
| `.favorited` | `1` | `true` |

---

## Reminders

`ReminderRequest` toggles the reminder state so the user is notified when new episodes or chapters release. `ReminderResponse.data` (`Reminder`) exposes `reminderStatus: ReminderStatus`:

```swift
let response: ReminderResponse = try await kurozoraKit
    .toggleReminder(inLibrary: .shows, itemIDs: ["123"])
    .response()

print("Reminder status: \(response.data.reminderStatus)")
```

`ReminderStatus` follows the same tri-state pattern:

| Case | Raw Value | `Bool?` Init |
|------|-----------|--------------|
| `.notReminded` | `-1` | `false` |
| `.disabled` | `0` | `nil` |
| `.reminded` | `1` | `true` |

---

## Fetching Favorites, Reminders & Other Users' Libraries

### My Favorites and Reminders

```swift
let myFavorites: FavoriteLibraryResponse = try await kurozoraKit
    .myFavorites(.shows)
    .response()

let myReminders: ReminderLibraryResponse = try await kurozoraKit
    .myReminders(.shows)
    .response()
```

### Another User's Library & Favorites

Browse any public user's library with `kurozoraKit.library(forUser:kind:status:)` or their favorites with `kurozoraKit.favorites(forUser:kind:)`:

```swift
let userLibrary: LibraryResponse = try await kurozoraKit
    .library(forUser: userIdentity, kind: .literatures, status: .completed)
    .sorted(by: .rating, .best)
    .limit(50)
    .response()

let userFavorites: FavoriteLibraryResponse = try await kurozoraKit
    .favorites(forUser: userIdentity, kind: .shows)
    .response()
```

---

## Response Models

### `LibraryResponse` & `Library`

`LibraryResponse` wraps a `Library` container with optional typed arrays for each media kind, plus pagination metadata:

```swift
public struct LibraryResponse: Codable, Sendable {
    public let data: Library
    public let next: String?
    public let total: Int?
    public var nextCursor: PageCursor? { ... }
}

public struct Library: Codable, Sendable {
    public let games: [Game]?
    public let literatures: [Literature]?
    public let shows: [Show]?
}
```

Only the array corresponding to the requested `LibraryKind` is populated in `response.data`.

### `LibraryUpdateResponse` & `LibraryAttributes`

`addToLibrary`, `updateInLibrary`, and `removeFromLibrary` return `LibraryUpdateResponse`, which contains a single `LibraryUpdate` (`public typealias LibraryUpdate = LibraryAttributes`):

```swift
public struct LibraryUpdateResponse: Codable, Sendable {
    public let data: LibraryUpdate
}

public struct LibraryAttributes: Codable, Sendable {
    public var rating: Double?
    public var review: String?
    public var status: LibraryStatus?
    public var rewatchCount: Int?
    public var favoriteStatus: FavoriteStatus { get set }
    public var reminderStatus: ReminderStatus { get set }
    public var hiddenStatus: HiddenStatus { get set }
}
```

Each returned `Show`, `Literature`, or `Game` model also carries an optional `attributes.library: LibraryAttributes?` that you can update in place using `library.update(using: response.data)`.

---

## Tri-State Status Types

Library toggles use tri-state enums encoding `-1`, `0`, and `1`, each with a `Bool?` initializer:

```swift
// FavoriteStatus: notFavorited(-1), disabled(0), favorited(1)
// ReminderStatus: notReminded(-1), disabled(0), reminded(1)
// HiddenStatus:   notHidden(-1),   disabled(0), hidden(1)

let favorited = FavoriteStatus(true)     // .favorited
let unfavorited = FavoriteStatus(false)  // .notFavorited
let unavailable = FavoriteStatus(nil)    // .disabled
```

The `.disabled` state typically appears when an item is not in the user's library or when the toggle is unavailable for that resource.

---

## Request Chunking

Batch library methods (`addToLibrary`, `updateInLibrary`, `removeFromLibrary`, `toggleFavorite`, `toggleReminder`) automatically chunk `itemIDs` into sequential batches of 25 and return the last response:

```swift
let manyIDs: [KurozoraItemID] = (1...500).map { KurozoraItemID("\($0)") }

_ = try await kurozoraKit
    .addToLibrary(.shows, status: .planning, itemIDs: manyIDs)
    .response()
// Internally sends 20 requests of 25 items each
```

---

## Error Handling

All library requests throw `APIError` on failure. Inspect `error.statusCode` and `error.errors` to handle specific error conditions:

```swift
do {
    let library = try await kurozoraKit
        .library(.shows, status: .inProgress)
        .response()
    print("Loaded \(library.data.shows?.count ?? 0) shows")
} catch let error as APIError {
    switch error.statusCode {
    case 401:
        // User is not signed in or token expired
        handleSessionExpired()
    case 404:
        // Requested item or user does not exist
        showNotFound()
    case 422:
        for apiError in error.errors {
            print("[\(apiError.id)] \(apiError.title): \(apiError.detail)")
        }
    default:
        print("Library request failed: \(error.message)")
    }
} catch {
    print("Unexpected error: \(error)")
}
```

See [Error Handling](/sdk-swift/error-handling) for full error handling patterns.

---

## Complete Example

```swift
import KurozoraKit

let kurozoraKit = KurozoraKit(
    apiEndpoint: .v1,
    apiKey: "your-api-key",
    authenticationKey: "user-auth-token"
)

// 1. Fetch currently watching shows
let watching = try await kurozoraKit
    .library(.shows, status: .inProgress)
    .sorted(by: .date, .newest)
    .limit(10)
    .response()

for show in watching.data.shows ?? [] {
    print(show.attributes.title)
}

// 2. Add a new show to planning
let addResponse = try await kurozoraKit
    .addToLibrary(.shows, status: .planning, itemIDs: ["42"])
    .response()

// 3. Update the rewatch count
let updateResponse = try await kurozoraKit
    .updateInLibrary(.shows, itemIDs: ["42"])
    .rewatchCount(2)
    .response()

// 4. Toggle favorite
let favoriteResponse = try await kurozoraKit
    .toggleFavorite(inLibrary: .shows, itemIDs: ["42"])
    .response()

// 5. Remove a dropped show
let removeResponse = try await kurozoraKit
    .removeFromLibrary(.shows, itemIDs: ["99"])
    .response()
```
