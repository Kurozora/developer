---
description: Work with KurozoraKit's type-safe Result<T> wrapper — exhaustive pattern matching, map, onSuccess, onError, getOrNull, UI state mapping, and testing.
---

# Result Handling

KurozoraKit wraps every repository response in a `Result<T>` sealed class so callers handle both success and failure explicitly without unexpected runtime exceptions.

## `Result<T>` Structure

Defined in `:shared` at `kurozorakit.shared.Result`:

```kotlin
sealed class Result<out T> {
    data class Success<T>(val data: T) : Result<T>()
    data class Error(val error: KurozoraError) : Result<Nothing>()

    val isSuccess: Boolean
    val isError: Boolean

    fun getOrNull(): T?
    fun errorOrNull(): KurozoraError?
    fun <R> map(transform: (T) -> R): Result<R>
    inline fun onSuccess(block: (T) -> Unit): Result<T>
    inline fun onError(block: (KurozoraError) -> Unit): Result<T>
}
```

## Basic Usage

### Pattern Matching with `when`

```kotlin
import kurozorakit.shared.Result

suspend fun loadShow(showId: String) {
    when (val result = kurozoraKit.show().getShow(showId)) {
        is Result.Success -> {
            val show = result.data.data.first()
            println("Loaded: ${show.attributes.title}")
        }
        is Result.Error -> {
            println("Error: ${result.error.message}")
            handleError(result.error)
        }
    }
}
```

### Checking State

```kotlin
val result = kurozoraKit.show().getShow("1")

if (result.isSuccess) {
    val show = result.getOrNull()?.data?.firstOrNull()
    if (show != null) displayShow(show)
}

if (result.isError) {
    val error = result.errorOrNull()
    if (error != null) showErrorMessage(error.message)
}
```

## Functional Operators

### `map()`

Transform successful data while propagating any `Result.Error` unchanged:

```kotlin
val idResult = kurozoraKit.show().getShows(limit = 20)

val showIds: Result<List<String>> = idResult.map { response ->
    response.data.map { it.id }
}

when (showIds) {
    is Result.Success -> println("IDs: ${showIds.data}")
    is Result.Error -> println("Error: ${showIds.error.message}")
}
```

### `onSuccess()` and `onError()`

Attach side effects (logging, analytics, UI events) without altering the `Result`:

```kotlin
kurozoraKit.show().getShow("1")
    .onSuccess { response ->
        val title = response.data.first().attributes.title
        analytics.logEvent("show_loaded", title)
    }
    .onError { error ->
        analytics.logError(error)
        showToast("Failed to load show: ${error.message}")
    }
```

### `getOrNull()` and Default Fallbacks

Use `getOrNull()` with Kotlin's Elvis operator (`?:`) for clean fallbacks:

```kotlin
val ids: List<String> = kurozoraKit.show()
    .getShows(limit = 20)
    .getOrNull()
    ?.data
    ?.map { it.id }
    ?: emptyList()
```

### Inspecting Typed Error Details

`Result.Error.error` is a `KurozoraError` sealed class — match on specific subtypes to access subtype-specific properties like `NetworkError.code`, `ApiError.code`, `RateLimitError.retryAfter`, or `UnknownError.cause`:

```kotlin
when (val result = kurozoraKit.show().getShow("1")) {
    is Result.Success -> displayShow(result.data.data.first())
    is Result.Error -> when (val error = result.error) {
        is KurozoraError.NetworkError -> println("HTTP ${error.code}: ${error.message}")
        is KurozoraError.ApiError -> println("API [${error.code}]: ${error.message}")
        is KurozoraError.RateLimitError -> println("Retry in ${error.retryAfter}s")
        is KurozoraError.OfflineError -> println("Offline: ${error.message}")
        else -> println(error.message)
    }
}
```

## UI State Management

### Jetpack Compose + `StateFlow` (with Identity-to-Detail Hydration)

```kotlin
class ShowsViewModel(private val kit: KurozoraKit) : ViewModel() {
    private val _uiState = MutableStateFlow<UiState>(UiState.Loading)
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    sealed class UiState {
        data object Loading : UiState()
        data class Success(val data: List<Show>) : UiState()
        data class Error(val error: KurozoraError) : UiState()
    }

    init {
        loadShows()
    }

    fun loadShows() {
        viewModelScope.launch {
            _uiState.value = UiState.Loading

            when (val idResult = kit.show().getShows(limit = 20)) {
                is Result.Error -> _uiState.value = UiState.Error(idResult.error)
                is Result.Success -> {
                    val ids = idResult.data.data.map { it.id }
                    _uiState.value = when (val detailResult = kit.show().getShows(ids = ids)) {
                        is Result.Success -> UiState.Success(detailResult.data.data)
                        is Result.Error -> UiState.Error(detailResult.error)
                    }
                }
            }
        }
    }
}
```

## Chaining Multiple Calls

Use early returns with `when` to keep multi-step suspend flows readable and type-safe:

```kotlin
suspend fun loadShowDetails(showId: String): Result<ShowDetails> {
    val show = when (val res = kurozoraKit.show().getShow(showId)) {
        is Result.Success -> res.data.data.first()
        is Result.Error -> return res
    }

    val reviews = when (val res = kurozoraKit.show().getShowReviews(showId)) {
        is Result.Success -> res.data.data
        is Result.Error -> return res
    }

    val characters = when (val res = kurozoraKit.show().getShowCharacters(showId)) {
        is Result.Success -> res.data.data
        is Result.Error -> return res
    }

    return Result.Success(
        ShowDetails(
            show = show,
            reviews = reviews,
            characters = characters
        )
    )
}
```

## Testing with `Result`

```kotlin
import io.mockk.coEvery
import io.mockk.mockk
import kotlinx.coroutines.test.runTest
import kurozorakit.data.models.show.ShowIdentityResponse
import kurozorakit.data.repositories.show.ShowRepository
import kurozorakit.shared.KurozoraError
import kurozorakit.shared.Result
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class ShowViewModelTest {
    private val mockRepository = mockk<ShowRepository>()

    @Test
    fun `handles successful show identity fetch`() = runTest {
        val mockResponse = ShowIdentityResponse(data = listOf(mockIdentity1, mockIdentity2))
        coEvery { mockRepository.getShows(limit = 20) } returns Result.Success(mockResponse)

        val result = mockRepository.getShows(limit = 20)

        assertTrue(result.isSuccess)
        assertEquals(2, result.getOrNull()?.data?.size)
    }

    @Test
    fun `handles network error`() = runTest {
        val error = KurozoraError.NetworkError(code = 500, message = "Network failed")
        coEvery { mockRepository.getShows(limit = 20) } returns Result.Error(error)

        val result = mockRepository.getShows(limit = 20)

        assertTrue(result.isError)
        assertEquals("Network failed", result.errorOrNull()?.message)
    }
}
```

## Best Practices & Anti-Patterns

- **Avoid force-unwrapping (`!!`)** — Use `when (result)` or safe calls (`result.getOrNull()?.data?.firstOrNull()`).
- **Never swallow `Result.Error`** — Log the error and surface actionable feedback or a fallback UI state.
- **Keep `Result` in the domain/data layer** — Map `Result<T>` to a screen-specific `UiState` in your `ViewModel`.

## Next Steps

- [Error Handling](/sdk-kotlin/error-handling) — Deep dive into all 9 `KurozoraError` subtypes
- [Best Practices](/sdk-kotlin/best-practices) — Architecture, security, and performance guidance
- [Mock Mode](/sdk-kotlin/mock-mode) — Test success and error paths offline with `KurozoraKit.mock()`
