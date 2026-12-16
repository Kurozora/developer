---
description: Official Swift SDK for the Kurozora API with native async/await networking, typed request builders, and WebSocket realtime events.
---

# KurozoraKit (Swift)

[KurozoraKit](/sdk-swift/documentation) lets users manage their anime, manga, games, and music library and access many other services from your app. When users provide permission to access their Kurozora account, they can use your app to share anime, add it to their library, and discover any of the thousands of titles in the Kurozora catalog. If your app detects that the user is not yet a Kurozora member, you can offer them to create an account within your app.

## Highlights

KurozoraKit is designed to be:

* **🛠 Intuitive:** KurozoraKit is built with Swift, one of the **fast**, **modern**, **safe**, and **interactive** programming languages.
* **🧵 Asynchronous:** Built on Swift Concurrency (`async`/`await` and `Sendable` request types), KurozoraKit is readable and safe under Swift 6 strict concurrency.
* **✨ Magical:** Carefully designed to work efficiently and reliably across iOS, macOS, and watchOS.
* **📚 Documented:** Full DocC symbol coverage hosted directly in the developer portal.
* **⚙️ Reliable:** Built specifically for the [Kurozora API](https://github.com/kurozora/kurozora-web) using native `URLSession` networking.

## Quick Start

```swift
import KurozoraKit

// Initialize
let kurozoraKit = KurozoraKit(apiKey: "your-api-key")

// Fetch explore page
let explore = try await kurozoraKit.explore().response()

// Search the catalog
let results = try await kurozoraKit
    .search(.kurozora, types: [.shows, .games], query: "Cowboy Bebop")
    .response()
```

## Requirements

| Requirement | Minimum Version |
|-------------|-----------------|
| KurozoraKit | 2.2.0 |
| iOS | 15.0+ |
| macOS | 12.0+ (Monterey) |
| watchOS | 10.0+ |
| Swift Tools | 6.1+ (Swift 5 & Swift 6 language modes) |
| Xcode | 16.3+ |

## Dependencies

KurozoraKit relies on a single external dependency:

| Package | Minimum Version | Purpose |
|---------|-----------------|---------|
| [KeychainAccess](https://github.com/kishikawakatsumi/KeychainAccess) | 4.2.2+ | Secure credential storage |

Networking is handled natively via `URLSession` — no third-party networking library is required.

## Repository

- **GitHub:** [Kurozora/KurozoraKit](https://github.com/Kurozora/KurozoraKit)
- **License:** MIT

## API Reference

::: tip Full Reference
For complete class, struct, method, and protocol documentation, browse the [Full API Reference (DocC)](/sdk-swift/documentation).
:::

## Next Steps

- [Quick Start](/sdk-swift/quickstart) — Make your first API requests in minutes
- [Installation](/sdk-swift/installation) — Add KurozoraKit via Swift Package Manager
- [Configuration](/sdk-swift/configuration) — Customize endpoints, logging, Keychain, and realtime keys
- [Authentication](/sdk-swift/authentication) — Sign up, sign in, Sign in with Apple, 2FA, and sessions
- [Making Requests](/sdk-swift/requests) — Lists, details, relationships, pagination, and browse endpoints
- [Real-time Events](/sdk-swift/realtime) — WebSocket-powered live notifications and activity status
- [Users & Moderation](/sdk-swift/users-moderation) — Profiles, achievements, follow/block lists, notifications, and timeouts
- [Migration Guide (v2)](/sdk-swift/migration-v2) — Upgrading from v1.x, v2.0, and v2.1 to v2.2.0
