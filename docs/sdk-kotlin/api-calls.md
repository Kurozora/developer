---
description: Complete API calls guide for KurozoraKit v2.0.0 across all 27 repositories (29 on master) — catalog hydration, staff, charts, parental guides, reviews, pagination, and relationships.
---

# Making API Calls with KurozoraKit

This guide covers every API interaction pattern in KurozoraKit v2.0.0 across all **27 repositories** (plus the **2 additional repositories** and real-time client on `master`).

## Initialization

Build a single `KurozoraKit` instance via the builder:

```kotlin
import kurozorakit.core.KurozoraApi
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.logging.LogLevel

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .apiEndpoint(KurozoraApi.V1.baseUrl) // default
    .platform(MyPlatform)
    .userAgent(userAgent)
    .tokenProvider(MyTokenProvider())
    .logLevel(LogLevel.DEBUG)
    .maxRetries(3)
    .build()
```

## `Result<T>` — The Universal Response Wrapper

Every repository method is a `suspend` function returning `Result<T>`:

| Variant | Meaning |
|---------|---------|
| `Result.Success<T>` | Operation succeeded; `.data` holds `T` |
| `Result.Error` | Operation failed; `.error` is one of 9 `KurozoraError` subtypes |

```kotlin
when (val result = kurozoraKit.show().getShow("1")) {
    is Result.Success -> {
        val show = result.data.data.first()
        println(show.attributes.title)
    }
    is Result.Error -> {
        println("Error: ${result.error.message}")
    }
}
```

Convenience helpers:

```kotlin
result.getOrNull()       // T? — null on error
result.errorOrNull()     // KurozoraError? — null on success
result.onSuccess { ... } // Side effect on success
result.onError { ... }   // Side effect on error
result.map { ... }       // Transform successful payload
```

## Repository Accessors Overview

KurozoraKit v2.0.0 exposes **27 repositories** (29 on `master`, plus `webSocket()`):

| Accessor | Return Type | Version | Description |
|----------|-------------|---------|-------------|
| `kurozoraKit.show()` | `ShowRepository` | v2.0.0 | Anime / TV shows, trailers, museum, external ID mappings |
| `kurozoraKit.literature()` | `LiteratureRepository` | v2.0.0 | Manga, light novels, webtoons, adapted, gallery, museum |
| `kurozoraKit.game()` | `GameRepository` | v2.0.0 | Video games, adapted, trailers, museum, songs |
| `kurozoraKit.character()` | `CharacterRepository` | v2.0.0 | Fictional characters |
| `kurozoraKit.people()` | `PersonRepository` | v2.0.0 | Voice actors, authors, staff, relationships |
| `kurozoraKit.studio()` | `StudioRepository` | v2.0.0 | Production studios and publishers |
| `kurozoraKit.episode()` | `EpisodeRepository` | v2.0.0 | Individual episodes and watch status |
| `kurozoraKit.season()` | `SeasonRepository` | v2.0.0 | Show seasons and episode lists |
| `kurozoraKit.song()` | `SongRepository` | v2.0.0 | OSTs, OPs, EDs, lyrics |
| `kurozoraKit.cast()` | `CastRepository` | v2.0.0 | Unified cast lookups |
| `kurozoraKit.charts()` | `ChartsRepository` | v2.0.0 | Ranked charts across 8 catalog types |
| `kurozoraKit.genre()` | `GenreRepository` | v2.0.0 | Genre listings and details |
| `kurozoraKit.theme()` | `ThemeRepository` | v2.0.0 | Catalog theme listings and details |
| `kurozoraKit.themeStore()` | `ThemeStoreRepository` | v2.0.0 | App theme marketplace and binary downloads |
| `kurozoraKit.kurozoraStore()` | `StoreRepository` | v2.0.0 | In-app purchase receipt verification |
| `kurozoraKit.explore()` | `ExploreRepository` | v2.0.0 | Curated discovery categories |
| `kurozoraKit.search()` | `SearchRepository` | v2.0.0 | Global & library search and suggestions |
| `kurozoraKit.feed()` | `FeedRepository` | v2.0.0 | Social feed, replies, quotes, re-shares, reporting |
| `kurozoraKit.schedule()` | `ScheduleRepository` | v2.0.0 | Broadcast schedules |
| `kurozoraKit.airSeason()` | `AirSeasonRepository` | v2.0.0 | Seasonal anime/manga/game lineups |
| `kurozoraKit.parentalGuide()` | `ParentalGuideRepository` | v2.0.0 | Content advisories CRUD, voting, reporting |
| `kurozoraKit.review()` | `ReviewRepository` | v2.0.0 | Reviews, revisions, rating categories, votes, reports, elevation, deletion |
| `kurozoraKit.image()` | `ImageRepository` | v2.0.0 | Random catalog images |
| `kurozoraKit.misc()` | `MiscRepository` | v2.0.0 | App info, remote settings, players, providers, languages |
| `kurozoraKit.legal()` | `LegalRepository` | v2.0.0 | Privacy policy and terms of use |
| `kurozoraKit.user()` | `UserRepository` | v2.0.0 | Profile, library, favorites, reminders, notifications, sessions, settings, digest, recaps, episodes |
| `kurozoraKit.auth()` | `AuthRepository` | v2.0.0 | Sign-up, sign-in, 2FA, Apple Sign-In, public user profiles/follows/blocks |
| `kurozoraKit.kotodama()` | `KotodamaRepository` | <Badge type="tip" text="Next / master" /> | Kotodama daily/unlimited/archive/versus word puzzle minigame |
| `kurozoraKit.leaderboard()` | `LeaderboardRepository` | <Badge type="tip" text="Next / master" /> | Community reputation leaderboard |
| `kurozoraKit.webSocket()` | `KKWebSocket` | <Badge type="tip" text="Next / master" /> | Real-time Laravel Reverb / Pusher v7 notifications & presence |

## Shows (Anime)

### List, Filter & Hydrate Shows

```kotlin
// List lightweight show identities
val idResult = kurozoraKit.show().getShows(limit = 25)
idResult.onSuccess { response ->
    val ids = response.data.map { it.id } // List<ShowIdentity>
    val nextCursor = response.next        // null on last page
}

// Filtered list
val filter = ShowFilter(status = FilterValue(include = "1,2"))
val filtered = kurozoraKit.show().getShows(filter = filter)

// Batch-hydrate full Show details by IDs
val hydrated = kurozoraKit.show().getShows(
    ids = listOf("1", "2", "3"),
    relationships = listOf("cast", "studios")
)
```

### Single Show & v2.0.0 Discovery Endpoints

```kotlin
// Single show details
kurozoraKit.show().getShow("42", relationships = listOf("seasons", "studios"))

// Upcoming shows
kurozoraKit.show().getUpcomingShows(limit = 20)

// Trailers, Museum, External ID Mappings (v2.0.0)
kurozoraKit.show().getShowTrailers(limit = 25)
kurozoraKit.show().getShowMuseum(limit = 25)
kurozoraKit.show().getShowMuseumYear(year = 2024, limit = 25)
kurozoraKit.show().getShowMapping(malId = 52991) // or anilistId, kitsuId, anidbId, tvdbId, imdbId

// Videos, Languages, Editorial (v2.0.0)
kurozoraKit.show().getShowVideos("42")
kurozoraKit.show().getShowLanguages("42")
kurozoraKit.show().getShowEditorial("42")
```

### Cast, Staff, Characters, People, Seasons, Songs, Studios & Reviews

::: warning Breaking Change in v2.0.0
`getShowStaff`, `getLiteratureStaff`, and `getGameStaff` now return `Result<StaffResponse>` containing full `Staff` objects directly (not `StaffIdentityResponse`).
:::

```kotlin
kurozoraKit.show().getShowCast("42")         // Result<CastIdentityResponse>
kurozoraKit.show().getShowStaff("42")        // Result<StaffResponse>
kurozoraKit.show().getShowCharacters("42")   // Result<CharacterIdentityResponse>
kurozoraKit.show().getShowPeople("42")       // Result<PersonIdentityResponse>
kurozoraKit.show().getShowSeasons("42")      // Result<SeasonIdentityResponse>
kurozoraKit.show().getShowSongs("42")        // Result<ShowSongResponse>
kurozoraKit.show().getShowStudios("42")      // Result<StudioResponse>
kurozoraKit.show().getShowReviews("42")      // Result<ReviewResponse>
```

### Related Media & Rating

```kotlin
kurozoraKit.show().getRelatedShows("42")         // Result<RelatedShowResponse>
kurozoraKit.show().getRelatedLiteratures("42")   // Result<RelatedLiteratureResponse>
kurozoraKit.show().getRelatedGames("42")         // Result<RelatedGameResponse>
kurozoraKit.show().getMoreByStudio("42")         // Result<ShowIdentityResponse>

// Rate a show (with optional recommendation, spoiler flag, and master categoryScores)
kurozoraKit.show().rateShow(
    showId = "42",
    rating = 4.5,
    review = "Phenomenal storytelling!",
    recommendation = ReviewRecommendation.recommended,
    isSpoiler = false,
    // categoryScores = listOf(RatingCategoryScoreInput(categoryId = "rc-1", score = 5.0)) // Next / master
)

// Delete rating
kurozoraKit.show().deleteShowRating("42")
```

## Literature (Manga / Light Novels)

```kotlin
kurozoraKit.literature().getLiteratures(limit = 20, filter = literatureFilter)
kurozoraKit.literature().getLiteratures(ids = listOf("101", "102"))
kurozoraKit.literature().getLiterature("101", relationships = listOf("studios", "staff"))
kurozoraKit.literature().getUpcomingLiteratures()
kurozoraKit.literature().getAdaptedLiteratures()
kurozoraKit.literature().getLiteratureMuseum()
kurozoraKit.literature().getLiteratureMuseumYear(2024)
kurozoraKit.literature().getLiteratureGallery("101")
kurozoraKit.literature().getLiteratureLanguages("101")
kurozoraKit.literature().getLiteratureEditorial("101")

kurozoraKit.literature().getLiteratureCast("101")       // Result<CastIdentityResponse>
kurozoraKit.literature().getLiteratureStaff("101")      // Result<StaffResponse>
kurozoraKit.literature().getLiteratureCharacters("101") // Result<CharacterIdentityResponse>
kurozoraKit.literature().getLiteraturePeople("101")     // Result<PersonIdentityResponse>
kurozoraKit.literature().getLiteratureReviews("101")    // Result<ReviewResponse>
kurozoraKit.literature().getLiteratureStudios("101")    // Result<StudioResponse>
kurozoraKit.literature().getMoreByStudio("101")

kurozoraKit.literature().getRelatedShows("101")
kurozoraKit.literature().getRelatedLiteratures("101")
kurozoraKit.literature().getRelatedGames("101")

kurozoraKit.literature().rateLiterature(
    literatureId = "101",
    rating = 5.0,
    review = "A masterpiece.",
    recommendation = ReviewRecommendation.recommended,
    isSpoiler = false,
)
kurozoraKit.literature().deleteLiteratureRating("101")
```

## Games

```kotlin
kurozoraKit.game().getGames(limit = 20, filter = gameFilter)
kurozoraKit.game().getGames(ids = listOf("201", "202"))
kurozoraKit.game().getGame("201", relationships = listOf("studios", "staff"))
kurozoraKit.game().getUpcomingGames()
kurozoraKit.game().getAdaptedGames()
kurozoraKit.game().getGameTrailers()
kurozoraKit.game().getGameMuseum()
kurozoraKit.game().getGameMuseumYear(2024)
kurozoraKit.game().getGameSongs("201")
kurozoraKit.game().getGameLanguages("201")
kurozoraKit.game().getGameEditorial("201")

kurozoraKit.game().getGameCast("201")       // Result<CastIdentityResponse>
kurozoraKit.game().getGameStaff("201")      // Result<StaffResponse>
kurozoraKit.game().getGameCharacters("201") // Result<CharacterIdentityResponse>
kurozoraKit.game().getGameReviews("201")    // Result<ReviewResponse>
kurozoraKit.game().getGameStudios("201")    // Result<StudioResponse>
kurozoraKit.game().getMoreByStudio("201")

kurozoraKit.game().getRelatedShows("201")
kurozoraKit.game().getRelatedLiteratures("201")
kurozoraKit.game().getRelatedGames("201")

kurozoraKit.game().rateGame(
    gameId = "201",
    rating = 4.5,
    review = "Incredible soundtrack and combat.",
    recommendation = ReviewRecommendation.recommended,
    isSpoiler = false,
)
kurozoraKit.game().deleteGameRating("201")
```

## Charts & Parental Guide

See the dedicated [Charts & Parental Guide](/sdk-kotlin/charts-parental-guide) guide for full workflows.

```kotlin
// Ranked charts (8 catalog types)
kurozoraKit.charts().getChartsAnime(limit = 25)
kurozoraKit.charts().getChartsManga(limit = 25)
kurozoraKit.charts().getChartsGames(limit = 25)
kurozoraKit.charts().getChartsEpisodes(limit = 25)
kurozoraKit.charts().getChartsSongs(limit = 25)
kurozoraKit.charts().getChartsCharacters(limit = 25)
kurozoraKit.charts().getChartsPeople(limit = 25)
kurozoraKit.charts().getChartsStudios(limit = 25)

// Parental guide
kurozoraKit.parentalGuide().getShowParentalGuide("42")
kurozoraKit.parentalGuide().submitShowEntry("42", entryRequest)
kurozoraKit.parentalGuide().updateEntry("entryId", entryRequest)
kurozoraKit.parentalGuide().deleteEntry("entryId")
kurozoraKit.parentalGuide().voteEntry("entryId", vote = true)
kurozoraKit.parentalGuide().reportEntry("entryId", ParentalGuideReportReason.inaccurate)
```

## Reviews (7 Methods)

```kotlin
kurozoraKit.review().getReview("reviewId")
kurozoraKit.review().getReviewRevisions("reviewId", limit = 20)
kurozoraKit.review().getRatingCategories(kind = ReviewKind.show, modelId = "42")
kurozoraKit.review().voteReview("reviewId", isHelpful = true) // true, false, or null to clear
kurozoraKit.review().reportReview("reviewId", ReportReason.SPAM, details = "Bot post")
kurozoraKit.review().elevateReview("reviewId")
kurozoraKit.review().deleteReview("reviewId")
```

## Characters, People, Studios, Episodes, Seasons, Songs & Cast

```kotlin
// Characters
kurozoraKit.character().getCharacters(limit = 20, filter = characterFilter)
kurozoraKit.character().getCharacter("301", relationships = listOf("people"))
kurozoraKit.character().getCharacterPeople("301")
kurozoraKit.character().getCharacterShows("301")
kurozoraKit.character().getCharacterLiteratures("301")
kurozoraKit.character().getCharacterGames("301")
kurozoraKit.character().getCharacterReviews("301")
kurozoraKit.character().rateCharacter("301", rating = 4.5)
kurozoraKit.character().deleteCharacterRating("301")

// People
kurozoraKit.people().getPeople(limit = 20, filter = personFilter)
kurozoraKit.people().getPerson("401")
kurozoraKit.people().getPersonShows("401")
kurozoraKit.people().getPersonGames("401")
kurozoraKit.people().getPersonLiteratures("401")
kurozoraKit.people().getPersonCharacters("401")
kurozoraKit.people().getPersonReviews("401")
kurozoraKit.people().ratePerson("401", rating = 5.0)

// Studios
kurozoraKit.studio().getStudios(limit = 20, filter = studioFilter)
kurozoraKit.studio().getStudio("501")
kurozoraKit.studio().getStudioShows("501")
kurozoraKit.studio().getStudioLiteratures("501")
kurozoraKit.studio().getStudioGames("501")
kurozoraKit.studio().getStudioReviews("501")
kurozoraKit.studio().rateStudio("501", rating = 4.0)

// Episodes & Seasons
kurozoraKit.episode().getEpisode("100", relationships = listOf("show"))
kurozoraKit.episode().getEpisodeSuggestions("100", limit = 10)
kurozoraKit.episode().updateEpisodeWatchStatus("100")
kurozoraKit.episode().rateEpisode("100", rating = 4.5)
kurozoraKit.episode().getEpisodeReviews("100")

kurozoraKit.season().getDetails("10")
kurozoraKit.season().getEpisodes("10", hideFillers = true)
kurozoraKit.season().updateWatchStatus("10")

// Songs & Cast
kurozoraKit.song().getSongs(limit = 20, filter = songFilter)
kurozoraKit.song().getSong("601")
kurozoraKit.song().getSongShows("601")
kurozoraKit.song().getSongGames("601")
kurozoraKit.song().getSongReviews("601")
kurozoraKit.song().rateSong("601", rating = 5.0)

kurozoraKit.cast().getCast("701")
kurozoraKit.cast().getShowCast("42")
kurozoraKit.cast().getLiteratureCast("101")
kurozoraKit.cast().getGameCast("201")
```

## Genres & Themes

Both repositories return typed response envelopes (`GenreResponse` / `ThemeResponse`):

```kotlin
kurozoraKit.genre().getGenres()                 // Result<GenreResponse>
kurozoraKit.genre().getGenres(listOf("1", "2")) // Result<GenreResponse>
kurozoraKit.genre().getGenre("1")               // Result<GenreResponse>

kurozoraKit.theme().getThemes()                 // Result<ThemeResponse>
kurozoraKit.theme().getThemes(listOf("1", "2")) // Result<ThemeResponse>
kurozoraKit.theme().getTheme("1")               // Result<ThemeResponse>
```

## Search

See [Search & Filtering](/sdk-kotlin/search) for complete filter references.

```kotlin
kurozoraKit.search().search(
    scope = KKSearchScope.kurozora,
    types = listOf(KKSearchType.shows, KKSearchType.characters),
    query = "Attack on Titan",
    limit = 20
)

kurozoraKit.search().getSearchSuggestions(
    scope = KKSearchScope.kurozora,
    types = listOf(KKSearchType.shows),
    query = "Attack"
) // Result<SearchSuggesitonsResponse> -> data: List<String>
```

## Auth & User

See [Authentication](/sdk-kotlin/authentication) and [Library Management](/sdk-kotlin/library) for detailed guides.

```kotlin
// Auth
kurozoraKit.auth().signUp("username", "email@example.com", "s3cret") // auto-signs in!
kurozoraKit.auth().signIn("email@example.com", "s3cret")
kurozoraKit.auth().submitTwoFactorChallenge(challengeToken = token, otp = "123456")
kurozoraKit.auth().getUsers(listOf("1001", "1002"))
kurozoraKit.auth().getUserProfile("1001")

// Authenticated User (Profile, Settings, Digest, Episodes, Library, Notifications)
kurozoraKit.user().getMyProfile()
kurozoraKit.user().getUsers(listOf("1001", "1002"))
kurozoraKit.user().getMySettings()
kurozoraKit.user().updateMySettings(scrobbleThreshold = 85, discordRichPresenceEnabled = true)
kurozoraKit.user().getMyDigest()
kurozoraKit.user().getMyDigestSection(WeeklyDigestSectionType.UP_NEXT)
kurozoraKit.user().getMyUpNextEpisodes(limit = 25)
kurozoraKit.user().getMyWatchedEpisodes(modelId = "1", limit = 25)
kurozoraKit.user().getMyBlockedList()
kurozoraKit.user().getMyAchievements()
kurozoraKit.user().getMyRecaps()
kurozoraKit.user().getMyRecapDetails(year = "2025", month = "12")
kurozoraKit.user().getMyRecapStats(year = "2025", month = "12")
kurozoraKit.user().deleteMyNotifications(listOf("n1", "n2"))
kurozoraKit.user().importToLibrary(
    libraryKind = KKLibrary.Kind.SHOWS,
    service = LibraryImport.Service.MAL,
    behavior = LibraryImport.Behavior.MERGE,
    xmlBytes = fileBytes
)
```

## Feed

See [Feed & Social](/sdk-kotlin/feed) for the complete social guide.

```kotlin
kurozoraKit.feed().getHomeFeed()
kurozoraKit.feed().getExploreFeed()
kurozoraKit.feed().postFeedMessage(FeedMessageRequest(content = "Hello Kurozora!"))
kurozoraKit.feed().getFeedMessage("messageId")
kurozoraKit.feed().getFeedMessageReplies("messageId")
kurozoraKit.feed().getFeedMessageQuotes("messageId")
kurozoraKit.feed().getFeedMessageReShares("messageId")
kurozoraKit.feed().heartFeedMessage("messageId")
kurozoraKit.feed().pinFeedMessage("messageId")
kurozoraKit.feed().updateFeedMessage("messageId", update)
kurozoraKit.feed().reportFeedMessage("messageId", ReportReason.SPAM, details = "Spam link")
kurozoraKit.feed().deleteFeedMessage("messageId")
```

## Explore, Schedule, Air Seasons, Misc, Legal, Image & Store

```kotlin
// Explore, Schedule, Air Seasons
kurozoraKit.explore().getExplore()
kurozoraKit.schedule().getSchedule(type = KKScheduleType.ANIME, date = "2025-01-16")
kurozoraKit.airSeason().getAnimeSeason(year = "2025", season = SeasonOfYear.WINTER)

// Misc, Legal, Image, Store, Theme Store
kurozoraKit.misc().getAppInfo()      // Result<MetaResponse>
kurozoraKit.misc().getSettings()     // Result<SettingsResponse>
kurozoraKit.misc().getPlayers()      // Result<PlayerResponse>
kurozoraKit.misc().getProviders()    // Result<ProviderResponse>
kurozoraKit.misc().getLanguages()    // Result<LanguageResponse>
kurozoraKit.legal().getPrivacyPolicy()
kurozoraKit.legal().getTermsOfUse()
kurozoraKit.image().getRandomImages(kind = MediaKind.SHOWS, collection = MediaCollection.POSTER, limit = 5)
kurozoraKit.kurozoraStore().verifyReceipt("receipt-data")
kurozoraKit.themeStore().getAppThemes()
```

## Post-2.0.0 Additions <Badge type="tip" text="Next / master" />

Available on `master` (not yet in Maven Central `2.0.0`):

```kotlin
// Kotodama word puzzle minigame (12 methods)
kurozoraKit.kotodama().getDaily()
kurozoraKit.kotodama().startUnlimited(guestToken = guestId)
kurozoraKit.kotodama().submitGuess(gameId = "g1", guess = "luffy")
kurozoraKit.kotodama().getDailyLeaderboard(limit = 25)
kurozoraKit.kotodama().getStreakLeaderboard(limit = 25)
kurozoraKit.kotodama().getMyStats()

// Community reputation leaderboard
kurozoraKit.leaderboard().getReputationLeaderboard(limit = 25)

// Delta library sync, notes, watched overlays, and timeout moderation
kurozoraKit.user().syncMyLibrary(since = savedCursors, limit = 500)
kurozoraKit.user().setMyNote(kind = ReviewKind.show, modelId = "1", body = "Rewatch soon")
kurozoraKit.user().getUserNotes(userId = "1001", kind = ReviewKind.show, ids = listOf("1", "2"))
kurozoraKit.user().getUserWatchedEpisodes(userId = "1001", episodeIds = listOf("100", "101"))

// Real-time WebSocket client
val ws = kurozoraKit.webSocket()
ws.connect(userId = "1001")
```

## Pagination Pattern

All cursor-paginated endpoints expose a top-level `next: String?`:

```kotlin
val allIdentities = mutableListOf<ShowIdentity>()
var nextCursor: String? = null

do {
    val result = kurozoraKit.show().getShows(next = nextCursor, limit = 20)
    when (result) {
        is Result.Success -> {
            allIdentities += result.data.data
            nextCursor = result.data.next
        }
        is Result.Error -> {
            println("Pagination stopped: ${result.error.message}")
            break
        }
    }
} while (nextCursor != null)
```

::: important Cursor Parameters
When `next` is non-null, initial filter and query parameters are not re-sent — the API embeds all query context inside the `next` cursor URL.
:::

## End-to-End Examples

### Paginated Library with Sort

```kotlin
data class LibraryUiState(
    val shows: List<Show> = emptyList(),
    val nextCursor: String? = null,
    val isLoading: Boolean = false,
    val error: String? = null
)

fun loadLibrary(next: String? = null) {
    viewModelScope.launch {
        _uiState.update { it.copy(isLoading = true) }

        kurozoraKit.user().getMyLibrary(
            libraryKind = KKLibrary.Kind.SHOWS,
            libraryStatus = KKLibrary.Status.INPROGRESS,
            sortType = KKLibrary.SortType.RATING,
            sortOption = KKLibrary.Option.BEST,
            next = next,
            limit = 20
        ).onSuccess { response ->
            _uiState.update { state ->
                state.copy(
                    shows = state.shows + response.data.shows.orEmpty(),
                    nextCursor = response.next,
                    isLoading = false,
                    error = null
                )
            }
        }.onError { err ->
            _uiState.update { it.copy(isLoading = false, error = err.message) }
        }
    }
}
```

### Cross-Media Discovery

```kotlin
viewModelScope.launch {
    val show = kurozoraKit.show().getShow("42").getOrNull()?.data?.firstOrNull() ?: return@launch
    val relatedManga = kurozoraKit.show().getRelatedLiteratures("42").getOrNull()
    val mangaTitles = relatedManga?.data?.map { it.literature.attributes.title }.orEmpty()
    val moreByStudio = kurozoraKit.show().getMoreByStudio("42").getOrNull()

    _uiState.value = ShowDiscoveryState(
        showTitle = show.attributes.title,
        mangaTitles = mangaTitles,
        moreByStudioIds = moreByStudio?.data.orEmpty()
    )
}
```

## Next Steps

- [Search & Filtering](/sdk-kotlin/search) — Multi-category search and filter builders
- [Library Management](/sdk-kotlin/library) — Managing libraries, favorites, reminders, and imports
- [Charts & Parental Guide](/sdk-kotlin/charts-parental-guide) — Ranked charts and content advisories
- [Real-Time WebSockets](/sdk-kotlin/realtime) — Live notifications and presence (<Badge type="tip" text="Next / master" />)
