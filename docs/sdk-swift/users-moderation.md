---
description: Work with user profiles, directories, achievements, social follow and block graphs, notification CRUD, and moderation timeouts and appeals in KurozoraKit.
---

# Users & Moderation

KurozoraKit provides typed request builders for managing user profiles, browsing the user directory, viewing achievements, managing follow and block lists, handling in-app notifications, and working with moderation timeouts and appeals.

---

## User Profiles & Directory

### Fetch Authenticated User Profile

`profileDetails()` fetches the signed-in user's profile and automatically updates `User.current` and posts `.KUserIsSignedInDidChange`:

```swift
let response: ResourceCollection<User> = try await kurozoraKit
    .profileDetails()
    .response()

if let me = response.data.first {
    print("Username: \(me.attributes.username)")
    print("Achievements unlocked: \(me.attributes.achievementsCount ?? 0)")
}
```

### Update Authenticated User Profile

On iOS and macOS (`#if !os(watchOS)`), update profile metadata, avatar, or banner using `ProfileUpdateRequest` and `updateProfile(_:)`:

```swift
let update = ProfileUpdateRequest(
    username: "new_slug",
    nickname: "New Display Name",
    biography: "Anime & RPG enthusiast.",
    profileImageRequest: .update(url: localAvatarFileURL),
    bannerImageRequest: nil, // pass .delete to remove an existing image
    preferredLanguage: "en",
    preferredTVRating: 4,
    preferredTimezone: "UTC"
)

let response: UserUpdateResponse = try await kurozoraKit
    .updateProfile(update)
    .response()
```

`ProfileUpdateImageRequest` cases:

| Case | Description |
|------|-------------|
| `.update(url: URL?)` | Uploads the image file at the given local `URL` |
| `.delete` | Removes the current profile or banner image |

::: info Platform Availability
`updateProfile(_:)` is unavailable on watchOS (`#if !os(watchOS)`).
:::

### Browse Global User Directory

`userIndex()` returns a paginated `ResourceCollection<UserIdentity>` with optional sorting via `.sort(_:direction:)`:

```swift
let users: ResourceCollection<UserIdentity> = try await kurozoraKit
    .userIndex()
    .sort("reputation", direction: "desc")
    .limit(25)
    .response()

// Fetch next page
if let nextCursor = users.nextCursor {
    let nextPage = try await kurozoraKit
        .userIndex()
        .cursor(nextCursor)
        .limit(25)
        .response()
}
```

You can also search users directly by username with `kurozoraKit.searchUsers(_:)`:

```swift
let matches: ResourceCollection<User> = try await kurozoraKit
    .searchUsers("kuro")
    .response()
```

---

## Achievements

Fetch all achievements available to a user — including each achievement's locked or unlocked state — with `achievements(forUser:)`:

```swift
let achievements: ResourceCollection<Achievement> = try await kurozoraKit
    .achievements(forUser: userIdentity)
    .limit(25)
    .response()

for achievement in achievements.data {
    let status = achievement.attributes.achievedAt != nil ? "Unlocked" : "Locked"
    print("[\(status)] \(achievement.attributes.name): \(achievement.attributes.description)")
}
```

### `Achievement` Model

```swift
public struct Achievement: Codable, Hashable, Sendable {
    public let id: String
    public let type: String
    public var attributes: Achievement.Attributes
}

public extension Achievement {
    struct Attributes: Codable, Sendable {
        public let name: String
        public let description: String
        public let symbol: Media?
        public let achievedAt: Date? // nil while locked
    }
}
```

A user's total unlocked count is also available directly on `User.Attributes.achievementsCount: Int?`.

---

## Social Graphs (Follows & Blocks)

### Following Users

Toggle follow state for another user with `toggleFollow(_:)`:

```swift
let response: FollowUpdateResponse = try await kurozoraKit
    .toggleFollow(targetUserIdentity)
    .response()

print("Follow status: \(response.data.followStatus)")
// Apply directly to an existing User model
user.attributes.update(using: response.data)
```

Fetch followers or following lists for any user or for the authenticated user using `UsersListType` (`.followers` or `.following`):

```swift
// Another user's followers
let followers: ResourceCollection<UserIdentity> = try await kurozoraKit
    .followList(forUser: targetUserIdentity, .followers)
    .limit(25)
    .response()

// Authenticated user's following list
let myFollowing: ResourceCollection<UserIdentity> = try await kurozoraKit
    .myFollowList(.following)
    .limit(25)
    .response()
```

### Blocking Users

Toggle block state with `toggleBlock(_:)`:

```swift
let response: BlockUpdateResponse = try await kurozoraKit
    .toggleBlock(targetUserIdentity)
    .response()

print("Block status: \(response.data.blockStatus)")
print("Blocked by target: \(response.data.isBlockedBy ?? false)")

// Sync User.Attributes in place
user.attributes.update(using: response.data)
```

Fetch block lists with `blockList(forUser:)` or `myBlockList()`:

```swift
// Authenticated user's blocked accounts
let myBlocked: ResourceCollection<UserIdentity> = try await kurozoraKit
    .myBlockList()
    .limit(25)
    .response()

// Another user's block list (subject to server permissions)
let userBlocked: ResourceCollection<UserIdentity> = try await kurozoraKit
    .blockList(forUser: targetUserIdentity)
    .limit(25)
    .response()
```

`User.Attributes` exposes both directions of blocking:

- `user.attributes.blockStatus: BlockStatus` — whether the current user has blocked this user (`.blocked`, `.notBlocked`, `.disabled`).
- `user.attributes.isBlockedBy: Bool?` — whether this user has blocked the current user.

---

## Notifications CRUD

Manage the authenticated user's notification inbox alongside realtime events from [Real-time Events](/sdk-swift/realtime):

### List & Fetch Detail

```swift
// Fetch all notifications
let inbox: ResourceCollection<UserNotification> = try await kurozoraKit
    .notifications()
    .response()

// Fetch details for a single notification
if let first = inbox.data.first {
    let detail: ResourceCollection<UserNotification> = try await kurozoraKit
        .notificationDetail(first)
        .response()
}
```

### Mark Read or Unread

Use `updateNotification(_:readStatus:)` with `ReadStatus` (`.unread` = `0`, `.read` = `1`):

```swift
let updated: UserNotificationUpdateResponse = try await kurozoraKit
    .updateNotification(notification.id.rawValue, readStatus: .read)
    .response()
```

### Delete Notifications

Delete a single notification, a batch of notifications, or the entire inbox:

```swift
// Delete one notification
let _: KKSuccess = try await kurozoraKit
    .deleteNotification(notification)
    .response()

// Delete multiple notifications in a single call
let _: KKSuccess = try await kurozoraKit
    .deleteNotifications([notification1, notification2])
    .response()

// Clear every notification belonging to the authenticated user
let _: KKSuccess = try await kurozoraKit
    .deleteAllNotifications()
    .response()
```

::: tip Echo Prevention with WebSockets
`updateNotification` and `deleteNotification*` automatically attach the active WebSocket `X-Socket-ID` header when connected, preventing redundant echo events on the initiating client while still syncing your other devices in real time.
:::

---

## Moderation Timeouts & Appeals

KurozoraKit v2.2 adds full support for staff-issued moderation timeouts and user-submitted timeout appeals.

### Detecting an Active Timeout

When a timed-out user calls a restricted endpoint, the API returns HTTP `403` with `KKError.id == 40023`. Check `APIError.isUserTimedOut` to detect this condition:

```swift
do {
    _ = try await kurozoraKit.postFeedMessage(message).response()
} catch let error as APIError where error.isUserTimedOut {
    // Route user to timeout status & appeal screen
    presentTimeoutAppealUI()
}
```

### Filing & Updating a Timeout Appeal (User)

Timed-out users can file an appeal or edit their existing appeal message:

```swift
// File a new appeal against the active timeout
let appealResponse: UserTimeoutResponse = try await kurozoraKit
    .appealTimeout(message: "I understand the guidelines and won't repeat this.")
    .response()

// Update an existing appeal message
let updatedAppeal: UserTimeoutResponse = try await kurozoraKit
    .updateAppealTimeout(message: "Updated appeal with additional context.")
    .response()
```

### Issuing & Revoking Timeouts (Staff / Moderators)

Authorized moderators can issue or revoke a timeout against a target user:

```swift
// Issue a 7-day timeout for spam with an optional staff note
let issued: UserTimeoutResponse = try await kurozoraKit
    .issueTimeout(
        targetUserIdentity,
        duration: .sevenDays,
        reason: .spam,
        note: "Repeated promotional spam in explore feed."
    )
    .response()

// Revoke an active timeout early
let revoked: KKSuccess = try await kurozoraKit
    .revokeTimeout(targetUserIdentity)
    .response()
```

### `TimeoutDuration`

| Case | Raw Value | Meaning |
|------|-----------|---------|
| `.oneHour` | `1` | 1-hour suspension |
| `.oneDay` | `2` | 1-day suspension |
| `.threeDays` | `3` | 3-day suspension |
| `.sevenDays` | `4` | 7-day suspension |
| `.thirtyDays` | `5` | 30-day suspension |
| `.permanent` | `6` | Permanent suspension |

### `TimeoutReason`

| Case | Raw Value | Meaning |
|------|-----------|---------|
| `.spam` | `1` | Spam |
| `.harassment` | `2` | Harassment |
| `.nsfw` | `3` | NSFW policy violation |
| `.impersonation` | `4` | Impersonation |
| `.hate` | `5` | Hate speech |
| `.other` | `6` | Other policy violation |

### `UserTimeout` & `UserTimeoutAppeal` Models

```swift
public struct UserTimeoutResponse: Codable, Sendable {
    public let data: [UserTimeout]
}

public struct UserTimeout: Codable, Sendable, Identifiable {
    public let id: String
    public let type: String
    public let attributes: UserTimeout.Attributes
    public let relationships: UserTimeout.Relationships?
}

public extension UserTimeout {
    struct Attributes: Codable, Sendable {
        public let reasonKey: TimeoutReason
        public let reasonLabel: String
        public let note: String?
        public let isPermanent: Bool
        public let expiresAt: Date?
        public let issuedAt: Date
        public let communityGuidelinesURL: String
    }

    struct Relationships: Codable, Sendable {
        public let appeal: ResourceCollection<UserTimeoutAppeal>?
    }
}

public struct UserTimeoutAppeal: Codable, Sendable, Identifiable {
    public let id: String
    public let type: String
    public let attributes: UserTimeoutAppeal.Attributes
}

public extension UserTimeoutAppeal {
    struct Attributes: Codable, Sendable {
        public let message: String
        public let createdAt: Date
        public let updatedAt: Date
    }
}
```
