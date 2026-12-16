---
description: Receive live user notifications and online activity status updates over KurozoraKit's Pusher-compatible WebSocket AsyncStream APIs.
---

# Real-time Events

KurozoraKit provides a WebSocket-based realtime channel built on a **Pusher-compatible protocol**. It delivers user notification events and live user activity status updates as Swift `AsyncStream` sequences.

---

## Setup

Configure the WebSocket client through `KKServices` by passing a public realtime app key. Pass `nil` or an empty string to disable the realtime channel.

```swift
import KeychainAccess
import KurozoraKit

let services = KKServices(
    keychain: Keychain(service: "com.example.app"),
    webSocketAppKey: "your-public-app-key"  // Enables both notification and status streams
)

let kurozoraKit = KurozoraKit(
    apiEndpoint: .v1,
    apiKey: "api-key",
    authenticationKey: "auth-token",
    services: services
)
```

The WebSocket connects automatically when:

1. A non-empty `webSocketAppKey` is provided on `KKServices`.
2. The app is in the **foreground** (on iOS, entering the background disconnects and returning to the foreground reconnects).
3. Network reachability is **satisfied**.

### URL Structure

The client connects to:

```text
wss://api.kurozora.app/v1/app/{webSocketAppKey}?protocol=7&client=kurozora-kit&version=1.0&flash=false
```

When the user is signed in, the client authorizes via `kurozoraKit.broadcastingAuth(socketID:)` and subscribes to the authenticated user's private channel. Signed-out clients subscribe to an ephemeral visitor channel (`app-visitors.<uuid>`).

---

## User Notification Events

`kurozoraKit.userNotificationEvents()` returns an `AsyncStream<UserNotification.Event>`. Each call registers an independent consumer. If no `webSocketAppKey` was configured, the stream finishes immediately.

```swift
let stream = kurozoraKit.userNotificationEvents()

for await event in stream {
    switch event {
    case .newSession(let payload):
        print("New login from \(payload.ip ?? "unknown IP")")
    case .newFollower(let payload):
        print("You have a new follower: \(payload.username ?? "")")
    case .newFeedMessageReply(let payload):
        print("New reply on message \(payload.feedMessageID?.rawValue ?? "")")
    case .newFeedMessageReShare(let payload):
        print("Your message was re-shared")
    case .newUserMention(let payload):
        print("You were mentioned by \(payload.username ?? "")")
    case .subscriptionStatus:
        print("Subscription status changed")
    case .userTimedOut:
        print("You have been timed out")
    case .userTimeoutExpired:
        print("Your timeout has expired")
    case .libraryImportFinished:
        print("Library import completed")
    case .libraryImportUnsupported:
        print("Library import failed — unsupported format")
    case .localLibraryImportFinished:
        print("Local library import completed")
    case .read(let ids, let read):
        print("Notifications \(ids) marked as read=\(read)")
    case .deleted(let ids):
        print("Notifications \(ids) were deleted")
    }
}
```

### `UserNotification.Event` Cases

| Case | Payload | Description |
|------|---------|-------------|
| `.newSession(payload)` | `UserNotification.Payload` | A new device signed in to your account |
| `.newFollower(payload)` | `UserNotification.Payload` | Someone followed you |
| `.newFeedMessageReply(payload)` | `UserNotification.Payload` | Someone replied to your feed message |
| `.newFeedMessageReShare(payload)` | `UserNotification.Payload` | Someone re-shared your message |
| `.newUserMention(payload)` | `UserNotification.Payload` | Someone mentioned you in a message |
| `.subscriptionStatus(payload)` | `UserNotification.Payload` | Your subscription status changed |
| `.userTimedOut(payload)` | `UserNotification.Payload` | A moderator issued a timeout |
| `.userTimeoutExpired(payload)` | `UserNotification.Payload` | Your timeout expired |
| `.libraryImportFinished(payload)` | `UserNotification.Payload` | A library import completed successfully |
| `.libraryImportUnsupported(payload)` | `UserNotification.Payload` | Import failed due to an unsupported file |
| `.localLibraryImportFinished(payload)` | `UserNotification.Payload` | Local library import completed |
| `.read(ids:read:)` | `[String]`, `Bool` | One or more notifications marked read/unread |
| `.deleted(ids:)` | `[String]` | One or more notifications deleted |

### `UserNotification.Payload`

| Field | Type | Description |
|-------|------|-------------|
| `ip` | `String?` | IP address (sessions) |
| `sessionID` | `String?` | Session identifier |
| `userID` | `KurozoraItemID?` | The affected user's ID |
| `username` | `String?` | The affected user's username |
| `profileImageURL` | `String?` | Avatar URL |
| `feedMessageID` | `KurozoraItemID?` | Feed message identifier |
| `message` | `String?` | Notification message text |
| `title` | `String?` | Notification title |
| `link` | `String?` | Deep link associated with the event |

---

## User Status Events

`kurozoraKit.userStatusEvents(for:)` observes a specific user's online/offline state in real time on the `user-status.<userID>` channel:

```swift
let userID = 42
let statusStream = kurozoraKit.userStatusEvents(for: userID)

for await event in statusStream {
    print("User \(event.id) is now \(event.status.stringValue)")
}
```

### `UserStatus.Event`

```swift
public struct Event: Sendable, Equatable {
    public let id: Int
    public let status: ActivityStatus
}
```

### `ActivityStatus` Enum

| Case | Raw Value | Description |
|------|-----------|-------------|
| `.online` | `0` | User is currently active on the platform |
| `.seenRecently` | `1` | User was active recently |
| `.offline` | `2` | User is offline |

Helper properties on `ActivityStatus`:

```swift
status.stringValue   // "Online", "Seen Recently", "Offline"
status.symbolValue   // "✓", "–", "x"

#if !os(watchOS)
// colorValue returns UIColor and requires UIKit (unavailable on watchOS)
let color = status.colorValue // .systemGreen, .systemYellow, .systemRed
#endif
```

::: info Platform Availability of `colorValue`
`ActivityStatus.colorValue` returns a `UIColor` and is compiled only when UIKit is available (`#if !os(watchOS)`). On watchOS, map `status` to a SwiftUI `Color` or use `stringValue` / `symbolValue`.
:::

---

## Automatic Reconnection & Network Reachability

The WebSocket client uses exponential backoff with jitter when an active connection drops unexpectedly while the app is foregrounded:

- Base delay: `min(2^attempt, 30)` seconds
- Jitter: ±20% of base delay
- Minimum delay: 1 second
- Maximum reconnect attempts tracked: 16
- Resets to attempt 0 on successful connection

The client also monitors `NWPathMonitor` reachability and iOS foreground/background transitions:

- When network reachability transitions to `.unsatisfied`, the client **disconnects immediately** without scheduling blind reconnect attempts.
- When reachability is restored, the client **invalidates and rebuilds its `URLSession`** and reconnects automatically, re-subscribing to desired channels.

---

## Lifecycle & Auth Transitions

| State | Behavior |
|-------|----------|
| App enters background (iOS) | WebSocket disconnects cleanly |
| App enters foreground (iOS) | WebSocket reconnects and reattaches desired subscriptions |
| Network becomes `.unsatisfied` | WebSocket disconnects immediately (no reconnect loop while offline) |
| Network restored | `URLSession` is invalidated and rebuilt; WebSocket reconnects |
| Sign in / sign out (`KUserIsSignedInDidChange`) | Socket disconnects, **all active `userNotificationEvents()` and `userStatusEvents(for:)` streams finish**, per-user subscriptions are cleared, and the socket reconnects under the new identity |
| Consumer cancels task | Stream termination unregisters the continuation and unsubscribes once no observers remain |

::: warning Re-subscribing After Sign-In or Sign-Out
Whenever `Notification.Name.KUserIsSignedInDidChange` fires, KurozoraKit finishes every active `userNotificationEvents()` and `userStatusEvents(for:)` stream so stale per-user state is never leaked across accounts. Observe `.KUserIsSignedInDidChange` in your app and start fresh `for await` tasks after authentication changes.
:::

---

## Complete Example

```swift
import KurozoraKit

@MainActor
final class RealtimeCoordinator {
    private let kurozoraKit: KurozoraKit
    private var notificationTask: Task<Void, Never>?
    private var statusTask: Task<Void, Never>?
    private var authObserver: NSObjectProtocol?

    init(kurozoraKit: KurozoraKit) {
        self.kurozoraKit = kurozoraKit

        // Re-subscribe whenever the signed-in user changes
        self.authObserver = NotificationCenter.default.addObserver(
            forName: .KUserIsSignedInDidChange,
            object: nil,
            queue: .main
        ) { [weak self] _ in
            Task { @MainActor in
                self?.restartStreams()
            }
        }

        self.restartStreams()
    }

    func restartStreams() {
        notificationTask?.cancel()
        statusTask?.cancel()

        notificationTask = Task {
            for await event in kurozoraKit.userNotificationEvents() {
                switch event {
                case .newFollower(let payload):
                    print("\(payload.username ?? "Someone") followed you!")
                case .newFeedMessageReply(let payload):
                    print("New reply on message \(payload.feedMessageID?.rawValue ?? "")")
                case .read(let ids, _):
                    print("Notifications \(ids) were marked read")
                default:
                    break
                }
            }
        }

        statusTask = Task {
            let friendID = 123
            for await status in kurozoraKit.userStatusEvents(for: friendID) {
                print("Friend \(status.id) is now \(status.status.stringValue)")
            }
        }
    }
}
```
