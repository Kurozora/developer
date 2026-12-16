---
description: Build social timelines in KurozoraKit with home and explore feeds, posting, replies, quote and simple re-shares, hearts, and pinned messages.
---

# Feed & Social

The Kurozora feed is a timeline of user-generated messages. Users can post, reply, re-share, quote, heart, pin, edit, and delete messages. The SDK provides two feed streams — the **home feed** (messages from followed users) and the **explore feed** (discoverable public messages).

---

## `FeedMessage` Model

`FeedMessage` conforms to `KurozoraItem`, `IdentityResource`, `Hashable`, and `@unchecked Sendable` with non-optional `attributes` and `relationships`:

```swift
public final class FeedMessage: KurozoraItem, IdentityResource, Hashable, @unchecked Sendable {
    public let id: KurozoraItemID
    public let type: String
    public let href: String
    public var attributes: FeedMessage.Attributes
    public let relationships: FeedMessage.Relationships
}
```

`FeedMessage.maxCharacterLimit` returns the character limit for the signed-in user (`280` standard, `500` Pro, `1000` Kurozora+).

### `FeedMessage.Attributes`

| Property | Type | Description |
|----------|------|-------------|
| `content` | `String` | Plain-text message body |
| `contentHTML` | `String` | Rendered HTML message body |
| `contentMarkdown` | `String` | Markdown message body |
| `metrics` | `FeedMessage.Attributes.Metrics` | Engagement counts (`heartCount`, `replyCount`, `reShareCount`) |
| `isHearted` | `Bool?` | Whether the authenticated user hearted the message |
| `isNSFW` | `Bool` | Whether the message is marked NSFW |
| `isPinned` | `Bool` | Whether the author pinned the message |
| `isReply` | `Bool` | Whether this message is a reply |
| `isReShare` | `Bool` | Whether this message is a re-share |
| `isReShared` | `Bool` | Whether the authenticated user has re-shared this message |
| `myReShareID` | `KurozoraItemID?` | Identifier of the authenticated user's re-share, if any |
| `isSpoiler` | `Bool` | Whether the message contains spoilers |
| `createdAt` | `Date` | Timestamp when the message was created |

### `FeedMessage.Attributes.Metrics`

```swift
public struct Metrics: Codable, Sendable {
    public var heartCount: Int
    public var replyCount: Int
    public var reShareCount: Int
}
```

### `FeedMessage.Relationships`

```swift
public struct Relationships: Codable, Sendable {
    public let users: ResourceCollection<User>
    public let parent: ResourceCollection<FeedMessage>?
    public let messages: ResourceCollection<FeedMessage>?
}
```

---

## Feed Home (Timeline)

`FeedHomeRequest` fetches messages from followed users:

```swift
let homeFeed: ResourceCollection<FeedMessage> = try await kurozoraKit
    .feedHome()
    .limit(25)
    .response()

for message in homeFeed.data {
    print(message.attributes.content)
}
```

Modifiers: `.cursor(_:)`, `.limit(_:)`.

---

## Explore Feed

`FeedExploreRequest` fetches discoverable public messages:

```swift
let exploreFeed: ResourceCollection<FeedMessage> = try await kurozoraKit
    .feedExplore()
    .limit(25)
    .response()
```

Supports the same `.cursor(_:)` and `.limit(_:)` modifiers as the home feed.

---

## Explore Page

For the catalog explore landing page (`ExploreCategory` rows), call `kurozoraKit.explore()` with optional `KurozoraItemID?` filters:

```swift
let explore = try await kurozoraKit
    .explore()
    .genre(genreID)  // KurozoraItemID?
    .theme(themeID)  // KurozoraItemID?
    .response()

for category in explore.data {
    print(category.attributes.title)
}
```

To drill into a category's paginated contents, use `kurozoraKit.exploreCategory(_:)`:

```swift
let categoryDetail = try await kurozoraKit
    .exploreCategory(categoryIdentity)
    .limit(20)
    .response()
```

---

## Post a Message

`PostFeedMessageRequest` publishes a new message using `FeedMessageRequest`:

```swift
let message = FeedMessageRequest(
    content: "Just finished watching an amazing anime!",
    parentIdentity: nil,  // nil for top-level post
    isReply: nil,
    isReShare: nil,
    isNSFW: false,
    isSpoiler: false
)

let response: ResourceCollection<FeedMessage> = try await kurozoraKit
    .postFeedMessage(message)
    .response()
```

### Reply to a Message

```swift
let reply = FeedMessageRequest(
    content: "I agree, it was great!",
    parentIdentity: parentMessageIdentity,
    isReply: true,
    isReShare: nil,
    isNSFW: false,
    isSpoiler: false
)

_ = try await kurozoraKit
    .postFeedMessage(reply)
    .response()
```

### Re-share a Message

```swift
let reshare = FeedMessageRequest(
    content: "",  // empty string for a simple re-share, or add text for a quote
    parentIdentity: originalMessageIdentity,
    isReply: nil,
    isReShare: true,
    isNSFW: false,
    isSpoiler: false
)

_ = try await kurozoraKit
    .postFeedMessage(reshare)
    .response()
```

---

## Feed Message Detail

`FeedMessageDetailRequest` fetches a single message by its `FeedMessageIdentity`:

```swift
let detail: ResourceCollection<FeedMessage> = try await kurozoraKit
    .feedMessageDetail(messageIdentity)
    .response()

if let message = detail.data.first {
    print(message.attributes.content)
}
```

---

## Feed Message Replies

`FeedMessageRepliesRequest` fetches paginated replies to a message:

```swift
let replies: ResourceCollection<FeedMessage> = try await kurozoraKit
    .replies(forFeedMessage: messageIdentity)
    .limit(25)
    .response()
```

---

## Feed Message Quotes & Re-shares

Quote re-shares (re-shares with added commentary) and simple re-shares are fetched through separate endpoints. Both return `ResourceCollection<FeedMessage>` and support `ReSharesSortType`:

```swift
// Quote re-shares
let quotes: ResourceCollection<FeedMessage> = try await kurozoraKit
    .quotes(forFeedMessage: messageIdentity)
    .sort(.top)
    .limit(25)
    .response()

// Simple re-shares
let reshares: ResourceCollection<FeedMessage> = try await kurozoraKit
    .reShares(forFeedMessage: messageIdentity)
    .sort(.recent)
    .limit(25)
    .response()
```

### `ReSharesSortType`

| Case | Description |
|------|-------------|
| `.top` | Top-ranked re-shares first |
| `.recent` | Most recent re-shares first (default) |

---

## Heart / Un-heart

`HeartFeedMessageRequest` toggles the authenticated user's heart state and returns `FeedMessageUpdateResponse`:

```swift
let response: FeedMessageUpdateResponse = try await kurozoraKit
    .heartFeedMessage(messageIdentity)
    .response()

if let isHearted = response.data.isHearted {
    print("Hearted: \(isHearted)")
}
```

You can also apply the update directly to an existing `FeedMessage` in memory with `message.attributes.update(using: response.data)`, which automatically adjusts `metrics.heartCount`.

---

## Pin / Un-pin

`PinFeedMessageRequest` toggles pinning on a message authored by the current user:

```swift
let response: FeedMessageUpdateResponse = try await kurozoraKit
    .pinFeedMessage(messageIdentity)
    .response()

print("Pinned: \(response.data.isPinned ?? false)")
```

---

## Update a Message

`UpdateFeedMessageRequest` updates the content, NSFW, and spoiler flags of a message you authored:

```swift
let update = FeedMessageUpdateRequest(
    feedMessageIdentity: messageIdentity,
    content: "Edited content here",
    isNSFW: false,
    isSpoiler: true
)

let response: FeedMessageUpdateResponse = try await kurozoraKit
    .updateFeedMessage(update)
    .response()
```

---

## Delete a Message

```swift
let _: KKSuccess = try await kurozoraKit
    .deleteFeedMessage(messageIdentity)
    .response()
```

---

## User Feed Messages

Fetch messages by a specific user or by the authenticated user:

```swift
// Specific user
let messages: ResourceCollection<FeedMessage> = try await kurozoraKit
    .feedMessages(forUser: userIdentity)
    .limit(25)
    .response()

// Authenticated user
let myMessages: ResourceCollection<FeedMessage> = try await kurozoraKit
    .myFeedMessages()
    .limit(25)
    .response()
```

---

## Complete Examples

### Reading the Home Feed

```swift
func loadHomeFeed() async throws {
    var cursor: PageCursor? = nil
    var allMessages: [FeedMessage] = []

    repeat {
        let page = try await kurozoraKit
            .feedHome()
            .cursor(cursor)
            .limit(25)
            .response()
        allMessages.append(contentsOf: page.data)
        cursor = page.nextCursor
    } while cursor != nil

    for message in allMessages {
        let author = message.relationships.users.data.first
        let username = author?.attributes.username ?? "unknown"
        print("@\(username) (\(message.attributes.metrics.heartCount) ♥): \(message.attributes.content)")
    }
}
```

### Posting and Interacting

```swift
// Post a new message
let post = try await kurozoraKit
    .postFeedMessage(FeedMessageRequest(
        content: "What is everyone watching this season?",
        parentIdentity: nil,
        isReply: nil,
        isReShare: nil,
        isNSFW: false,
        isSpoiler: false
    ))
    .response()

if let newMessage = post.data.first {
    let messageIdentity = FeedMessageIdentity(id: newMessage.id)

    // Heart the message
    let heartUpdate = try await kurozoraKit
        .heartFeedMessage(messageIdentity)
        .response()
    newMessage.attributes.update(using: heartUpdate.data)

    // Reply to it
    _ = try await kurozoraKit
        .postFeedMessage(FeedMessageRequest(
            content: "I'm watching the new season!",
            parentIdentity: messageIdentity,
            isReply: true,
            isReShare: nil,
            isNSFW: false,
            isSpoiler: false
        ))
        .response()
}
```
