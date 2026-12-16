---
description: Production best practices for KurozoraKit covering client lifecycle, Keychain storage, error handling, pagination, concurrency, caching, and testing.
---

# Best Practices

Follow these patterns to build fast, reliable, Swift 6-compatible apps with KurozoraKit.

---

## Single `KurozoraKit` Instance

Create one `KurozoraKit` instance and keep it alive for the lifetime of your app. The instance owns the `URLSession` network client, `X-API-Key` header, authentication token, and WebSocket connection.

```swift
let kurozoraKit = KurozoraKit(
    apiEndpoint: .v1,
    apiKey: Secrets.apiKey,
    services: KKServices(webSocketAppKey: Secrets.webSocketAppKey)
)
```

Do not allocate a new `KurozoraKit` instance per request — doing so loses authentication state, creates redundant `URLSession` instances, and tears down the WebSocket connection.

### Singleton or Dependency Injection

A shared singleton works well for simple apps:

```swift
extension KurozoraKit {
    static let shared = KurozoraKit(
        apiEndpoint: .v1,
        apiKey: Secrets.apiKey,
        services: KKServices(webSocketAppKey: Secrets.webSocketAppKey)
    )
}
```

For testable architectures, wrap `KurozoraKit` behind an app-owned service protocol and inject it via initializers or SwiftUI `@Environment`.

---

## Keychain Configuration

Use **KeychainAccess** to persist authentication tokens securely across launches. Pass your `Keychain` instance to `KKServices(keychain:)` and read/write the bearer token using your own `Keychain` reference:

```swift
import KeychainAccess
import KurozoraKit

let keychain = Keychain(service: "com.myapp.kurozora")
    .synchronizable(true)
    .accessibility(.afterFirstUnlock)

let kurozoraKit = KurozoraKit(
    apiEndpoint: .v1,
    apiKey: Secrets.apiKey,
    services: KKServices(keychain: keychain, webSocketAppKey: Secrets.webSocketAppKey)
)

// Sign in (handles both direct sign-in and 2FA challenge)
let result: SignInResult = try await kurozoraKit
    .signIn(email: email, password: password)
    .response()

switch result {
case .signedIn(let response):
    try keychain.set(response.authenticationToken, key: "authentication_token")
case .requiresTwoFactor(let challengeToken):
    // Present 2FA UI and later call submitTwoFactorChallenge(token: challengeToken)
    break
}

// On app launch
if let storedToken = try? keychain.get("authentication_token") {
    kurozoraKit.authenticationKey = storedToken
    _ = try? await kurozoraKit.profileDetails().response()
}
```

Never store bearer tokens in `UserDefaults` or plain-text files.

---

## Auth State Snapshot at Request Creation

Each request factory method on `KurozoraKit` snapshots the current headers and `authenticationKey` at the moment the request struct is created. If `authenticationKey` changes after creating a request value but before calling `.response()`, that request executes with the credentials captured when it was built.

```swift
// Good — created and executed immediately
let result = try await kurozoraKit
    .library(.shows, status: .inProgress)
    .response()
```

Create request structs right before awaiting `.response()` rather than storing them long-term across auth transitions.

---

## Error Handling Strategy

All `.response()` calls throw `APIError` on HTTP, transport, or decoding failure. Inspect `statusCode`, `isUserTimedOut`, `errors`, and `message`:

```swift
do {
    let library = try await kurozoraKit
        .library(.shows, status: .inProgress)
        .response()
    print("Loaded \(library.data.shows?.count ?? 0) shows")
} catch let error as APIError {
    if error.isUserTimedOut {
        // Account is suspended (error id 40023)
        presentTimeoutAppealScreen()
        return
    }

    switch error.statusCode {
    case 401:
        // Token expired or invalid — redirect to sign-in
        handleSessionExpired()
    case 404:
        // Resource does not exist
        showNotFound()
    case 422:
        // Validation errors — display per-field details
        for detail in error.errors {
            print("[\(detail.id)] \(detail.title): \(detail.detail)")
        }
    case 429:
        // Rate limited — back off before retrying
        showRateLimitBanner()
    case nil:
        // Transport failure (offline, timeout, etc.)
        showOfflineBanner(message: error.message)
    default:
        showError(error.message)
    }
} catch {
    showError(error.localizedDescription)
}
```

See [Error Handling](/sdk-swift/error-handling) for retry helpers and full `APIError` documentation.

---

## Pagination Best Practices

All paginated requests (`ListRequest`, `RelationshipRequest`, `LibraryRequest`, `FeedHomeRequest`, etc.) expose cursor-based pagination via `nextCursor`:

```swift
func fetchAllShows() async throws -> [ShowIdentity] {
    var cursor: PageCursor? = nil
    var results: [ShowIdentity] = []

    repeat {
        let page = try await kurozoraKit
            .shows()
            .cursor(cursor)
            .limit(25)
            .response()
        results.append(contentsOf: page.data)
        cursor = page.nextCursor
    } while cursor != nil

    return results
}
```

- Use a reasonable `limit` (25 is the default; avoid oversized pages on mobile networks).
- Prefer infinite scrolling or a "Load More" button over fetching every page up front.
- Always pass `page.nextCursor` (not raw URL strings) into `.cursor(_:)`.

---

## Relationship Inclusion vs. Separate Requests

Use the `including` parameter on `detail(_:including:)` when you want related data in a single round trip:

```swift
// Single request — includes cast and characters
let show = try await kurozoraKit
    .detail(showIdentity, including: [.cast, .characters])
    .response()
```

Use separate `RelationshipRequest` calls when:

- You need paginated access to large collections (for example, 100+ cast members or reviews).
- The relationship is shown in a secondary tab and should load on demand.
- You want independent loading and error states per section.

```swift
// On-demand paginated access
let cast = try await kurozoraKit
    .cast(for: showIdentity)
    .limit(50)
    .response()
```

---

## Caching Strategies

KurozoraKit does not include a built-in model cache. Choose caching layers based on your app's needs:

### In-Memory Cache (`NSCache`)

```swift
final class KurozoraCache {
    static let shared = KurozoraCache()

    private let showCache = NSCache<NSString, Show>()

    func cachedShow(id: String) -> Show? {
        showCache.object(forKey: id as NSString)
    }

    func setShow(_ show: Show, id: String) {
        showCache.setObject(show, forKey: id as NSString)
    }
}
```

### Disk & Image Caching

- Be cautious with HTTP disk caching for personalized endpoints — library statuses, watch states, and feed counts change frequently.
- Use a dedicated image pipeline (such as Kingfisher, Nuke, or SDWebImage) for `Media` poster and banner URLs. KurozoraKit decodes `Media` metadata (`url`, `width`, `height`, `backgroundColor`, `focalX`, `focalY`) without bundling an image loader.

---

## Concurrency & Actor Isolation

All request structs and model responses are `Sendable` and built for Swift 6 concurrency. `KurozoraKit` itself is a reference type — confine mutations to a single actor or `@MainActor`:

```swift
actor APIClient {
    private let kurozoraKit = KurozoraKit(apiEndpoint: .v1, apiKey: Secrets.apiKey)

    func fetchWatchingShows() async throws -> [Show] {
        let response = try await kurozoraKit
            .library(.shows, status: .inProgress)
            .response()
        return response.data.shows ?? []
    }
}
```

---

## UI State Management with `async`/`await`

Drive SwiftUI views from a `@MainActor` view model:

```swift
@MainActor
final class LibraryViewModel: ObservableObject {
    @Published var shows: [Show] = []
    @Published var isLoading = false
    @Published var errorMessage: String?

    func load() async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }

        do {
            let response = try await KurozoraKit.shared
                .library(.shows, status: .inProgress)
                .response()
            shows = response.data.shows ?? []
        } catch let error as APIError {
            errorMessage = error.message
        } catch {
            errorMessage = error.localizedDescription
        }
    }
}
```

---

## Environment-Specific Configuration

Use build configurations or `.xcconfig` files to switch keys and endpoints between debug and release builds:

```swift
enum Secrets {
    static let apiKey: String = {
        #if DEBUG
        return "debug-api-key"
        #else
        return "production-api-key"
        #endif
    }()

    static let webSocketAppKey: String = {
        #if DEBUG
        return "debug-realtime-key"
        #else
        return "production-realtime-key"
        #endif
    }()
}
```

Never commit production secrets to version control.

---

## Performance Considerations

- **Batch detail lookups** — Fetch multiple identities in one request with `kurozoraKit.details(_:)` instead of calling `detail(_:)` in a loop.
- **Limit includes** — Only include the relationships you render immediately; each include increases payload size and decoding time.
- **Tune page sizes** — Keep list limits between 25 and 50 items for responsive scrolling.
- **Respect `Media` metadata** — Use `Media.backgroundColor`, `width`/`height`, and `focalX`/`focalY` for aspect-ratio placeholders and smart cropping.
- **WebSocket lifecycle** — `KKServices` connects the WebSocket only while foregrounded with a non-empty `webSocketAppKey`, disconnecting automatically on backgrounding or network loss.

---

## Security

- **Never hardcode user bearer tokens** in source code.
- **Use Keychain** for token persistence with `KeychainAccess` and `KKServices`.
- **Automatic `User-Agent`** — `KurozoraKit` derives the `User-Agent` from your main `.app` bundle (even when running inside extensions or watchOS apps) so the API can validate your registered client.
- **Rotate compromised keys** — API keys are per-application and can be rotated from the developer dashboard; compromised user tokens can be revoked via `deleteAccessToken(_:)` or account settings.

---

## Testing Strategies

### Protocol-Based Service Abstraction

Because `KurozoraKit`'s internal network client is not public, wrap your API calls in an app-level protocol so unit tests can substitute deterministic mocks without hitting the network:

```swift
protocol LibraryService: Sendable {
    func fetchWatchingShows() async throws -> [Show]
}

struct LiveLibraryService: LibraryService {
    let client: KurozoraKit

    func fetchWatchingShows() async throws -> [Show] {
        let response = try await client
            .library(.shows, status: .inProgress)
            .response()
        return response.data.shows ?? []
    }
}

struct MockLibraryService: LibraryService {
    var stubbedShows: [Show]

    func fetchWatchingShows() async throws -> [Show] {
        stubbedShows
    }
}
```

### Integration Tests

For integration tests, point a dedicated test API key at the staging endpoint (`.custom("https://staging-api.kurozora.app/v1/")`). Never run automated test suites against production credentials.

---

## Code Organization

Separate SDK calls from UI state:

```text
App/
├─ Services/
│   └─ KurozoraService.swift    // Wraps KurozoraKit requests
├─ Models/
│   └─ ShowSummary.swift        // Your app's domain models
├─ ViewModels/
│   └─ LibraryViewModel.swift   // Maps API responses to UI state
└─ Views/
    └─ LibraryListView.swift    // SwiftUI / UIKit views
```

```swift
actor KurozoraService {
    let client: KurozoraKit

    init(client: KurozoraKit) {
        self.client = client
    }

    func fetchLibrary(kind: LibraryKind, status: LibraryStatus) async throws -> Library {
        let response = try await client
            .library(kind, status: status)
            .response()
        return response.data
    }
}
```

Centralizing SDK calls behind a service layer makes it easy to add caching, telemetry, and consistent error mapping.
