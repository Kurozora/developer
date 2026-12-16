---
description: Build your first Android or JVM app with KurozoraKit v2.0.0 — initialize the SDK, hydrate show lists, render in Jetpack Compose, and handle all 9 error types.
---

# Quick Start

This guide helps you build your first app with KurozoraKit in just a few minutes.

## Prerequisites

Before starting, make sure you have:

- Completed the [Installation](/sdk-kotlin/installation) guide
- An API key from Kurozora (contact [Kurozora](https://kurozora.app) for access) — or use Mock Mode below to try the SDK immediately without one
- Basic knowledge of Kotlin and Coroutines

::: tip Try Without an API Key
Want to explore the SDK right away without waiting for an API key? Use built-in offline [Mock Mode](/sdk-kotlin/mock-mode):

```kotlin
val kurozoraKit = KurozoraKit.mock()
val show = kurozoraKit.show().getShow("1").getOrNull()?.data?.first()
println(show?.attributes?.title) // "One Piece"
```
:::

## Step 1: Implement `Platform`

KurozoraKit sends device and OS metadata on authentication and analytics requests. Implement the `Platform` interface:

```kotlin
import android.os.Build
import kurozorakit.api.Platform

object AndroidPlatform : Platform {
    override val platform: String = "Android"
    override val platformVersion: String = Build.VERSION.RELEASE
    override val deviceVendor: String = Build.MANUFACTURER
    override val deviceModel: String = Build.MODEL
}
```

## Step 2: Configure `UserAgent`

Create a `UserAgent` instance identifying your application (its `appID` is also sent in the `X-Client-ID` header):

```kotlin
import android.os.Build
import kurozorakit.shared.UserAgent

val userAgent = UserAgent(
    appName = "MyKurozoraApp",
    appVersion = "1.0.0",
    appID = "com.example.kurozora",
    platformName = "Android",
    platformVersion = Build.VERSION.RELEASE
)
```

## Step 3: Initialize `KurozoraKit`

Create a singleton manager (or provide `KurozoraKit` via Hilt/Koin) so one client instance is shared across your application:

```kotlin
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.logging.LogLevel

object KurozoraManager {
    private var instance: KurozoraKit? = null

    fun initialize(apiKey: String): KurozoraKit {
        if (instance == null) {
            instance = KurozoraKit.Builder()
                .apiKey(apiKey)
                .platform(AndroidPlatform)
                .userAgent(userAgent)
                .logLevel(LogLevel.INFO)
                .build()
        }
        return instance!!
    }

    fun getInstance(): KurozoraKit {
        return instance ?: throw IllegalStateException("KurozoraKit not initialized")
    }
}
```

Initialize it in your `Application` subclass:

```kotlin
import android.app.Application

class MyApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        KurozoraManager.initialize(apiKey = BuildConfig.KUROZORA_API_KEY)
    }
}
```

Register `MyApplication` in `AndroidManifest.xml`:

```xml
<application
    android:name=".MyApplication"
    ...>
</application>
```

## Step 4: Fetch Anime Shows (Identity-to-Detail Hydration)

Index endpoints like `getShows(limit = 20)` return a `ShowIdentityResponse` containing lightweight `ShowIdentity` records (`id`, `type`, `href`) so pagination stays fast. To read full `Show` attributes (`title`, `type`, `episodeCount`, `synopsis`), batch-hydrate the IDs with `getShows(ids = ...)` or fetch a single show with `getShow("1")`:

```kotlin
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.launch
import kurozorakit.shared.Result

class ShowsViewModel : ViewModel() {

    fun loadShows() {
        viewModelScope.launch {
            val showRepo = KurozoraManager.getInstance().show()

            // Step 1: Fetch lightweight show identities
            when (val idResult = showRepo.getShows(limit = 20)) {
                is Result.Success -> {
                    val ids = idResult.data.data.map { it.id }

                    // Step 2: Hydrate full Show models in one batch request
                    when (val showsResult = showRepo.getShows(ids = ids)) {
                        is Result.Success -> {
                            showsResult.data.data.forEach { show ->
                                println("Title: ${show.attributes.title}")
                                println("Type: ${show.attributes.type.name}")
                                println("Episodes: ${show.attributes.episodeCount}")
                                println("---")
                            }
                        }
                        is Result.Error -> handleError(showsResult.error)
                    }
                }
                is Result.Error -> handleError(idResult.error)
            }
        }
    }
}
```

Or fetch a single show directly:

```kotlin
when (val result = KurozoraManager.getInstance().show().getShow("1")) {
    is Result.Success -> {
        val show = result.data.data.first()
        println("Title: ${show.attributes.title}")
    }
    is Result.Error -> handleError(result.error)
}
```

## Step 5: Display in Jetpack Compose

Here is a complete `ViewModel` + Compose screen using `StateFlow` and Identity-to-Detail hydration:

```kotlin
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import androidx.lifecycle.viewmodel.compose.viewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kurozorakit.data.models.show.Show
import kurozorakit.shared.Result

class ShowsViewModel : ViewModel() {
    private val _uiState = MutableStateFlow<UiState>(UiState.Loading)
    val uiState: StateFlow<UiState> = _uiState.asStateFlow()

    sealed class UiState {
        data object Loading : UiState()
        data class Success(val shows: List<Show>) : UiState()
        data class Error(val message: String) : UiState()
    }

    init {
        loadShows()
    }

    fun loadShows() {
        viewModelScope.launch {
            _uiState.value = UiState.Loading
            val showRepo = KurozoraManager.getInstance().show()

            when (val idResult = showRepo.getShows(limit = 20)) {
                is Result.Success -> {
                    val ids = idResult.data.data.map { it.id }
                    if (ids.isEmpty()) {
                        _uiState.value = UiState.Success(emptyList())
                        return@launch
                    }
                    _uiState.value = when (val detailResult = showRepo.getShows(ids = ids)) {
                        is Result.Success -> UiState.Success(detailResult.data.data)
                        is Result.Error -> UiState.Error(detailResult.error.message ?: "Failed to load shows")
                    }
                }
                is Result.Error -> {
                    _uiState.value = UiState.Error(idResult.error.message ?: "Unknown error")
                }
            }
        }
    }

    fun retry() = loadShows()
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ShowsScreen(viewModel: ShowsViewModel = viewModel()) {
    val uiState by viewModel.uiState.collectAsState()

    Scaffold(
        topBar = { TopAppBar(title = { Text("Anime Shows") }) }
    ) { paddingValues ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
        ) {
            when (val state = uiState) {
                is ShowsViewModel.UiState.Loading -> {
                    CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
                }
                is ShowsViewModel.UiState.Success -> {
                    LazyColumn {
                        items(state.shows, key = { it.id }) { show ->
                            ShowCard(show)
                        }
                    }
                }
                is ShowsViewModel.UiState.Error -> {
                    Column(
                        modifier = Modifier.align(Alignment.Center),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = state.message,
                            color = MaterialTheme.colorScheme.error
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        Button(onClick = { viewModel.retry() }) {
                            Text("Retry")
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ShowCard(show: Show) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 8.dp)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(
                text = show.attributes.title,
                style = MaterialTheme.typography.titleLarge
            )
            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "Type: ${show.attributes.type.name}",
                style = MaterialTheme.typography.bodyMedium
            )
            Text(
                text = "Episodes: ${show.attributes.episodeCount}",
                style = MaterialTheme.typography.bodyMedium
            )
            show.attributes.synopsis?.let { synopsis ->
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = synopsis,
                    style = MaterialTheme.typography.bodySmall,
                    maxLines = 3
                )
            }
        }
    }
}
```

## Step 6: Handle All 9 `KurozoraError` Subtypes

Because `KurozoraError` is a sealed class, an exhaustive `when` ensures every failure mode is handled at compile time:

```kotlin
import kurozorakit.shared.KurozoraError

fun handleError(error: KurozoraError) {
    when (error) {
        is KurozoraError.OfflineError -> {
            println("Device is offline: ${error.message}")
            // Show offline banner without waiting for a timeout
        }
        is KurozoraError.NetworkError -> {
            println("Network error (HTTP ${error.code}): ${error.message}")
            // Show retry option
        }
        is KurozoraError.ApiError -> {
            println("API error [${error.code}]: ${error.message}")
            // Show domain-specific message returned by Kurozora
        }
        is KurozoraError.AuthenticationError -> {
            println("Authentication failed: ${error.message}")
            // Redirect to sign-in screen
        }
        is KurozoraError.NotFoundError -> {
            println("Resource not found: ${error.message}")
            // Show 404 state
        }
        is KurozoraError.RateLimitError -> {
            println("Rate limit exceeded. Retry after: ${error.retryAfter}s")
            // Throttle and retry
        }
        is KurozoraError.ValidationError -> {
            println("Validation error: ${error.message}")
            // Highlight invalid user input
        }
        is KurozoraError.StorageError -> {
            println("Storage error: ${error.message}")
            // Recover local token or preference store
        }
        is KurozoraError.UnknownError -> {
            println("Unknown error: ${error.message}")
            error.cause?.printStackTrace()
        }
    }
}
```

## Common Patterns

### Loading with Cursor Pagination

```kotlin
fun loadPage(nextCursor: String?) {
    viewModelScope.launch {
        val result = if (nextCursor != null) {
            kurozoraKit.show().getShows(next = nextCursor)
        } else {
            kurozoraKit.show().getShows(limit = 20)
        }

        result.onSuccess { page ->
            val ids = page.data.map { it.id }
            val next = page.next // Pass this to loadPage() for the next page
            // Hydrate ids with kurozoraKit.show().getShows(ids = ids)
        }
    }
}
```

### Filtering Shows

```kotlin
import kurozorakit.data.models.search.filters.FilterValue
import kurozorakit.data.models.search.filters.ShowFilter

val filter = ShowFilter(
    mediaType = FilterValue(include = "1"), // e.g., TV
    airSeason = FilterValue(include = "1"), // e.g., Winter
    status = FilterValue(include = "4"),    // e.g., Finished Airing
    isNSFW = false
)

val result = kurozoraKit.show().getShows(limit = 20, filter = filter)
```

### Including Relationships

```kotlin
val result = kurozoraKit.show().getShow(
    id = "1",
    relationships = listOf("cast", "characters", "studios")
)
```

## Tips

1. **Use a single `KurozoraKit` instance** — Build it once at app startup (or via DI) so Ktor reuses its HTTP connection pool.
2. **Handle errors exhaustively** — Match all 9 `KurozoraError` subtypes in a `when` block.
3. **Wire up `isOnline` and `onSessionExpired`** — Fail fast when offline and centralize 401 session-expiration handling.
4. **Use Mock Mode & app-layer caching** — Use `KurozoraKit.mock()` for Compose Previews and tests, and persist cached data in your own app-layer database (such as Room) when offline reads are required.
5. **Respect pagination limits** — Request reasonable page sizes (`limit = 20..25`) and hydrate only the visible items.

## Next Steps

- [Configuration](/sdk-kotlin/configuration) — Learn about all Builder options, retries, and Hilt/Koin setup
- [Authentication](/sdk-kotlin/authentication) — Add sign-in, 2FA, and `TokenProvider` persistence
- [Mock Mode](/sdk-kotlin/mock-mode) — Develop and test completely offline
- [Error Handling](/sdk-kotlin/error-handling) — Deep dive into retry strategies and error recovery
