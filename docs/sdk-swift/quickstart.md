---
description: Step-by-step quick start guide to install, initialize, and run your first KurozoraKit requests in Swift and SwiftUI.
---

# KurozoraKit Quick Start

Get up and running with `KurozoraKit`, the official Swift SDK for the [Kurozora](https://kurozora.app) API. This guide walks you through installation, initialization, and your first API calls using modern Swift concurrency.

---

## Prerequisites

| Requirement | Minimum Version |
|-------------|-----------------|
| KurozoraKit | 2.2.0 |
| iOS | 15.0+ |
| macOS | 12.0+ |
| watchOS | 10.0+ |
| Xcode | 16.3+ |
| Swift Tools | 6.1+ (Swift 5 & Swift 6 language modes) |

`KurozoraKit` uses `async`/`await` and requires a deployment target that supports Swift structured concurrency.

---

## Step 1: Install via Swift Package Manager

Add KurozoraKit to your project through Xcode's built-in SPM integration:

1. In Xcode, select **File → Add Package Dependencies...**
2. Paste the repository URL:

```text
https://github.com/Kurozora/KurozoraKit.git
```

3. Choose your dependency rule (typically **Up to Next Major Version** from `2.2.0`)
4. Add the **KurozoraKit** package product to your target

Alternatively, add it to your `Package.swift`:

```swift
// swift-tools-version: 6.1
import PackageDescription

let package = Package(
    name: "MyApp",
    platforms: [
        .iOS(.v15),
        .macOS(.v12),
        .watchOS(.v10)
    ],
    dependencies: [
        .package(url: "https://github.com/Kurozora/KurozoraKit.git", from: "2.2.0")
    ],
    targets: [
        .target(
            name: "MyApp",
            dependencies: ["KurozoraKit"]
        )
    ]
)
```

::: info Full Installation Guide
For platform details and version requirements, see [Installation](/sdk-swift/installation).
:::

---

## Step 2: Import and Initialize

Import `KurozoraKit` at the top of any file where you interact with the API:

```swift
import KurozoraKit
```

Create a `KurozoraKit` instance. Pass your API key directly in the initializer so that the `X-API-Key` header is captured for all requests:

```swift
let kurozoraKit = KurozoraKit(apiKey: "your-api-key-here")
```

The initializer accepts several optional parameters:

```swift
public init(
    apiEndpoint: KurozoraAPI? = nil,
    apiKey: String = "",
    authenticationKey: String = "",
    services: KKServices = KKServices()
)
```

- **`apiEndpoint`** defaults to `.v1` (production API at `https://api.kurozora.app/v1/`). Use `.custom(url, options)` for staging or self-hosted instances.
- **`apiKey`** sets the `X-API-Key` header captured when the client is initialized.
- **`authenticationKey`** is populated after a successful sign-in (see [Authentication](/sdk-swift/authentication)).
- **`services`** provides Keychain access and WebSocket support via `KKServices`.

You can also adjust the endpoint, authentication key, or services on an existing instance using builder-style methods:

```swift
kurozoraKit
    .apiEndpoint(.v1)
    .authenticationKey("bearer-token")
```

---

## Step 3: Fetch the Explore Page

The explore endpoint returns the home screen content — a collection of `ExploreCategory` objects, each containing a curated set of shows, games, or literatures.

```swift
func loadExplore() async throws -> ResourceCollection<ExploreCategory> {
    try await kurozoraKit
        .explore()
        .response()
}
```

The `explore()` factory method returns an `ExploreRequest`. Calling `.response()` executes the network request and returns the decoded response.

You can filter the explore page by genre or theme using String-backed `KurozoraItemID` values:

```swift
func loadExploreByGenre(genreID: KurozoraItemID) async throws -> ResourceCollection<ExploreCategory> {
    try await kurozoraKit
        .explore()
        .genre(genreID)
        .response()
}
```

```swift
func loadExploreByTheme(themeID: KurozoraItemID) async throws -> ResourceCollection<ExploreCategory> {
    try await kurozoraKit
        .explore()
        .theme(themeID)
        .response()
}
```

::: tip Chaining Modifiers
`ExploreRequest` supports `.genre(_:)` and `.theme(_:)` modifiers (both accepting `KurozoraItemID?`) that can be chained together.
:::

### Iterating over explore categories

```swift
let explore = try await kurozoraKit.explore().response()

for category in explore.data {
    print("Category: \(category.attributes.title)")
    if let description = category.attributes.description {
        print("  \(description)")
    }
}
```

### Browsing a specific explore category

To load the paginated contents of a single explore category:

```swift
func loadCategory(_ identity: ExploreCategoryIdentity) async throws -> ResourceCollection<ExploreCategory> {
    try await kurozoraKit
        .exploreCategory(identity)
        .response()
}
```

---

## Step 4: Search for Anime

The search API lets you query both the global Kurozora catalog and the authenticated user's library.

```swift
func searchShows(query: String) async throws -> SearchResponse {
    try await kurozoraKit
        .search(.kurozora, types: [.shows], query: query)
        .response()
}
```

Breakdown of the parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `scope` | `SearchScope` | `.kurozora` (global catalog) or `.library` (user's library) |
| `types` | `[SearchType]` | Resource types to include: `.shows`, `.games`, `.literatures`, `.characters`, `.people`, `.songs`, `.studios`, `.episodes`, `.users` |
| `query` | `String` | The search text |

The response is a `SearchResponse` containing a `Search` object with optional typed collections:

```swift
let results = try await kurozoraKit
    .search(.kurozora, types: [.shows, .games], query: "Attack on Titan")
    .response()

// Access typed collections
if let shows = results.data.shows {
    for show in shows.data {
        print(show.id.rawValue)
    }
}

if let games = results.data.games {
    for game in games.data {
        print(game.id.rawValue)
    }
}
```

### Pagination and limiting

```swift
let firstPage = try await kurozoraKit
    .search(.kurozora, types: [.shows], query: "Demon Slayer")
    .limit(10)
    .response()

// Load next page
if let nextCursor = firstPage.data.shows?.nextCursor {
    let secondPage = try await kurozoraKit
        .search(.kurozora, types: [.shows], query: "Demon Slayer")
        .cursor(nextCursor)
        .response()
}
```

### Applying filters

```swift
let filter = SearchFilter.show(ShowFilter(status: 1)) // Currently airing
let results = try await kurozoraKit
    .search(.kurozora, types: [.shows], query: "One Piece")
    .filter(filter)
    .response()
```

---

## Step 5: Display Results in a SwiftUI View

Here is a complete SwiftUI view that loads the explore page and displays the categories:

```swift
import SwiftUI
import KurozoraKit

struct ExploreView: View {
    @State private var categories: [ExploreCategory] = []
    @State private var isLoading = false
    @State private var error: Error?

    private let kurozoraKit = KurozoraKit(apiKey: "your-api-key-here")

    var body: some View {
        NavigationStack {
            Group {
                if isLoading {
                    ProgressView("Loading…")
                } else if let error = error {
                    VStack(spacing: 12) {
                        Text("Something went wrong")
                            .font(.headline)
                        Text(error.localizedDescription)
                            .foregroundStyle(.secondary)
                        Button("Retry") {
                            Task { await loadData() }
                        }
                    }
                } else {
                    List(categories, id: \.id) { category in
                        VStack(alignment: .leading, spacing: 4) {
                            Text(category.attributes.title)
                                .font(.headline)
                            if let description = category.attributes.description {
                                Text(description)
                                    .font(.subheadline)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Explore")
        }
        .task {
            await loadData()
        }
    }

    private func loadData() async {
        isLoading = true
        error = nil
        defer { isLoading = false }

        do {
            let response = try await kurozoraKit.explore().response()
            categories = response.data
        } catch {
            self.error = error
        }
    }
}
```

Here is a search view example:

```swift
import SwiftUI
import KurozoraKit

struct SearchView: View {
    @State private var query = ""
    @State private var shows: [ShowIdentity] = []
    @State private var isLoading = false

    private let kurozoraKit = KurozoraKit(apiKey: "your-api-key-here")

    var body: some View {
        NavigationStack {
            List(shows, id: \.id) { show in
                Text("Show #\(show.id.rawValue)")
            }
            .searchable(text: $query)
            .onSubmit(of: .search) {
                Task { await performSearch() }
            }
            .overlay {
                if isLoading {
                    ProgressView()
                }
            }
            .navigationTitle("Search")
        }
    }

    private func performSearch() async {
        guard !query.isEmpty else { return }
        isLoading = true
        defer { isLoading = false }

        do {
            let response = try await kurozoraKit
                .search(.kurozora, types: [.shows], query: query)
                .response()
            shows = response.data.shows?.data ?? []
        } catch {
            print("Search failed: \(error)")
        }
    }
}
```

---

## Step 6: Error Handling Basics

All `KurozoraKit` request methods are `async throws`. Use standard `do`/`catch` to handle errors.

```swift
do {
    let explore = try await kurozoraKit.explore().response()
    // Use explore data
} catch let error as APIError {
    // Server or network error
    print("Status code: \(error.statusCode ?? -1)")
    print("Message: \(error.message)")

    if error.isUserTimedOut {
        // The user's account has been suspended
    }

    for apiError in error.errors {
        print("  [\(apiError.id)] \(apiError.title): \(apiError.detail)")
    }
} catch {
    // Other unexpected errors
    print("Unexpected error: \(error)")
}
```

The custom error types are discussed in detail in [Error Handling](/sdk-swift/error-handling).

---

## Complete Working Example

Here is a standalone Swift script that puts everything together:

```swift
import Foundation
import KurozoraKit

// 1. Initialize the client
let kurozoraKit = KurozoraKit(apiKey: "your-api-key-here")

// 2. Helper to run async code from a synchronous context
let semaphore = DispatchSemaphore(value: 0)

Task {
    defer { semaphore.signal() }

    do {
        // 3. Fetch the explore page
        print("Loading explore page…")
        let explore = try await kurozoraKit.explore().response()
        print("Found \(explore.data.count) explore categories")

        for category in explore.data {
            print("  - \(category.attributes.title)")
        }

        // 4. Search for shows
        print("\nSearching for 'Attack on Titan'…")
        let results = try await kurozoraKit
            .search(.kurozora, types: [.shows], query: "Attack on Titan")
            .limit(5)
            .response()

        if let shows = results.data.shows {
            print("Found \(shows.data.count) shows:")
            for show in shows.data {
                print("  - Show ID: \(show.id.rawValue)")
            }
        }

        // 5. Get details for a show (using a String-backed KurozoraItemID)
        let showID = ShowIdentity(id: "1")
        print("\nFetching details for show #1…")
        let showDetail = try await kurozoraKit
            .detail(showID, including: [.cast, .seasons])
            .response()
        print("Received \(showDetail.data.count) show(s)")

    } catch let error as APIError {
        print("API Error [\(error.statusCode ?? -1)]: \(error.message)")
    } catch {
        print("Unexpected error: \(error)")
    }
}

semaphore.wait()
```

---

## Next Steps

Now that you have the SDK installed and have made your first requests, here are some topics to explore:

| Guide | Description |
|-------|-------------|
| [Configuration](/sdk-swift/configuration) | Custom endpoints, logging, Keychain, and realtime keys |
| [Making Requests](/sdk-swift/requests) | Deep dive into list, detail, relationship, and browse requests |
| [Authentication](/sdk-swift/authentication) | Sign up, sign in, Sign in with Apple, two-factor auth, and sessions |
| [Search & Filtering](/sdk-swift/search) | Advanced search with filters, suggestions, and pagination |
| [Error Handling](/sdk-swift/error-handling) | Comprehensive error handling patterns and retry strategies |
| [Full API Reference (DocC)](/sdk-swift/documentation) | Browse complete symbol documentation directly in the portal |
