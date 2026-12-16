---
description: Search across all Kurozora catalog and library types with KKSearchScope, KKSearchType, SearchResponse, typed filters, and autocomplete suggestions.
---

# Search & Filtering

KurozoraKit exposes unified multi-category search and autocomplete suggestions through `kurozoraKit.search()`, alongside typed filter classes shared with catalog list endpoints.

## `SearchRepository` Overview

| Method | Return Type | Description |
|--------|-------------|-------------|
| `search(scope, types, query, next, limit, filter)` | `Result<SearchResponse>` | Full-text search across one or more resource types with optional filters |
| `getSearchSuggestions(scope, types, query)` | `Result<SearchSuggesitonsResponse>` | Autocomplete search-term suggestions (`List<String>`) |

Username lookup is also available via `AuthRepository`:

```kotlin
kurozoraKit.auth().searchUsers(username = "kurozora") // Result<UserIdentityResponse>
```

## Search Types (`KKSearchType`)

Pass one or more types to control which categories are queried:

```kotlin
enum class KKSearchType {
    characters,
    episodes,
    games,
    literatures,
    people,
    shows,
    songs,
    studios,
    users
}
```

::: info Ordering & Filtering
Only categories included in `types` are searched, and results are populated only for those categories.
:::

## Search Scope (`KKSearchScope`)

```kotlin
enum class KKSearchScope(val value: Int) {
    kurozora(0), // Global catalog
    library(1)   // Authenticated user's personal library
}
```

- **`KKSearchScope.kurozora`** — Searches the full Kurozora catalog.
- **`KKSearchScope.library`** — Searches the authenticated user's personal collection and enables library-specific filter fields (such as `libraryStatus`, `libraryStartedAt`, and `libraryEndedAt`).

## `Search` & `SearchResponse` Structure

`SearchResponse` wraps a `Search` container where each category is a nullable paginated identity response (including `seasons`):

```kotlin
@Serializable
data class SearchResponse(val data: Search)

@Serializable
data class Search(
    val characters: CharacterIdentityResponse? = null,
    val episodes: EpisodeIdentityResponse? = null,
    val games: GameIdentityResponse? = null,
    val literatures: LiteratureIdentityResponse? = null,
    val people: PersonIdentityResponse? = null,
    val seasons: SeasonIdentityResponse? = null,
    val shows: ShowIdentityResponse? = null,
    val songs: SongIdentityResponse? = null,
    val studios: StudioIdentityResponse? = null,
    val users: UserIdentityResponse? = null,
)
```

## Basic Search

```kotlin
val result = kurozoraKit.search().search(
    scope = KKSearchScope.kurozora,
    types = listOf(KKSearchType.shows, KKSearchType.characters),
    query = "Attack on Titan",
    limit = 20
)

result.onSuccess { response ->
    val showsPage = response.data.shows           // ShowIdentityResponse?
    val showIds = showsPage?.data.orEmpty()       // List<ShowIdentity>
    val nextShowsCursor = showsPage?.next         // Per-category pagination cursor
}
```

## Paginated Search

Pagination cursors live on **each category's identity response** (for example, `response.data.shows?.next`, `response.data.literatures?.next`), not on the top-level `SearchResponse`:

```kotlin
suspend fun searchAllShowPages(query: String): List<ShowIdentity> {
    val allResults = mutableListOf<ShowIdentity>()
    var next: String? = null

    do {
        val result = kurozoraKit.search().search(
            scope = KKSearchScope.kurozora,
            types = listOf(KKSearchType.shows),
            query = query,
            next = next,
            limit = 50
        )
        when (result) {
            is Result.Success -> {
                val showsPage = result.data.data.shows
                allResults += showsPage?.data.orEmpty()
                next = showsPage?.next
            }
            is Result.Error -> break
        }
    } while (next != null)

    return allResults
}
```

::: important Cursor Parameters
When `next` is non-null, `SearchRepositoryImpl` automatically omits `scope`, `query`, `types[]`, and `filter` because the server embeds them inside the `next` cursor URL.
:::

## Search Suggestions (Autocomplete)

`getSearchSuggestions()` returns `Result<SearchSuggesitonsResponse>`, whose `data` property is a plain `List<String>` of suggested query strings:

```kotlin
@Serializable
data class SearchSuggesitonsResponse(val data: List<String>)
```

```kotlin
val result = kurozoraKit.search().getSearchSuggestions(
    scope = KKSearchScope.kurozora,
    types = listOf(KKSearchType.shows, KKSearchType.characters),
    query = "At"
)

result.onSuccess { response ->
    val suggestions: List<String> = response.data
    suggestions.forEach { term ->
        println("Suggestion: $term")
    }
}
```

## Search Filters (`KKSearchFilter` & `FilterValue`)

Wrap any typed filter data class in `KKSearchFilter` when calling `search()`. The SDK serializes the filter to URL-safe Base64 JSON automatically:

```kotlin
sealed interface KKSearchFilter {
    data class AppTheme(val filter: AppThemeFilter) : KKSearchFilter
    data class Character(val filter: CharacterFilter) : KKSearchFilter
    data class Episode(val filter: EpisodeFilter) : KKSearchFilter
    data class Game(val filter: GameFilter) : KKSearchFilter
    data class Literature(val filter: LiteratureFilter) : KKSearchFilter
    data class Person(val filter: PersonFilter) : KKSearchFilter
    data class Show(val filter: ShowFilter) : KKSearchFilter
    data class Song(val filter: SongFilter) : KKSearchFilter
    data class Studio(val filter: StudioFilter) : KKSearchFilter
    data class User(val filter: UserFilter) : KKSearchFilter
}
```

Many filter fields accept `FilterValue` for include/exclude semantics:

```kotlin
@Serializable
data class FilterValue(
    val include: String? = null, // comma-separated IDs or values
    val exclude: String? = null  // comma-separated IDs or values
)
```

## Filter Reference by Content Type

### `ShowFilter`

```kotlin
@Serializable
data class ShowFilter(
    val airDay: String? = null,
    val airSeason: FilterValue? = null,
    val airTime: String? = null,
    val countryOfOrigin: FilterValue? = null,
    val duration: String? = null,
    val isNSFW: Boolean? = null,
    val startedAt: Long? = null,
    val endedAt: Long? = null,
    val mediaType: FilterValue? = null,
    val source: FilterValue? = null,
    val status: FilterValue? = null,
    val tvRating: FilterValue? = null,
    val seasonCount: Int? = null,
    val episodeCount: Int? = null,
    // Library-scope filters:
    val libraryStatus: FilterValue? = null,
    val libraryStartedAt: Long? = null,
    val libraryEndedAt: Long? = null,
    // Next / master:
    val airTimePart: FilterValue? = null,
) : Filterable
```

::: tip Post-2.0.0 Filter Additions <Badge type="tip" text="Next / master" />
`ShowFilter.airTimePart`, `LiteratureFilter.publicationTimePart`, and `EpisodeFilter.fillerKind` (accepting `EpisodeFillerKind.rawValue`) were added on `master` after `2.0.0`.
:::

### `LiteratureFilter`

```kotlin
@Serializable
data class LiteratureFilter(
    val publicationDay: String? = null,
    val publicationSeason: FilterValue? = null,
    val publicationTime: String? = null,
    val countryOfOrigin: FilterValue? = null,
    val duration: Int? = null,
    val startedAt: Long? = null,
    val endedAt: Long? = null,
    val isNSFW: Boolean? = null,
    val mediaType: FilterValue? = null,
    val source: FilterValue? = null,
    val status: FilterValue? = null,
    val tvRating: FilterValue? = null,
    val volumeCount: Int? = null,
    val chapterCount: Int? = null,
    val pageCount: Int? = null,
    // Library-scope filters:
    val libraryStatus: FilterValue? = null,
    val libraryStartedAt: Long? = null,
    val libraryEndedAt: Long? = null,
    // Next / master:
    val publicationTimePart: FilterValue? = null,
) : Filterable
```

### `GameFilter`

```kotlin
@Serializable
data class GameFilter(
    val publicationDay: Int? = null,
    val publicationSeason: FilterValue? = null,
    val countryOfOrigin: FilterValue? = null,
    val duration: Int? = null,
    val publishedAt: Long? = null,
    val isNSFW: Boolean? = null,
    val mediaType: FilterValue? = null,
    val source: FilterValue? = null,
    val status: FilterValue? = null,
    val tvRating: FilterValue? = null,
    val editionCount: Int? = null,
) : Filterable
```

### `EpisodeFilter`

```kotlin
@Serializable
data class EpisodeFilter(
    val duration: Int? = null,
    val isFiller: Boolean? = null,
    val isNSFW: Boolean? = null,
    val isSpecial: Boolean? = null,
    val isPremiere: Boolean? = null,
    val isFinale: Boolean? = null,
    val number: Int? = null,
    val numberTotal: Int? = null,
    val season: String? = null,
    val tvRating: String? = null,
    val startedAt: Long? = null,
    val endedAt: Long? = null,
    // Next / master:
    val fillerKind: FilterValue? = null,
) : Filterable
```

### `CharacterFilter`, `PersonFilter`, `StudioFilter` & `AppThemeFilter`

```kotlin
@Serializable
data class CharacterFilter(
    val age: Int? = null,
    val astrologicalSign: FilterValue? = null,
    val birthDay: Int? = null,
    val birthMonth: Int? = null,
    val bust: String? = null,
    val height: String? = null,
    val hip: String? = null,
    val status: String? = null,
    val waist: String? = null,
    val weight: String? = null,
) : Filterable

@Serializable
data class PersonFilter(
    val astrologicalSign: FilterValue? = null,
    val birthDate: Long? = null,
    val deceasedDate: Long? = null,
) : Filterable

@Serializable
data class StudioFilter(
    val type: String? = null,
    val tvRating: String? = null,
    val address: String? = null,
    val foundedAt: Long? = null,
    val defunctAt: Long? = null,
    val isNSFW: Boolean? = null,
) : Filterable

@Serializable
data class AppThemeFilter(
    val downloadCount: Int? = null,
    val uiStatusBarStyle: Int? = null,
    val version: String? = null,
) : Filterable
```

`SongFilter` and `UserFilter` are currently empty `Filterable` placeholders reserved for future filter attributes.

## Filtering List Endpoints Directly

Catalog list methods (`getShows()`, `getLiteratures()`, `getGames()`, `getCharacters()`, `getPeople()`, `getStudios()`, `getSongs()`) accept their filter class directly without the `KKSearchFilter` wrapper:

```kotlin
val filter = ShowFilter(
    status = FilterValue(include = "1,2"),
    mediaType = FilterValue(include = "1"),
    isNSFW = false
)
val result = kurozoraKit.show().getShows(limit = 20, filter = filter)
```

## Complete Examples

### Multi-Type Search with Filter

```kotlin
viewModelScope.launch {
    val filter = KKSearchFilter.Show(
        ShowFilter(
            isNSFW = false,
            status = FilterValue(include = "1"),
            tvRating = FilterValue(exclude = "5")
        )
    )

    when (val result = kurozoraKit.search().search(
        scope = KKSearchScope.kurozora,
        types = listOf(KKSearchType.shows, KKSearchType.literatures),
        query = "Vampire",
        filter = filter,
        limit = 30
    )) {
        is Result.Success -> {
            val shows = result.data.data.shows?.data.orEmpty()
            val mangas = result.data.data.literatures?.data.orEmpty()
            _uiState.value = SearchResults(shows = shows, mangas = mangas)
        }
        is Result.Error -> {
            _uiState.value = SearchError(result.error.message)
        }
    }
}
```

### Autocomplete Search Bar

```kotlin
class SearchViewModel(private val kit: KurozoraKit) : ViewModel() {
    private val _suggestions = MutableStateFlow<List<String>>(emptyList())
    val suggestions: StateFlow<List<String>> = _suggestions.asStateFlow()

    fun fetchSuggestions(query: String) {
        if (query.length < 2) {
            _suggestions.value = emptyList()
            return
        }
        viewModelScope.launch {
            kit.search().getSearchSuggestions(
                scope = KKSearchScope.kurozora,
                types = listOf(KKSearchType.shows, KKSearchType.characters),
                query = query
            ).onSuccess { response ->
                _suggestions.value = response.data
            }
        }
    }
}
```

## Best Practices

1. **Debounce user input** — Use `Flow.debounce(300)` before calling `search()` or `getSearchSuggestions()`.
2. **Use `KKSearchScope.library` for personal collections** — Enables `libraryStatus` / date filtering on the user's own tracked items.
3. **Hydrate only visible identities** — Search returns lightweight identity objects; batch-hydrate via `getShows(ids = ...)`, `getLiteratures(ids = ...)`, or `getGames(ids = ...)` as items enter the viewport.

## Next Steps

- [Making API Calls](/sdk-kotlin/api-calls) — Full catalog repository reference
- [Library Management](/sdk-kotlin/library) — Manage personal libraries, favorites, and reminders
