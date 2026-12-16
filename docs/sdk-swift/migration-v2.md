---
description: Upgrade guide for migrating KurozoraKit apps from v1.x to v2.0, v2.1, and v2.2.0.
---

# Migration Guide (v2)

This guide covers all breaking changes and major additions across the KurozoraKit v2 release line: **v1.x → v2.0**, **v2.0 → v2.1**, and **v2.1 → v2.2.0**.

---

## Migrating from v1.x to v2.0

KurozoraKit 2.0 is a ground-up modernization that replaces `TRON` and `Alamofire` with native `URLSession` networking and introduces typed, `Sendable` request builders with Swift `async`/`await`.

### Package & Toolchain Requirements

- **Swift Package Manager only:** CocoaPods support was **removed in v2.0.0**.
- **Dependencies:** `TRON` and `Alamofire` are no longer dependencies of KurozoraKit. Only `KeychainAccess` (`4.2.2+`) remains. If your app imported `Alamofire` or `TRON` transitively, add them directly to your own manifest.
- **Minimum targets & toolchain:** Swift Tools **6.1+** (Swift 5 and Swift 6 language modes), Xcode **16.3+**, **iOS 15.0+**, **macOS 12.0+**, **watchOS 10.0+**.

```swift
// Package.swift
.package(url: "https://github.com/Kurozora/KurozoraKit.git", from: "2.2.0")
```

### Configuration (`KurozoraAPIOptions`)

The plugin array on `KurozoraAPI.custom(_:_:)` was replaced with `KurozoraAPIOptions`:

```swift
// Before (v1.x)
let api = KurozoraAPI.custom("https://staging-api.kurozora.app/v1/", [NetworkLoggerPlugin()])

// After (v2.x)
let api = KurozoraAPI.custom(
    "https://staging-api.kurozora.app/v1/",
    KurozoraAPIOptions(logLevel: .debug)
)
```

`KurozoraAPIOptions` configures `logLevel`, `timeout`, and `additionalHeaders`. Logs are emitted via `os.Logger` under subsystem `app.kurozora.KurozoraKit` and category `Networking`.

### Typed Request Objects Replacing `RequestSender`

Free-standing `get*` methods and `RequestSender` wrappers are replaced by factory methods returning typed request structs that execute via `async throws` `.response()`:

```swift
// Before (v1.x)
let detail = try await KService.getDetails(forShow: identity, including: ["cast", "seasons"]).value
let batch: ShowResponse = try await KService.getDetails(for: identitiesToFetch).value
let notifications = try await KService.getNotifications().value

// After (v2.x)
let detail = try await KService.detail(identity, including: [.cast, .seasons]).response()
let batch: ResourceCollection<Show> = try await KService.details(identitiesToFetch).response()
let notifications = try await KService.notifications().response()
```

### Pagination (`PageCursor` & `ResourceCollection<T>`)

Raw `next: String?` pagination parameters are replaced with opaque `PageCursor` tokens, and per-model paginated response types collapse into generic `ResourceCollection<T>`:

```swift
// Before (v1.x)
let page1 = try await KService.showsIndex(next: nil, limit: 25, filter: filter).value
let page2 = try await KService.showsIndex(next: page1.next, limit: 25, filter: filter).value

// After (v2.x)
let page1 = try await KService.shows().limit(25).filter(filter).response()
let page2 = try await KService.shows().cursor(page1.nextCursor).limit(25).response()
```

| Before (v1.x) | After (v2.x) |
|---------------|--------------|
| `ShowResponse` | `ResourceCollection<Show>` |
| `ShowIdentityResponse` | `ResourceCollection<ShowIdentity>` |
| `GameResponse` | `ResourceCollection<Game>` |
| `LiteratureResponse` | `ResourceCollection<Literature>` |

Non-standard responses remain dedicated structs: `SearchResponse`, `LibraryResponse`, `LibraryUpdateResponse`, `SignInResponse`, `OAuthResponse`, `SettingsResponse`, and `LegalResponse`.

### Error Handling (`APIError`)

`APIError` (formerly `KKAPIError`) no longer subclasses `TRON.APIError`:

```swift
public final class APIError: Error, @unchecked Sendable {
    public let response: HTTPURLResponse?
    public let errors: [KKError]
    public let underlying: Error?
    public let request: URLRequest?
    public var statusCode: Int? { response?.statusCode }
    public var message: String { ... }
    public var isUserTimedOut: Bool { ... }
}
```

Replace `errorDescription`, `recoverySuggestion`, and `failureReason` with `error.message` (user-facing copy) or `error.underlying?.localizedDescription`.

### String-Backed `KurozoraItemID` & Renamed Types

Identifiers use String-backed `KurozoraItemID` values (for example, `ShowIdentity(id: "1")` instead of integer literals). Several legacy `KK`-prefixed types were renamed:

| Before (v1.x) | After (v2.x) |
|---------------|--------------|
| `KKAPIError` | `APIError` |
| `KKSearchScope` | `SearchScope` |
| `KKSearchType` | `SearchType` |
| `KKSearchFilter` | `SearchFilter` |
| `KKLibrary.Kind` | `LibraryKind` |
| `KKLibrary.Status` | `LibraryStatus` |
| `KKLibrary.SortType` | `LibrarySortType` |
| `KKLibrary.SortType.Option` | `LibrarySortOption` |

### `Fetchable` & Typed Relationships

Identity types now conform to `Fetchable` (`detailEndpoint`, `indexEndpoint`, `Response`), and relationship includes use per-model `Relationship` enums (such as `Show.Relationship`, `Game.Relationship`, `Episode.Relationship`, and `Studio.Relationship`) instead of untyped strings.

---

## Migrating from v2.0 to v2.1

KurozoraKit 2.1 adds mandatory two-factor authentication (2FA) support during email/password sign-in, batch library endpoints, feed quotes/re-shares, and block list APIs.

### Breaking Change: `SignInRequest.response()` Returns `SignInResult`

Email/password sign-in now returns `SignInResult` instead of `SignInResponse` directly:

```swift
// Before (v2.0)
let response: SignInResponse = try await kurozoraKit
    .signIn(email: email, password: password)
    .response()

// After (v2.1+)
let result: SignInResult = try await kurozoraKit
    .signIn(email: email, password: password)
    .response()

switch result {
case .signedIn(let response):
    // Session recorded, User.current updated
    print("Token: \(response.authenticationToken)")

case .requiresTwoFactor(let challengeToken):
    // Present 2FA input UI, then submit OTP or recovery code:
    let response: SignInResponse = try await kurozoraKit
        .submitTwoFactorChallenge(token: challengeToken)
        .otp("123456") // or .recoveryCode("abcde12345-fghij67890")
        .response()
    print("Verified 2FA: \(response.authenticationToken)")
}
```

::: info Automatic 2FA Capability Flag
`SignInRequest` automatically sends `client_supports_2fa=1`. No extra client setup is required. Sign in with Apple (`signIn(withAppleIDToken:)`) is unchanged and continues returning `OAuthResponse` directly.
:::

### Batch Library Operations

Library mutation factories accept arrays of `KurozoraItemID` values (`itemIDs:`) and automatically chunk requests into batches of 25:

```swift
try await kurozoraKit.addToLibrary(.shows, status: .planning, itemIDs: ["123", "456"]).response()
try await kurozoraKit.updateInLibrary(.shows, itemIDs: ["123"]).rewatchCount(3).response()
try await kurozoraKit.removeFromLibrary(.shows, itemIDs: ["123"]).response()
try await kurozoraKit.toggleFavorite(inLibrary: .shows, itemIDs: ["123"]).response()
try await kurozoraKit.toggleReminder(inLibrary: .shows, itemIDs: ["123"]).response()
```

### Feed Quotes, Re-shares & Block Lists

- **Quotes & simple re-shares:** `quotes(forFeedMessage:)` and `reShares(forFeedMessage:)` return `ResourceCollection<FeedMessage>` and support `.sort(_:)` with `ReSharesSortType` (`.top` or `.recent`). See [Feed & Social](/sdk-swift/feed).
- **Block lists:** `toggleBlock(_:)`, `myBlockList()`, and `blockList(forUser:)` manage blocked accounts, with `User.Attributes.isBlockedBy` reflecting reverse blocks. See [Users & Moderation](/sdk-swift/users-moderation).

---

## Migrating from v2.1 to v2.2.0

KurozoraKit 2.2.0 is additive on top of v2.1 and introduces realtime WebSockets, the Parental Guide API, StoreKit 2 verification, user achievements, and moderation timeouts & appeals.

### WebSocket Realtime (`userNotificationEvents()` & `userStatusEvents(for:)`)

Pass `webSocketAppKey` to `KKServices` to activate live notification and user presence streams:

```swift
let services = KKServices(
    keychain: keychain,
    webSocketAppKey: "your-public-app-key"
)
let kurozoraKit = KurozoraKit(apiKey: "your-api-key", services: services)

for await event in kurozoraKit.userNotificationEvents() { /* ... */ }
for await status in kurozoraKit.userStatusEvents(for: userID) { /* ... */ }
```

See [Real-time Events](/sdk-swift/realtime) for lifecycle and re-subscription behavior on `.KUserIsSignedInDidChange`.

### Parental Guide

Fetch community content advisories and submit, update, delete, vote on, or report entries for shows, literatures, and games:

- `parentalGuide(for:)` → `ParentalGuideResponse` (`data.stats`, `data.entries`)
- `submitParentalGuideEntry(for:request:)` / `updateParentalGuideEntry(_:request:)` / `deleteParentalGuideEntry(_:)`
- `voteParentalGuideEntry(_:request:)` / `reportParentalGuideEntry(_:reason:details:)`

See [Ratings & Reviews](/sdk-swift/reviews#parental-guide-system).

### StoreKit 2 Verification

Verify StoreKit 2 signed JWS transactions and fetch stored transactions:

```swift
let receipt: ReceiptResponse = try await kurozoraKit
    .verifyTransactions(signedJWSTransactions)
    .response()

let transactions: StoreTransactionsResponse = try await kurozoraKit
    .storeTransactions()
    .response()
```

### Achievements

Fetch locked and unlocked achievements for any user via `achievements(forUser:)` and read total counts from `User.Attributes.achievementsCount`. See [Users & Moderation](/sdk-swift/users-moderation#achievements).

### Moderation Timeouts & Appeals

- Detect timed-out accounts via `APIError.isUserTimedOut` (`KKError.id == 40023`).
- File or edit user appeals with `appealTimeout(message:)` and `updateAppealTimeout(message:)`.
- Issue or revoke timeouts (staff) with `issueTimeout(_:duration:reason:note:)` and `revokeTimeout(_:)`.

See [Users & Moderation](/sdk-swift/users-moderation#moderation-timeouts-appeals).
