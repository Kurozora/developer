---
description: Fetch ranked Kurozora Charts across 8 catalog types and manage Parental Guide content advisories (read, submit, edit, delete, vote, report) in KurozoraKit v2.0.0.
---

# Charts & Parental Guide

KurozoraKit v2.0.0 introduces two dedicated catalog and community safety repositories: `ChartsRepository` (`kit.charts()`) and `ParentalGuideRepository` (`kit.parentalGuide()`).

## Charts (`kit.charts()`)

`ChartsRepository` wraps all 8 ranked `/v1/charts/{chart}` endpoints with cursor-based pagination (`next: String? = null`, `limit: Int = 25`).

### Available Chart Endpoints

| Method | Endpoint | Return Type |
|--------|----------|-------------|
| `getChartsAnime(next, limit)` | `GET /charts/anime` | `Result<ShowIdentityResponse>` |
| `getChartsManga(next, limit)` | `GET /charts/manga` | `Result<LiteratureIdentityResponse>` |
| `getChartsGames(next, limit)` | `GET /charts/games` | `Result<GameIdentityResponse>` |
| `getChartsEpisodes(next, limit)` | `GET /charts/episodes` | `Result<EpisodeIdentityResponse>` |
| `getChartsSongs(next, limit)` | `GET /charts/songs` | `Result<SongIdentityResponse>` |
| `getChartsCharacters(next, limit)` | `GET /charts/characters` | `Result<CharacterIdentityResponse>` |
| `getChartsPeople(next, limit)` | `GET /charts/people` | `Result<PersonIdentityResponse>` |
| `getChartsStudios(next, limit)` | `GET /charts/studios` | `Result<StudioIdentityResponse>` |

### Fetching & Hydrating Top Charts

Chart endpoints return ranked identity lists in chart order. Batch-hydrate the IDs through the corresponding catalog repository (preserving chart rank by indexing the hydrated response by ID):

```kotlin
import kurozorakit.data.models.show.Show
import kurozorakit.shared.Result

suspend fun loadTopAnimeChart(limit: Int = 25): Result<List<Show>> {
    val chartResult = kurozoraKit.charts().getChartsAnime(limit = limit)
    val identities = when (chartResult) {
        is Result.Success -> chartResult.data.data
        is Result.Error -> return chartResult
    }

    if (identities.isEmpty()) return Result.Success(emptyList())

    val ids = identities.map { it.id }
    return kurozoraKit.show().getShows(ids = ids).map { response ->
        val byId = response.data.associateBy { it.id }
        ids.mapNotNull { byId[it] } // Preserve exact chart ranking
    }
}
```

### Paginating Charts

```kotlin
var nextCursor: String? = null

suspend fun loadNextMangaChartPage(): List<String> {
    val result = kurozoraKit.charts().getChartsManga(next = nextCursor, limit = 25)
    return when (result) {
        is Result.Success -> {
            nextCursor = result.data.next
            result.data.data.map { it.id }
        }
        is Result.Error -> emptyList()
    }
}
```

---

## Parental Guide (`kit.parentalGuide()`)

`ParentalGuideRepository` provides full read, submission, edit, deletion, helpfulness voting, and moderation reporting for community content advisories across Shows, Literatures, and Games.

### Repository Methods

| Method | Return Type | Description |
|--------|-------------|-------------|
| `getShowParentalGuide(showId)` | `Result<ParentalGuideResponse>` | Aggregated stats + entries for an anime/show |
| `getLiteratureParentalGuide(literatureId)` | `Result<ParentalGuideResponse>` | Aggregated stats + entries for manga/light novels |
| `getGameParentalGuide(gameId)` | `Result<ParentalGuideResponse>` | Aggregated stats + entries for a video game |
| `submitShowEntry(showId, request)` | `Result<ParentalGuideEntryResponse>` | Submit a new content advisory entry for a show |
| `submitLiteratureEntry(literatureId, request)` | `Result<ParentalGuideEntryResponse>` | Submit a new content advisory entry for literature |
| `submitGameEntry(gameId, request)` | `Result<ParentalGuideEntryResponse>` | Submit a new content advisory entry for a game |
| `updateEntry(entryId, request)` | `Result<ParentalGuideEntryResponse>` | Update an existing entry you authored |
| `deleteEntry(entryId)` | `Result<Unit>` | Delete an existing entry |
| `voteEntry(entryId, vote)` | `Result<ParentalGuideVoteUpdateResponse>` | Vote helpful (`true`), unhelpful (`false`), or clear (`null`) |
| `reportEntry(entryId, reason, details)` | `Result<Unit>` | Report an entry for moderation review |

### Enums & Request Model

```kotlin
// Categories (ParentalGuideCategory.rawValue)
ParentalGuideCategory.sexAndNudity                // 1 — supportsDepiction = true
ParentalGuideCategory.violenceAndGore             // 2 — supportsDepiction = true
ParentalGuideCategory.profanity                   // 3 — supportsDepiction = false
ParentalGuideCategory.alcoholDrugsAndSmoking      // 4 — supportsDepiction = false
ParentalGuideCategory.frighteningAndIntenseScenes // 5 — supportsDepiction = true

// Severity Ratings (ParentalGuideRating.rawValue)
ParentalGuideRating.none      // 0
ParentalGuideRating.mild      // 1
ParentalGuideRating.moderate  // 2
ParentalGuideRating.severe    // 3

// Frequency (ParentalGuideFrequency.rawValue)
ParentalGuideFrequency.brief       // 1
ParentalGuideFrequency.occasional  // 2
ParentalGuideFrequency.frequent    // 3

// Depiction (ParentalGuideDepiction.rawValue)
ParentalGuideDepiction.implied  // 1
ParentalGuideDepiction.shown    // 2
ParentalGuideDepiction.graphic  // 3

// Report Reasons (ParentalGuideReportReason)
ParentalGuideReportReason.inaccurate
ParentalGuideReportReason.spoiler
ParentalGuideReportReason.spam
ParentalGuideReportReason.inappropriate
ParentalGuideReportReason.other
```

Construct `ParentalGuideEntryRequest` using the enum `.rawValue` integers:

```kotlin
@Serializable
data class ParentalGuideEntryRequest(
    val category: Int,
    val rating: Int,
    val frequency: Int? = null,
    val depiction: Int? = null,
    val reason: String? = null,
    @SerialName("is_spoiler")
    val isSpoiler: Boolean = false
)
```

### Reading Parental Guide Stats & Entries

```kotlin
kurozoraKit.parentalGuide().getShowParentalGuide(showId = "3")
    .onSuccess { response ->
        val stats = response.data.stats       // ParentalGuideStats (per-category averages & distributions)
        val entries = response.data.entries   // List<ParentalGuideEntry>

        stats.categories.forEach { cat ->
            println("Average: ${cat.averageRating.displayName} (${cat.totalCount} votes)")
        }

        entries.forEach { entry ->
            val attrs = entry.attributes
            println("[${attrs.category.displayName}] ${attrs.rating.displayName}: ${attrs.reason}")
        }
    }
```

### Submitting & Updating an Entry

```kotlin
import kurozorakit.data.enums.ParentalGuideCategory
import kurozorakit.data.enums.ParentalGuideDepiction
import kurozorakit.data.enums.ParentalGuideFrequency
import kurozorakit.data.enums.ParentalGuideRating
import kurozorakit.data.models.parentalguide.request.ParentalGuideEntryRequest

val category = ParentalGuideCategory.violenceAndGore

val request = ParentalGuideEntryRequest(
    category = category.rawValue,
    rating = ParentalGuideRating.moderate.rawValue,
    frequency = ParentalGuideFrequency.occasional.rawValue,
    depiction = if (category.supportsDepiction) ParentalGuideDepiction.shown.rawValue else null,
    reason = "Action combat scenes with occasional blood.",
    isSpoiler = false
)

// Submit for a show (or submitLiteratureEntry / submitGameEntry)
kurozoraKit.parentalGuide().submitShowEntry(showId = "3", request = request)
    .onSuccess { response ->
        val created = response.data
        println("Created advisory ${created.id}")
    }

// Edit an existing entry
kurozoraKit.parentalGuide().updateEntry(entryId = "pg-1", request = request.copy(isSpoiler = true))
```

### Voting, Reporting & Deleting Entries

```kotlin
// Vote helpful (true), unhelpful (false), or clear existing vote (null)
kurozoraKit.parentalGuide().voteEntry(entryId = "pg-1", vote = true)
    .onSuccess { voteUpdate ->
        println("Updated vote: ${voteUpdate.data.isHelpful}")
    }

// Optimistically update an entry model in-place before the network call completes
entry.attributes.applyVote(newHelpfulness = true)

// Report an inaccurate or spoiler entry
kurozoraKit.parentalGuide().reportEntry(
    entryId = "pg-1",
    reason = ParentalGuideReportReason.spoiler,
    details = "Reveals season finale plot twist without spoiler flag."
)

// Delete your own entry
kurozoraKit.parentalGuide().deleteEntry(entryId = "pg-1")
```

## Next Steps

- [Making API Calls](/sdk-kotlin/api-calls) — Explore all 27+ repositories
- [Mock Mode](/sdk-kotlin/mock-mode) — Test charts and parental guide CRUD completely offline
