---
description: Configure KurozoraKit with API keys, custom endpoints, logging options, Keychain storage, and WebSocket realtime connectivity.
---

# Configuration

KurozoraKit is designed to be easy to configure and customize. Below are the available configuration options.

## Basic Configuration

Pass your API key directly to the `KurozoraKit` initializer:

```swift
import KurozoraKit

let kurozoraKit = KurozoraKit(apiKey: "your-api-key")
```

::: info Header Capture at Initialization
The `X-API-Key` HTTP header is captured from `apiKey` when `KurozoraKit.init(...)` runs. Always pass your API key in the initializer (for example, `KurozoraKit(apiKey: "your-api-key", ...)`) rather than setting it only after initialization.
:::

## API Endpoint

KurozoraKit uses the production API (`https://api.kurozora.app/v1/`) by default. Use `.custom(_:_:)` for staging or local development:

```swift
let kurozoraKit = KurozoraKit(
    apiEndpoint: .custom("https://staging-api.kurozora.app/v1/"),
    apiKey: "your-api-key"
)
```

### KurozoraAPIOptions

When using a custom endpoint, pass `KurozoraAPIOptions` for client-level configuration overrides:

```swift
let options = KurozoraAPIOptions(
    logLevel: .debug,
    timeout: 120,
    additionalHeaders: ["X-Correlation-ID": "my-app-instance"]
)

let kurozoraKit = KurozoraKit(
    apiEndpoint: .custom("https://staging-api.kurozora.app/v1/", options),
    apiKey: "your-api-key"
)
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `logLevel` | `LogLevel` | `.debug` | Network tracing level: `.off`, `.info`, or `.debug` |
| `timeout` | `TimeInterval` | `60` | Per-request timeout in seconds |
| `additionalHeaders` | `[String: String]` | `[:]` | Extra headers appended to every request |

### LogLevel Options

- `.off` — No network logging.
- `.info` — Log request URL, HTTP method, and response status code.
- `.debug` — Log full request and response details, including headers and body.

Network logs are emitted through `os.Logger` with subsystem `app.kurozora.KurozoraKit` and category `Networking`.

## Builder Pattern

After initializing with your `apiKey`, you can chain builder methods to update the endpoint, user bearer token, or services:

```swift
let kurozoraKit = KurozoraKit(apiKey: "your-api-key")
    .apiEndpoint(.custom("https://staging-api.kurozora.app/v1/"))
    .authenticationKey("user-bearer-token")
```

## Services (KKServices)

`KKServices` manages Keychain access and optional realtime WebSocket connectivity. Pass your `Keychain` and `webSocketAppKey` directly to `KKServices.init(keychain:webSocketAppKey:)`:

```swift
import KeychainAccess
import KurozoraKit

let keychain = Keychain(service: "AppName")
    .synchronizable(true)
    .accessibility(.afterFirstUnlock)

let services = KKServices(
    keychain: keychain,
    webSocketAppKey: "your-realtime-app-key"
)

let kurozoraKit = KurozoraKit(
    apiKey: "your-api-key",
    services: services
)
```

You can also attach a configured `KKServices` instance via the builder method:

```swift
let services = KKServices(keychain: keychain)

let kurozoraKit = KurozoraKit(
    apiKey: "your-api-key",
    authenticationKey: "user-bearer-token"
)
.services(services)
```

### webSocketAppKey

Pass a non-empty `webSocketAppKey` to enable the realtime WebSocket client. This single key powers both `userNotificationEvents()` and `userStatusEvents(for:)`. When `nil` or empty, the realtime channel is disabled and both event stream methods return immediately-finished `AsyncStream` instances.

```swift
// Realtime disabled
let services = KKServices()

// Realtime enabled (notifications + user activity status)
let services = KKServices(webSocketAppKey: "your-app-key")
```

## Complete Production Example

```swift
import Foundation
import KeychainAccess
import KurozoraKit

// Configure shared Keychain safely
let appIdentifierPrefix = Bundle.main.infoDictionary?["AppIdentifierPrefix"] as? String ?? ""
let keychain = Keychain(service: "MyApp", accessGroup: "\(appIdentifierPrefix)com.myapp.shared")
    .synchronizable(true)
    .accessibility(.afterFirstUnlock)

// Configure services
let services = KKServices(
    keychain: keychain,
    webSocketAppKey: "prod-realtime-key"
)

// Create KurozoraKit instance
let kurozoraKit = KurozoraKit(
    apiEndpoint: .v1,
    apiKey: "your-api-key",
    authenticationKey: "user-bearer-token",
    services: services
)
```

## Next Steps

- [Installation](/sdk-swift/installation) — Add KurozoraKit to your project
- [Authentication](/sdk-swift/authentication) — Sign users in and manage sessions
- [Making Requests](/sdk-swift/requests) — Explore, search, library, and more
- [Real-time Events](/sdk-swift/realtime) — WebSocket-powered notifications and activity status
