---
description: Error response schema, 5-digit error IDs, HTTP status codes, moderation timeouts (423), and typed SDK error handling for the Kurozora API v1.15.0.
---

# Error Handling

The Kurozora API returns structured JSON error responses with `meta` and an `errors` array so clients can handle failures programmatically.

## Error Response Format

Every error response follows this envelope, using a **5-digit integer `id`** and an **integer `status`**:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40022,
      "status": 422,
      "title": "Validation Error",
      "detail": "The given data was invalid."
    }
  ]
}
```

| Field | Type | Description |
|-------|------|-------------|
| `meta` | object | API metadata (`version`, `minimumAppVersion`, `isMaintenanceModeEnabled`) |
| `errors[].id` | integer | 5-digit Kurozora error code (e.g., `40001`, `40003`, `40022`, `40023`, `40029`, `50000`) |
| `errors[].status` | integer | HTTP status code as an integer (e.g., `401`, `403`, `422`, `423`, `429`) |
| `errors[].title` | string | Short human-readable error category |
| `errors[].detail` | string | Detailed human-readable error message |

## HTTP Status Codes & Error IDs

| HTTP Status | Error ID | Meaning | Typical Cause |
|-------------|----------|---------|---------------|
| `400` | `40000` / `40022` | Bad Request | Malformed request syntax, invalid parameters, or multiple simultaneous validation errors |
| `401` | `40001` | Unauthorized | Missing or invalid `X-API-Key` + `X-Client-ID` pair, or invalid credentials during sign-in |
| `403` | `40003` | Forbidden | Missing, revoked, or invalid Bearer token on an authenticated route, or missing token ability / role |
| `404` | `40004` | Not Found | Requested resource or route does not exist |
| `409` | `40009` | Conflict | Resource state conflict (e.g., duplicate action or conflicting record) |
| `422` | `40022` | Unprocessable Entity | Single validation error in request payload |
| `423` | `40023` | Locked | User account is currently in a moderation timeout (`user.not-timed-out` middleware) |
| `429` | `40029` | Too Many Requests | Rate limit exceeded for the target endpoint bucket |
| `500` | `50000` | Internal Server Error | Unhandled server-side error |
| `501` | `50001` | Not Implemented | Requested feature or endpoint is not implemented |
| `503` | `50003` | Service Unavailable | API is temporarily in maintenance mode (`meta.isMaintenanceModeEnabled: true`) |

::: info `401` (`40001`) vs `403` (`40003`)
- **`401` (`40001`)** indicates missing or invalid **client identification** (`X-API-Key` + `X-Client-ID`) or **failed login credentials** on `/v1/users/signin` and `/v1/users/two-factor-challenge`.
- **`403` (`40003`)** indicates a missing, invalid, or revoked **Bearer token** on an `auth.kurozora`-protected route, or insufficient permissions/abilities (such as missing the `scrobble` ability or moderator role).
:::

## Common Error Examples

### `401` Unauthorized (`40001`)

Returned when `X-API-Key` / `X-Client-ID` is invalid or sign-in credentials fail:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40001,
      "status": 401,
      "title": "Unauthorized",
      "detail": "The provided API key or credentials are invalid."
    }
  ]
}
```

### `403` Forbidden (`40003`)

Returned when a Bearer token is missing/revoked on an authenticated endpoint, or lacks required abilities:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40003,
      "status": 403,
      "title": "Forbidden",
      "detail": "You do not have permission to access this resource."
    }
  ]
}
```

### `422` / `400` Validation Errors (`40022`)

A single validation failure returns HTTP `422`:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40022,
      "status": 422,
      "title": "Validation Error",
      "detail": "The email field is required."
    }
  ]
}
```

::: tip Multiple Validation Errors Use HTTP `400`
When a request triggers **more than one** validation error simultaneously, the API aggregates all field failures as separate entries in `errors[]` and returns HTTP status **`400`** for the outer envelope rather than `422`. Handle both `400` and `422` when displaying form validation feedback.
:::

### `423` Locked — Moderation Timeout (`40023`)

Returned when an authenticated user with an active moderation timeout attempts a restricted social or contribution action (posting feed messages, ratings, parental guide entries, following, blocking, etc.):

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40023,
      "status": 423,
      "title": "Account Timed Out",
      "detail": "Your account is currently timed out and cannot perform this action."
    }
  ]
}
```

Timed-out users can still submit or update an appeal via `POST /v1/me/timeout/appeal` and `POST /v1/me/timeout/appeal/update`.

### `429` Too Many Requests (`40029`)

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40029,
      "status": 429,
      "title": "Too Many Requests",
      "detail": "Rate limit exceeded. Please retry after 60 seconds."
    }
  ]
}
```

### `404` Not Found (`40004`)

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40004,
      "status": 404,
      "title": "Not Found",
      "detail": "The requested resource could not be found."
    }
  ]
}
```

## Troubleshooting Checklist

1. **Check client headers** — Ensure both `X-API-Key` and `X-Client-ID` (or structured `User-Agent`) are sent on every `/v1/*` request.
2. **Check Bearer auth** — Ensure a valid, non-revoked Sanctum token is sent in `Authorization: Bearer {token}` for authenticated endpoints.
3. **Check `Content-Type` and body** — Set `Content-Type: application/json` and verify all required fields (including device fields on sign-in).
4. **Check rate limits** — Inspect `X-RateLimit-Remaining` and `Retry-After` headers.
5. **Check maintenance & timeout state** — Inspect `meta.isMaintenanceModeEnabled` on `503` and `status == 423` for active account timeouts.

## SDK Error Handling

Both SDKs provide strongly typed error models for programmatic handling.

### Swift

The Swift SDK (`v2.2.0`) throws `APIError`:

```swift
struct APIError: Error {
    let response: HTTPURLResponse?
    let errors: [KKError]
    let underlying: Error?
    let request: URLRequest?
    let statusCode: Int?
    let message: String?
    let isUserTimedOut: Bool
}

struct KKError {
    let id: Int
    let status: Int
    let detail: String
    let title: String
}
```

```swift
do {
    let shows = try await kurozoraKit.shows().response()
} catch let error as APIError {
    if error.isUserTimedOut {
        // Show timeout banner / appeal flow
    } else {
        switch error.statusCode {
        case 401, 403:
            // Check API key or prompt sign-in
        case 429:
            // Wait using Retry-After and retry
        default:
            print(error.message ?? "Unknown error")
        }
    }
}
```

See the [Swift Error Handling](/sdk-swift/error-handling) guide for details.

### Kotlin

The Kotlin SDK (`v2.0.0`) wraps failures in `Result.Error` containing a `KurozoraError` with **9 subtypes**:

```kotlin
sealed class KurozoraError : Exception() {
    data class NetworkError(val code: Int, override val message: String) : KurozoraError()
    data class OfflineError(override val message: String) : KurozoraError()
    data class ApiError(val code: String, override val message: String) : KurozoraError()
    data class AuthenticationError(override val message: String) : KurozoraError()
    data class StorageError(override val message: String) : KurozoraError()
    data class ValidationError(override val message: String) : KurozoraError()
    data class NotFoundError(override val message: String) : KurozoraError()
    data class RateLimitError(override val message: String, val retryAfter: Int? = null) : KurozoraError()
    data class UnknownError(override val message: String, override val cause: Throwable? = null) : KurozoraError()
}
```

```kotlin
kurozoraKit.show().getShows().onError { error ->
    when (error) {
        is KurozoraError.OfflineError -> showOfflineBanner()
        is KurozoraError.AuthenticationError -> navigateToLogin()
        is KurozoraError.RateLimitError -> scheduleRetry(error.retryAfter)
        is KurozoraError.ValidationError -> showValidationMessage(error.message)
        is KurozoraError.StorageError -> logStorageFailure(error.message)
        else -> showErrorMessage(error.message)
    }
}
```

See the [Kotlin Error Handling](/sdk-kotlin/error-handling) guide for details.
