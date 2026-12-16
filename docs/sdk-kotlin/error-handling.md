---
description: Handle all 9 KurozoraError subtypes in KurozoraKit v2.0.0 — including OfflineError, toException/fromException, isOnline, onSessionExpired, retry strategies, and Compose UI integration.
---

# Error Handling

KurozoraKit models every failure through the `KurozoraError` sealed class in `:shared`. Combined with `Result<T>`, this gives you compile-time exhaustive error handling across all 9 error subtypes.

## All 9 `KurozoraError` Subtypes

### 1. `OfflineError`

Returned immediately before any network I/O when `Builder.isOnline` returns `false`.

```kotlin
data class OfflineError(
    override val message: String
) : KurozoraError()
```

Configure `isOnline` on `KurozoraKit.Builder` to enable fail-fast offline detection:

```kotlin
val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .isOnline { connectivityMonitor.isConnected() }
    .build()
```

### 2. `NetworkError`

Occurs when HTTP transport fails with a non-JSON 4xx/5xx response or status code not mapped to a more specific subtype.

```kotlin
data class NetworkError(
    val code: Int,
    override val message: String
) : KurozoraError()
```

Common HTTP status codes: `408` (Request Timeout), `500` (Internal Server Error), `502` (Bad Gateway), `503` (Service Unavailable), `504` (Gateway Timeout).

### 3. `ApiError`

Returned when the Kurozora server responds with a structured JSON `MetaResponse` containing one or more API errors.

```kotlin
data class ApiError(
    val code: String,
    override val message: String
) : KurozoraError()
```

### 4. `AuthenticationError`

Triggered by HTTP `401 Unauthorized` or `403 Forbidden` (invalid API key, expired token, missing credentials, or insufficient permissions).

```kotlin
data class AuthenticationError(
    override val message: String
) : KurozoraError()
```

::: tip Centralize 401 Handling with `onSessionExpired`
When HTTP `401` is received, `KurozoraApiClient` automatically invokes your `Builder.onSessionExpired { ... }` callback before returning `Result.Error(AuthenticationError)`. Handle token cleanup and navigation to sign-in there rather than duplicating it on every screen.
:::

### 5. `NotFoundError`

Triggered by HTTP `404 Not Found` (invalid resource ID or deleted entity).

```kotlin
data class NotFoundError(
    override val message: String
) : KurozoraError()
```

### 6. `RateLimitError`

Triggered by HTTP `429 Too Many Requests`, including the optional `Retry-After` header in seconds.

```kotlin
data class RateLimitError(
    override val message: String,
    val retryAfter: Int? = null
) : KurozoraError()
```

### 7. `ValidationError`

Triggered when client-side or request input fails validation constraints.

```kotlin
data class ValidationError(
    override val message: String
) : KurozoraError()
```

```kotlin
suspend fun signUp(username: String, email: String, password: String) {
    val result = kurozoraKit.auth().signUp(
        username = username,
        email = email,
        password = password
    )

    when (val error = result.errorOrNull()) {
        is KurozoraError.ValidationError -> showMessage(error.message)
        is KurozoraError.ApiError -> showMessage(error.message)
        else -> Unit
    }
}
```

### 8. `StorageError`

Indicates a local persistence failure (for example, inside a custom `TokenProvider` or app storage layer).

```kotlin
data class StorageError(
    override val message: String
) : KurozoraError()
```

### 9. `UnknownError`

Fallback wrapper for unexpected exceptions (such as JSON deserialization errors or unhandled JVM exceptions), preserving the original `cause`.

```kotlin
data class UnknownError(
    override val message: String,
    override val cause: Throwable? = null
) : KurozoraError()
```

## Exhaustive Error Handling

Match all 9 subtypes in a single `when` expression:

```kotlin
import kurozorakit.shared.KurozoraError

fun handleError(error: KurozoraError) {
    when (error) {
        is KurozoraError.OfflineError -> {
            showOfflineBanner(error.message)
        }
        is KurozoraError.NetworkError -> {
            showRetryOption("Network error (HTTP ${error.code}): ${error.message}")
        }
        is KurozoraError.ApiError -> {
            showMessage(error.message)
        }
        is KurozoraError.AuthenticationError -> {
            // 401 also invokes Builder.onSessionExpired
            sessionManager.clearLocalSession()
            navigateToSignIn()
        }
        is KurozoraError.NotFoundError -> {
            showMessage("Resource not found")
            navigateBack()
        }
        is KurozoraError.RateLimitError -> {
            val waitSeconds = error.retryAfter ?: 60
            showMessage("Too many requests. Please wait ${waitSeconds}s.")
            scheduleRetry(waitSeconds)
        }
        is KurozoraError.ValidationError -> {
            showFormErrors(error.message)
        }
        is KurozoraError.StorageError -> {
            showMessage("Unable to access local storage: ${error.message}")
        }
        is KurozoraError.UnknownError -> {
            error.cause?.printStackTrace()
            reportUnexpectedError(error)
            showMessage("An unexpected error occurred")
        }
    }
}
```

## Interoperating with Standard JVM Exceptions

`:shared` provides bidirectional conversion helpers when integrating with libraries or coroutines expecting standard JVM exceptions:

```kotlin
import kurozorakit.shared.fromException
import kurozorakit.shared.toException

// Convert KurozoraError -> standard JVM Exception
val exception: Exception = error.toException()
// Mapping:
//   NetworkError / OfflineError / ApiError -> IOException
//   AuthenticationError                    -> SecurityException
//   NotFoundError                          -> NoSuchElementException
//   ValidationError                        -> IllegalArgumentException
//   RateLimitError / StorageError / UnknownError -> RuntimeException

// Recover KurozoraError <- Throwable
val typedError: KurozoraError = fromException(throwable)
```

## User-Friendly Error Messages

```kotlin
fun getUserFriendlyMessage(error: KurozoraError): String = when (error) {
    is KurozoraError.OfflineError ->
        "You appear to be offline. Check your connection and try again."
    is KurozoraError.NetworkError -> when (error.code) {
        in 500..599 -> "Our servers are experiencing issues. Please try again later."
        408 -> "Request timed out. Please check your connection."
        else -> "Network error. Please check your internet connection."
    }
    is KurozoraError.AuthenticationError ->
        "Your session has expired. Please sign in again."
    is KurozoraError.NotFoundError ->
        "The content you're looking for couldn't be found."
    is KurozoraError.RateLimitError -> {
        val waitTime = error.retryAfter ?: 60
        "You're making too many requests. Please wait $waitTime seconds."
    }
    is KurozoraError.ValidationError -> error.message
    is KurozoraError.ApiError -> error.message
    is KurozoraError.StorageError ->
        "Unable to save data locally. Please check your device storage."
    is KurozoraError.UnknownError ->
        "Something went wrong. Please try again."
}
```

## Error Recovery Strategies

### Automatic SDK Retries + Custom Backoff

`KurozoraApiClient` automatically retries HTTP `5xx` responses and transient `IOException` errors using exponential backoff (configured via `Builder.maxRetries()`, `initialBackoffDelayMs()`, `maxBackoffDelayMs()`, and `backoffFactor()`).

For app-level retry with `RateLimitError` support:

```kotlin
suspend fun <T> retryWithBackoff(
    maxAttempts: Int = 3,
    initialDelayMs: Long = 1000,
    maxDelayMs: Long = 10000,
    factor: Double = 2.0,
    block: suspend () -> Result<T>
): Result<T> {
    var currentDelay = initialDelayMs
    repeat(maxAttempts - 1) {
        val result = block()
        when (val error = result.errorOrNull()) {
            is KurozoraError.NetworkError -> {
                delay(currentDelay)
                currentDelay = (currentDelay * factor).toLong().coerceAtMost(maxDelayMs)
            }
            is KurozoraError.RateLimitError -> {
                val waitMs = (error.retryAfter ?: 5) * 1000L
                delay(waitMs.coerceAtMost(maxDelayMs))
            }
            else -> return result
        }
    }
    return block()
}
```

### App-Layer Cache Fallback

```kotlin
suspend fun loadShowsWithFallback(localCache: ShowCacheDao): List<Show> {
    val idResult = kurozoraKit.show().getShows(limit = 20)
    val ids = when (idResult) {
        is Result.Success -> idResult.data.data.map { it.id }
        is Result.Error -> return when (idResult.error) {
            is KurozoraError.OfflineError,
            is KurozoraError.NetworkError -> localCache.getCachedShows()
            else -> emptyList()
        }
    }

    return when (val detailResult = kurozoraKit.show().getShows(ids = ids)) {
        is Result.Success -> {
            localCache.saveShows(detailResult.data.data)
            detailResult.data.data
        }
        is Result.Error -> localCache.getCachedShows()
    }
}
```

## Compose UI Integration

```kotlin
@Composable
fun ErrorView(
    error: KurozoraError,
    onRetry: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxWidth()
            .padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Icon(
            imageVector = when (error) {
                is KurozoraError.OfflineError,
                is KurozoraError.NetworkError -> Icons.Default.CloudOff
                is KurozoraError.AuthenticationError -> Icons.Default.Lock
                is KurozoraError.NotFoundError -> Icons.Default.SearchOff
                else -> Icons.Default.Error
            },
            contentDescription = null,
            modifier = Modifier.size(64.dp),
            tint = MaterialTheme.colorScheme.error
        )
        Spacer(modifier = Modifier.height(16.dp))
        Text(
            text = getUserFriendlyMessage(error),
            style = MaterialTheme.typography.bodyLarge,
            textAlign = TextAlign.Center
        )
        Spacer(modifier = Modifier.height(16.dp))
        Button(onClick = onRetry) {
            Text("Retry")
        }
    }
}
```

## Testing Error Handling

Test every error subtype deterministically using either MockK or `KurozoraKit.mock { overrideStatus(...) }`:

```kotlin
@Test
fun `handles 503 network error`() = runTest {
    val kit = KurozoraKit.mock {
        overrideStatus("anime/1", 503)
    }

    val result = kit.show().getShow("1")

    assertTrue(result.isError)
    val error = result.errorOrNull() as KurozoraError.NetworkError
    assertEquals(503, error.code)
}

@Test
fun `fails fast with OfflineError when offline`() = runTest {
    val kit = KurozoraKit.Builder()
        .mockMode(true)
        .isOnline { false }
        .build()

    val result = kit.show().getShow("1")

    assertTrue(result.errorOrNull() is KurozoraError.OfflineError)
}
```

## Next Steps

- [Result Handling](/sdk-kotlin/result-handling) — Functional operators and state mapping with `Result<T>`
- [Best Practices](/sdk-kotlin/best-practices) — Production error, retry, and architecture patterns
- [Making API Calls](/sdk-kotlin/api-calls) — Repository reference across all Kurozora endpoints
