---
description: Handle HTTP, transport, decoding, validation, and user timeout errors cleanly with APIError and KKError in KurozoraKit.
---

# Error Handling

KurozoraKit uses Swift's native error handling. Every `.response()` call is `async throws` and throws `APIError` for server-side failures, transport issues, and decoding errors.

---

## Error Types

### `APIError`

`APIError` is the primary error type thrown by all KurozoraKit requests. It wraps server-side failures, transport errors, decoding failures, and client-side validation messages.

```swift
public final class APIError: Error, @unchecked Sendable {
    public let response: HTTPURLResponse?
    public let errors: [KKError]
    public let underlying: Error?
    public let request: URLRequest?
}
```

| Property | Type | Description |
|----------|------|-------------|
| `response` | `HTTPURLResponse?` | The HTTP response, if the server responded |
| `errors` | `[KKError]` | Server-side error payload, decoded from the response body |
| `underlying` | `Error?` | The underlying error (transport or decoding) |
| `request` | `URLRequest?` | The originating `URLRequest` |
| `statusCode` | `Int?` | Computed from `response?.statusCode` |
| `message` | `String` | Best user-presentable message (override → first `KKError.detail` → `underlying.localizedDescription` → `"An unknown error occurred."`) |
| `isUserTimedOut` | `Bool` | Whether the user is currently suspended (checks for `KKError.id == 40023`) |

### `KKError`

Each element in `APIError.errors` is a `KKError`:

```swift
public struct KKError: Codable, Sendable {
    public let id: Int
    public let status: Int
    public let detail: String
    public let title: String
}
```

| Property | Type | Description |
|----------|------|-------------|
| `id` | `Int` | Unique Kurozora API error identifier |
| `status` | `Int` | HTTP status code |
| `title` | `String` | Short human-readable summary |
| `detail` | `String` | Detailed explanation of the error |

### `KKErrorResponse`

The wire format decoded internally from non-2xx responses. Note that `errors` is `internal` — read `apiError.errors` on the thrown `APIError` rather than decoding `KKErrorResponse` directly:

```swift
public struct KKErrorResponse: Codable, Sendable {
    internal let errors: [KKError]
}
```

---

## Basic `do`/`catch` Pattern

```swift
do {
    let explore = try await kurozoraKit.explore().response()
    // Use the response
} catch {
    print("Request failed: \(error)")
}
```

### Catching `APIError` specifically

```swift
do {
    let result = try await kurozoraKit
        .signIn(email: email, password: password)
        .response()
} catch let error as APIError {
    print("Status code: \(error.statusCode ?? -1)")
    print("Message: \(error.message)")

    for apiError in error.errors {
        print("  [\(apiError.id)] \(apiError.title): \(apiError.detail)")
    }
} catch {
    print("Non-API error: \(error)")
}
```

---

## Handling Specific HTTP Status Codes

```swift
do {
    let response = try await kurozoraKit
        .search(.kurozora, types: [.shows], query: query)
        .response()
} catch let error as APIError {
    guard let statusCode = error.statusCode else {
        // No HTTP response (transport error or client-side guard)
        showOfflineBanner()
        return
    }

    switch statusCode {
    case 400:
        showError("Invalid request. Please check your input.")
    case 401:
        // Token expired or invalid — redirect to sign-in
        handleSessionExpired()
    case 403:
        if error.isUserTimedOut {
            showError("Your account has been suspended.")
        } else {
            showError("You don't have permission.")
        }
    case 404:
        showError("The requested resource was not found.")
    case 409:
        showError("A conflict occurred. The resource may already exist.")
    case 422:
        for apiError in error.errors {
            showFieldError(apiError.detail)
        }
    case 429:
        showError("Too many requests. Please slow down.")
    case 500:
        showError(error.message)
    case 503:
        showError("Service unavailable. Please try again later.")
    default:
        showError("An unexpected error occurred (code \(statusCode)).")
    }
} catch {
    showError("An unexpected error occurred.")
}
```

---

## Network Errors vs. API Errors vs. Decoding Errors

`APIError` has **four** `internal` initializers representing the distinct failure sources inside `KurozoraKit`:

```swift
// 1. Server returned non-2xx
internal init(responseData data: Data, response: HTTPURLResponse,
              request: URLRequest?, decoder: JSONDecoder)

// 2. Transport failure (no connection, timeout, etc.)
internal init(transport error: Error, request: URLRequest?)

// 3. Response decoding failure
internal init(decoding error: Error, response: HTTPURLResponse?,
              request: URLRequest?)

// 4. Hand-crafted client-side error message (e.g., invalid 2FA submission)
internal init(message: String, response: HTTPURLResponse?,
              request: URLRequest?)
```

Because these initializers are `internal`, consumer code inspects `APIError`'s public properties to distinguish failure causes:

```swift
do {
    let response = try await kurozoraKit.shows().response()
} catch let error as APIError {
    if error.response == nil && error.underlying != nil {
        // Network/transport error (no server response)
        print("Network error: \(error.underlying!.localizedDescription)")
    } else if error.response != nil && error.errors.isEmpty && error.underlying != nil {
        // Response received but couldn't be decoded
        print("Decoding error: \(error.underlying!.localizedDescription)")
    } else {
        // Server error response or client-side validation error
        print("API error [\(error.statusCode ?? -1)]: \(error.message)")
    }
}
```

---

## User-Friendly Error Messages

The `message` property on `APIError` provides the best user-presentable string:

```swift
// Priority order:
// 1. overrideMessage (e.g. friendly 500 copy or client-side message)
// 2. First KKError's detail
// 3. Underlying error's localizedDescription
// 4. "An unknown error occurred."

let userMessage = apiError.message
```

::: info Default 500 Error Message
For HTTP `500` responses, the SDK automatically provides a friendly override message:
*"There was an error while connecting to the server. If this error persists, check out our Twitter account @KurozoraApp for more information!"*
:::

You can present `apiError.message` directly to users in most cases.

---

## Retry Logic Example

Because `APIError`'s initializers are `internal`, rethrow `lastError` directly (or throw a custom app-defined error) when all retry attempts are exhausted:

```swift
enum RetryError: Error {
    case exhausted
}

func fetchWithRetry<T>(
    maxRetries: Int = 3,
    operation: () async throws -> T
) async throws -> T {
    precondition(maxRetries >= 1, "maxRetries must be at least 1.")
    var lastError: Error?

    for attempt in 1...maxRetries {
        do {
            return try await operation()
        } catch let error as APIError {
            lastError = error

            // Don't retry client errors (except 429 rate limits)
            if let statusCode = error.statusCode {
                switch statusCode {
                case 400...499 where statusCode != 429:
                    throw error
                case 429:
                    if attempt < maxRetries {
                        try await Task.sleep(nanoseconds: 2_000_000_000 * UInt64(attempt))
                        continue
                    }
                    throw error
                default:
                    break
                }
            }

            // Transport error — retry with linear backoff
            if error.response == nil {
                if attempt < maxRetries {
                    let delay = UInt64(attempt) * 1_000_000_000
                    try await Task.sleep(nanoseconds: delay)
                    continue
                }
                throw error
            }

            // Server error (5xx) — retry with exponential backoff
            if attempt < maxRetries {
                let delay = UInt64(pow(2.0, Double(attempt))) * 1_000_000_000
                try await Task.sleep(nanoseconds: delay)
            }
        } catch {
            // Non-API errors are not retried
            throw error
        }
    }

    throw lastError ?? RetryError.exhausted
}

// Usage
let shows = try await fetchWithRetry {
    try await kurozoraKit.shows().response()
}
```

---

## Timeout Detection

Check `isUserTimedOut` to determine if the authenticated user's account is currently under a moderation timeout (`KKError.id == 40023`):

```swift
do {
    let response = try await kurozoraKit
        .profileDetails()
        .response()
} catch let error as APIError {
    if error.isUserTimedOut {
        // User's account is timed out (error id 40023)
        navigateToTimeoutAppealScreen()
    }
}
```

See [Users & Moderation](/sdk-swift/users-moderation#moderation-timeouts-appeals) for submitting or updating a timeout appeal (`appealTimeout(message:)`, `updateAppealTimeout(message:)`) and staff moderation APIs.

---

## Best Practices

1. **Always use `do`/`catch`** — Every `.response()` call throws. Handle failures explicitly.
2. **Catch `APIError` first** — Pattern match `catch let error as APIError` before a generic `catch`.
3. **Use `statusCode` for routing** — Switch on the HTTP status code to decide between sign-in redirects, validation display, and retries.
4. **Present `message` to users** — `APIError.message` selects the clearest user-facing copy automatically.
5. **Check `isUserTimedOut` on `403` responses** — Route suspended users to your appeal UI instead of showing a generic permissions error.
6. **Retry `5xx`, `429`, and transport failures only** — Never retry `4xx` client errors other than `429`.
7. **Inspect `errors` on `422` responses** — Iterate `error.errors` to surface field-level validation details.
8. **Log full error context** — Include `statusCode`, `errors`, `underlying`, and `request?.url` in diagnostic logs.
