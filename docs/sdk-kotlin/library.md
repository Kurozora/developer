---
description: Manage user anime, manga, and game libraries in KurozoraKit v2.0.0 — status tracking, sorting, batch mutations, MAL/Kitsu import, favorites, reminders, episodes, delta sync, and notes.
---

# Library System

The KurozoraKit library system tracks a user's progress across Shows (anime), Literatures (manga/light novels), and Games with status tracking, sorting, batch updates, MAL/Kitsu import, favorites, reminders, and episode tracking.

## Library Overview

All authenticated library operations live on `kurozoraKit.user()`:

| Feature | Method | Version | Description |
|---------|--------|---------|-------------|
| Fetch library | `getMyLibrary(kind, status, sortType, sortOption, next, limit)` | v2.0.0 | Paginated `LibraryResponse` with full `Show`/`Literature`/`Game` models |
| Add / change status | `addToLibrary(kind, status, modelIDs)` | v2.0.0 | Adds or updates status (auto-chunked in batches of 25) |
| Update metadata | `updateMyLibrary(kind, modelIDs, rewatchCount, isHidden)` | v2.0.0 | Updates rewatch count or profile visibility |
| Remove items | `removeFromMyLibrary(kind, modelIDs)` | v2.0.0 | Removes one or more items |
| Clear library | `clearMyLibrary(kind, password)` | v2.0.0 | Deletes all entries for a media kind (password-protected) |
| Import | `importToLibrary(kind, service, behavior, xmlBytes)` | v2.0.0 | Imports from MAL or Kitsu |
| Favorites (read) | `getMyFavorites(kind, next, limit)` | v2.0.0 | Paginated favorites |
| Favorites (write) | `updateMyFavorites(kind, modelIDs, isFavorited)` | v2.0.0 | Toggle or explicitly set favorite state |
| Reminders (read) | `getMyReminders(kind, next, limit)` | v2.0.0 | Paginated reminders |
| Reminders (write) | `updateReminderStatus(kind, modelIDs, isReminded)` | v2.0.0 | Toggle or explicitly set reminder state (`Result<ReminderResponse>`) |
| Export reminders | `downloadMyReminders()` | v2.0.0 | Downloads `.ics` iCal calendar bytes |
| Up Next episodes | `getMyUpNextEpisodes(modelId, next, limit)` | v2.0.0 | Unwatched next episodes across tracked shows |
| Watched episodes | `getMyWatchedEpisodes(modelId, next, limit)` | v2.0.0 | Watched episodes list, optionally scoped to one show |
| Delta library sync | `syncMyLibrary(since, streams, limit)` | <Badge type="tip" text="Next / master" /> | Cursor-based delta sync (`POST /me/library/sync`) |
| Personal notes | `setMyNote(kind, modelId, body)` / `getUserNotes(userId, kind, ids)` | <Badge type="tip" text="Next / master" /> | Personal catalog notes & batch overlays |
| Watched overlay | `getUserWatchedEpisodes(userId, episodeIds)` | <Badge type="tip" text="Next / master" /> | Batch watched-state & playback overlay |

Other users' public libraries and favorites are exposed on `kurozoraKit.auth()`:

```kotlin
kurozoraKit.auth().getUserLibrary(userId, kind, status, sortType, sortOption, next, limit)
kurozoraKit.auth().getUserFavorites(userId, kind, next, limit)
```

## `KKLibrary` Enums

### `KKLibrary.Kind`

```kotlin
enum class Kind(val value: Int) {
    SHOWS(0),       // Anime, TV series, movies
    LITERATURES(1), // Manga, light novels, webtoons
    GAMES(2)        // Video games
}
```

### `KKLibrary.Status`

```kotlin
enum class Status(val value: Int) {
    NONE(-1),       // Triggers removal when passed to addToLibrary()
    INPROGRESS(0),  // Currently watching / reading / playing
    DROPPED(1),     // Stopped before completion
    PLANNING(2),    // Plan to start
    COMPLETED(3),   // Completed
    ONHOLD(4),      // Paused
    IGNORED(5),     // Explicitly ignored
    INTERESTED(6)   // Interested
}
```

### `KKLibrary.SortType` & `KKLibrary.Option`

| `SortType` | Valid `Option` Values |
|------------|-----------------------|
| `NONE` | _(none)_ |
| `ALPHABETICALLY` | `ASCENDING`, `DESCENDING` |
| `POPULARITY` | `MOST`, `LEAST` |
| `DATE` | `NEWEST`, `OLDEST` |
| `RATING` | `BEST`, `WORST` |
| `MYRATING` | `BEST`, `WORST` |

## Model Structures

### `LibraryResponse` & `Library`

`Library` holds actual full media models (`Show`, `Literature`, `Game`) — each item carries its personal tracking state inside `item.attributes.library` (`LibraryAttributes`):

```kotlin
@Serializable
data class LibraryResponse(
    val data: Library,
    val next: String? = null,
    val total: Int? = null,
)

@Serializable
data class Library(
    val games: List<Game>? = null,
    val literatures: List<Literature>? = null,
    val shows: List<Show>? = null,
)
```

### `LibraryUpdateResponse`

Returned by `addToLibrary()`, `updateMyLibrary()`, and `removeFromMyLibrary()`:

```kotlin
@Serializable
data class LibraryUpdateResponse(
    val data: LibraryUpdateData
)

@Serializable
data class LibraryUpdateData(
    val attributes: LibraryUpdate = LibraryUpdate(),
    val relationships: Relationships? = null,
) {
    val rating: Double?
    val review: String?
    val isFavorited: Boolean?
    val isReminded: Boolean?
    val isHidden: Boolean?
    val status: KKLibrary.Status?
    val rewatchCount: Int?
    val favoriteStatus: FavoriteStatus
    val reminderStatus: ReminderStatus
    val hiddenStatus: HiddenStatus

    @Serializable
    data class Relationships(
        val libraries: List<LibrarySyncEntry> = emptyList(),
    )
}
```

## Fetching & Paginating the Library

```kotlin
suspend fun loadAllWatchingShows(): List<Show> {
    val allShows = mutableListOf<Show>()
    var nextCursor: String? = null

    do {
        val result = kurozoraKit.user().getMyLibrary(
            libraryKind = KKLibrary.Kind.SHOWS,
            libraryStatus = KKLibrary.Status.INPROGRESS,
            sortType = KKLibrary.SortType.RATING,
            sortOption = KKLibrary.Option.BEST,
            next = nextCursor,
            limit = 20
        )
        when (result) {
            is Result.Success -> {
                allShows += result.data.data.shows.orEmpty()
                nextCursor = result.data.next
            }
            is Result.Error -> break
        }
    } while (nextCursor != null)

    return allShows
}
```

## Adding, Updating, Removing & Clearing Entries

```kotlin
// Add or change status (automatically chunked in batches of 25)
kurozoraKit.user().addToLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    libraryStatus = KKLibrary.Status.PLANNING,
    modelIDs = listOf("1", "2")
)

// Passing KKLibrary.Status.NONE delegates to removeFromMyLibrary()
kurozoraKit.user().addToLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    libraryStatus = KKLibrary.Status.NONE,
    modelIDs = listOf("1")
)

// Update rewatch count or hidden visibility
kurozoraKit.user().updateMyLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    modelIDs = listOf("1"),
    rewatchCount = 3,
    isHidden = false
)

// Remove items explicitly
kurozoraKit.user().removeFromMyLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    modelIDs = listOf("1", "2")
)

// Clear an entire library category (requires account password)
kurozoraKit.user().clearMyLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    password = "user-password"
)
```

::: danger Irreversible Operation
`clearMyLibrary()` permanently deletes every entry for that media kind. Always require explicit user confirmation before invoking it.
:::

## Importing from External Services (MAL & Kitsu)

`LibraryImport.Service` supports `MAL` and `KITSU`, and `LibraryImport.Behavior` supports `OVERWRITE` and `MERGE`:

```kotlin
@Serializable
data class LibraryImport(var message: String?) {
    enum class Service(val value: Int) { MAL(0), KITSU(1) }
    enum class Behavior(val value: Int) { OVERWRITE(0), MERGE(1) }
}
```

```kotlin
val xmlBytes = File("myanimelist_export.xml").readBytes()

kurozoraKit.user().importToLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    service = LibraryImport.Service.MAL,
    behavior = LibraryImport.Behavior.MERGE,
    xmlBytes = xmlBytes
).onSuccess { importResult ->
    println("Import status: ${importResult.message}")
}
```

## Favorites & Reminders

Both `updateMyFavorites()` and `updateReminderStatus()` accept an optional explicit boolean (`isFavorited` / `isReminded`). Omit it (`null`) to toggle the current state, or pass `true`/`false` to set it idempotently:

```kotlin
// Favorites
kurozoraKit.user().getMyFavorites(KKLibrary.Kind.SHOWS)
kurozoraKit.user().updateMyFavorites(
    libraryKind = KKLibrary.Kind.SHOWS,
    modelIDs = listOf("1"),
    isFavorited = true // optional; omit to toggle
)

// Reminders
kurozoraKit.user().getMyReminders(KKLibrary.Kind.SHOWS)
val reminderResult: Result<ReminderResponse> = kurozoraKit.user().updateReminderStatus(
    libraryKind = KKLibrary.Kind.SHOWS,
    modelIDs = listOf("1"),
    isReminded = true // optional; omit to toggle
)

// Export reminders as an iCal (.ics) file
kurozoraKit.user().downloadMyReminders().onSuccess { bytes ->
    File("reminders.ics").writeBytes(bytes)
}
```

## Up Next & Watched Episodes

```kotlin
// Fetch the user's "Up Next" unwatched episodes across tracked shows
val upNext = kurozoraKit.user().getMyUpNextEpisodes(limit = 25)

// Or scope to a single show
val showUpNext = kurozoraKit.user().getMyUpNextEpisodes(modelId = "1", limit = 25)

// Fetch watched episodes (all or scoped to a single show)
val watched = kurozoraKit.user().getMyWatchedEpisodes(modelId = "1", limit = 25)
```

## Delta Library Sync & Personal Notes <Badge type="tip" text="Next / master" />

Available on `master` (post-2.0.0):

### Delta Sync (`syncMyLibrary`)

Efficiently synchronize an app-layer offline database (such as Room) using per-stream cursors (`entries`, `shows`, `literatures`, `games`):

```kotlin
val syncResult = kurozoraKit.user().syncMyLibrary(
    since = savedCursors, // Map<String, LibrarySyncCursor>? (null for initial full sync)
    streams = listOf("entries", "shows"),
    limit = 500
)

syncResult.onSuccess { response ->
    val entries = response.data.relationships.entries
    val trackables = response.data.relationships.trackables
    val episodes = response.data.relationships.episodes
    val nextCursors = response.data.attributes.streams
        .mapNotNull { (stream, state) -> state.nextSince?.let { stream to it } }
        .toMap()
    // Persist entries & nextCursors in your local database
}
```

### Personal Notes (`setMyNote` & `getUserNotes`)

```kotlin
// Save or update a personal note (pass null or "" to clear)
kurozoraKit.user().setMyNote(
    kind = ReviewKind.show,
    modelId = "1",
    body = "Stopped at episode 1085 — resume during holiday."
)

// Batch-fetch notes overlay (automatically chunked in batches of 50)
val notesOverlay = kurozoraKit.user().getUserNotes(
    userId = "1001",
    kind = ReviewKind.show,
    ids = listOf("1", "2", "3")
)
```

## Next Steps

- [Making API Calls](/sdk-kotlin/api-calls) — Complete repository reference
- [Authentication](/sdk-kotlin/authentication) — Session management and `TokenProvider`
- [Migration Guide (v1.x → v2.0)](/sdk-kotlin/migration-v2) — App-layer caching patterns after `:store` removal
