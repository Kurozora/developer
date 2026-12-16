---
description: Track episode and season watch progress, fetch Up Next episodes and filler-filtered season lists, and integrate with WidgetKit and App Intents.
---

# Watch Status & Reminders

Track progress through episodes and seasons, subscribe to release reminders, and surface the next unwatched episode for each show in a user's library.

---

## Episode Watch Status

`UpdateEpisodeWatchStatusRequest` toggles whether a single episode is marked watched or unwatched via `kurozoraKit.updateWatchStatus(forEpisode:)`:

```swift
let response: EpisodeUpdateResponse = try await kurozoraKit
    .updateWatchStatus(forEpisode: episodeIdentity)
    .response()

print("Watched: \(response.data.isWatched) (\(response.data.watchStatus))")
```

### `WatchStatus` Enum

`WatchStatus` is a tri-state `Int`-backed enum:

```swift
public enum WatchStatus: Int, Codable, Sendable {
    case notWatched = -1
    case disabled   =  0
    case watched    =  1
}
```

| Case | Raw Value | `Bool?` Init |
|------|-----------|--------------|
| `.watched` | `1` | `true` |
| `.notWatched` | `-1` | `false` |
| `.disabled` | `0` | `nil` |

Initialize from an optional boolean:

```swift
WatchStatus(true)   // .watched
WatchStatus(false)  // .notWatched
WatchStatus(nil)    // .disabled
```

### `EpisodeUpdateResponse` & `EpisodeUpdate`

`EpisodeUpdateResponse` contains a single `EpisodeUpdate` value:

```swift
public struct EpisodeUpdateResponse: Codable, Sendable {
    public let data: EpisodeUpdate
}

public struct EpisodeUpdate: Codable, Sendable {
    public let isWatched: Bool
    public var watchStatus: WatchStatus { get }
}
```

---

## Season Watch Status

`UpdateSeasonWatchStatusRequest` toggles the watched state for an entire season in a single call:

```swift
let response: SeasonUpdateResponse = try await kurozoraKit
    .updateWatchStatus(forSeason: seasonIdentity)
    .response()

print("Season watched: \(response.data.isWatched) (\(response.data.watchStatus))")
```

### `SeasonUpdateResponse` & `SeasonUpdate`

`SeasonUpdateResponse` wraps a single `SeasonUpdate` value matching the same shape as `EpisodeUpdate`:

```swift
public struct SeasonUpdateResponse: Codable, Sendable {
    public let data: SeasonUpdate
}

public struct SeasonUpdate: Codable, Sendable {
    public let isWatched: Bool
    public var watchStatus: WatchStatus { get }
}
```

---

## Fetch Season Episodes

`SeasonEpisodesRequest` returns paginated episode identities for a season with optional filler filtering:

```swift
let episodes: ResourceCollection<EpisodeIdentity> = try await kurozoraKit
    .episodes(for: seasonIdentity)
    .hideFillers(true)
    .limit(50)
    .response()

for episode in episodes.data {
    print("Episode \(episode.id.rawValue)")
}
```

Modifiers:

| Modifier | Type | Description |
|----------|------|-------------|
| `.cursor(_:)` | `PageCursor?` | Pagination cursor |
| `.limit(_:)` | `Int` | Items per page (default: 25) |
| `.hideFillers(_:)` | `Bool` | Exclude filler episodes from results |

---

## Up Next Episodes

`UpNextEpisodesRequest` returns the next unwatched episode for each show in the authenticated user's library, or scoped to a single show:

```swift
// All up-next episodes
let upNext: ResourceCollection<EpisodeIdentity> = try await kurozoraKit
    .upNextEpisodes()
    .limit(10)
    .response()

// Up-next for a specific show
let forShow: ResourceCollection<EpisodeIdentity> = try await kurozoraKit
    .upNextEpisodes(for: showIdentity)
    .response()
```

Fetch full episode details by passing the identities to `kurozoraKit.details(_:)` (or `kurozoraKit.detail(_:)` for a single item).

---

## Episode Suggestions

Fetch suggested episodes for a given episode via `kurozoraKit.suggestions(for:)`:

```swift
let suggestions: ResourceCollection<EpisodeIdentity> = try await kurozoraKit
    .suggestions(for: episodeIdentity)
    .limit(5)
    .response()

for suggestion in suggestions.data {
    print("Try episode \(suggestion.id.rawValue)")
}
```

---

## Reminder Subscription URL

`kurozoraKit.reminderSubscriptionURL` returns an iCal-compatible URL that users can subscribe to in Apple Calendar, Google Calendar, or other calendar apps. Reminders added to a user's library automatically appear as calendar events:

```swift
let url = kurozoraKit.reminderSubscriptionURL
// https://api.kurozora.app/v1/me/reminders/download
```

---

## Error Handling

Watch-status endpoints throw `APIError` on failure:

```swift
do {
    let response = try await kurozoraKit
        .updateWatchStatus(forEpisode: episodeIdentity)
        .response()
    print("New status: \(response.data.watchStatus)")
} catch let error as APIError {
    switch error.statusCode {
    case 401:
        // User must be signed in to track watch status
        handleSessionExpired()
    case 404:
        // Episode or season identity does not exist
        print("Episode not found.")
    case 409:
        // Episode cannot be marked watched (for example, not yet aired)
        print("Cannot update watch status: \(error.message)")
    default:
        print("Watch status error: \(error.message)")
    }
} catch {
    print("Unexpected error: \(error)")
}
```

---

## Example: Integrating KurozoraKit with App Intents & WidgetKit

KurozoraKit is a pure networking and model SDK — it does not ship prebuilt WidgetKit or Siri/App Intents targets, but its `Sendable` request types and shared Keychain support make it straightforward to power extensions in your own app.

### Sharing Credentials with an Extension

1. **Enable App Groups** in both your main app target and your WidgetKit / App Intents extension target.
2. **Use a shared Keychain access group** with `KeychainAccess` so your extension can read the user's bearer token.
3. **Note on `User-Agent`:** `KurozoraKit` automatically walks up from `.appex` bundles to resolve your containing `.app` bundle metadata for the `User-Agent` header.

### Example WidgetKit `TimelineProvider`

```swift
import KeychainAccess
import KurozoraKit
import WidgetKit

struct UpNextProvider: TimelineProvider {
    func getTimeline(in context: Context, completion: @escaping (Timeline<UpNextEntry>) -> Void) {
        let keychain = Keychain(service: "MyApp", accessGroup: "TEAMID.com.myapp.shared")
        let token = (try? keychain.get("authenticationToken")) ?? ""
        let kurozoraKit = KurozoraKit(
            apiEndpoint: .v1,
            apiKey: Secrets.apiKey,
            authenticationKey: token
        )

        Task {
            do {
                let upNext = try await kurozoraKit
                    .upNextEpisodes()
                    .limit(5)
                    .response()
                let entries = upNext.data.map { UpNextEntry(date: .now, identity: $0) }
                let nextRefresh = Date().addingTimeInterval(3600)
                completion(Timeline(entries: entries, policy: .after(nextRefresh)))
            } catch {
                let retryDate = Date().addingTimeInterval(300)
                completion(Timeline(entries: [], policy: .after(retryDate)))
            }
        }
    }
}
```

### Example App Intent Search Action

Inside an `AppIntent` in your app, call `kurozoraKit.search(.kurozora, ...)` to handle voice or Spotlight queries:

```swift
let results = try await kurozoraKit
    .search(.kurozora, types: [.shows, .literatures], query: searchQuery)
    .limit(5)
    .response()
```

---

## Complete Example

```swift
import KurozoraKit

let kurozoraKit = KurozoraKit(
    apiEndpoint: .v1,
    apiKey: "your-api-key",
    authenticationKey: "user-auth-token"
)

// 1. Toggle an episode's watch status
let watchResponse = try await kurozoraKit
    .updateWatchStatus(forEpisode: episodeIdentity)
    .response()

switch watchResponse.data.watchStatus {
case .watched:
    print("Episode marked watched")
case .notWatched:
    print("Episode marked unwatched")
case .disabled:
    print("Watch status cannot be changed")
}

// 2. Mark an entire season as watched
let seasonResponse = try await kurozoraKit
    .updateWatchStatus(forSeason: seasonIdentity)
    .response()
print("Season watched: \(seasonResponse.data.isWatched)")

// 3. Fetch the next unwatched episodes
let upNext = try await kurozoraKit
    .upNextEpisodes()
    .limit(10)
    .response()

// 4. Batch-fetch full episode details
let episodes = try await kurozoraKit
    .details(upNext.data)
    .response()

for episode in episodes.data {
    print("S\(episode.attributes.seasonNumber)E\(episode.attributes.number): \(episode.attributes.title)")
}

// 5. Retrieve the calendar subscription URL
let calendarURL = kurozoraKit.reminderSubscriptionURL
print("Calendar URL: \(calendarURL.absoluteString)")
```
