---
description: Complete endpoint reference for the Kurozora REST API v1.15.0 covering all 35 resource categories and 277 routes.
---

# Endpoints Reference

Complete reference for the Kurozora API **v1.15.0** (`/v1/*`), organized by resource category.

::: info Authentication Column
Every `/v1/*` endpoint (except the `/v1` index) requires `X-API-Key` and `X-Client-ID` (or a structured `User-Agent`). The **Auth** column below indicates user **Bearer token** requirements (`No`, `Optional`, `Yes`, or specialized auth such as `HTTP Basic`, `Yes (scrobble)`, `Yes (Pro/Sub)`, or `Yes (Mod/Admin)`).
:::

---

## Explore

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/explore` | Optional | Curated explore page with discovery categories |
| `GET` | `/explore/{exploreCategoryID}` | Optional | Specific explore category items (paginated) |

---

## Anime

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/anime` | Optional | Paginated anime index or batch `ids` lookup |
| `GET` | `/anime/mapping` | No | External ID mapping dataset for anime |
| `GET` | `/anime/upcoming` | Optional | Upcoming anime list |
| `GET` | `/anime/trailers` | Optional | Anime trailers feed |
| `GET` | `/anime/seasons` | Optional | Browse anime by release season and year |
| `GET` | `/anime/museum` | Optional | Anime museum archive overview |
| `GET` | `/anime/museum/{year}` | Optional | Anime museum archive for a specific year |
| `GET` | `/anime/{animeID}` | Optional | Anime details (with optional user library state) |
| `GET` | `/anime/{animeID}/cast` | No | Voice actor and cast list |
| `GET` | `/anime/{animeID}/characters` | No | Character appearances |
| `GET` | `/anime/{animeID}/editorial` | No | Editorial notes and write-up |
| `GET` | `/anime/{animeID}/videos` | No | Trailers and promotional videos |
| `GET` | `/anime/{animeID}/languages` | No | Available audio/subtitle languages |
| `GET` | `/anime/{animeID}/related-shows` | Optional | Related anime titles |
| `GET` | `/anime/{animeID}/related-literatures` | Optional | Related manga/literature titles |
| `GET` | `/anime/{animeID}/related-games` | Optional | Related game titles |
| `GET` | `/anime/{animeID}/seasons` | No | Season breakdown |
| `GET` | `/anime/{animeID}/songs` | Optional | Opening, ending, and soundtrack songs |
| `GET` | `/anime/{animeID}/staff` | No | Production staff credits |
| `GET` | `/anime/{animeID}/studios` | Optional | Production studios |
| `GET` | `/anime/{animeID}/more-by-studio` | Optional | Other anime from the same studio |
| `POST` | `/anime/{animeID}/rate` | Yes | Submit or update a rating/review |
| `DELETE` | `/anime/{animeID}/rate` | Yes | Delete your rating/review |
| `GET` | `/anime/{animeID}/reviews` | Optional | User reviews for the anime |
| `GET` | `/anime/{animeID}/parentalguide` | Optional | Parental guide stats and entries |
| `POST` | `/anime/{animeID}/parentalguide` | Yes | Submit a parental guide entry |

---

## Manga

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/manga` | Optional | Paginated manga/literature index or batch `ids` lookup |
| `GET` | `/manga/upcoming` | Optional | Upcoming manga list |
| `GET` | `/manga/adapted` | Optional | Adapted manga list |
| `GET` | `/manga/seasons` | Optional | Browse manga by release season and year |
| `GET` | `/manga/museum` | Optional | Manga museum archive overview |
| `GET` | `/manga/museum/{year}` | Optional | Manga museum archive for a specific year |
| `GET` | `/manga/{mangaID}` | Optional | Manga details (with optional user library state) |
| `GET` | `/manga/{mangaID}/cast` | No | Cast information |
| `GET` | `/manga/{mangaID}/characters` | No | Character appearances |
| `GET` | `/manga/{mangaID}/gallery` | No | Manga artwork gallery |
| `GET` | `/manga/{mangaID}/editorial` | No | Editorial notes and write-up |
| `GET` | `/manga/{mangaID}/languages` | No | Available publication languages |
| `GET` | `/manga/{mangaID}/related-shows` | Optional | Related anime titles |
| `GET` | `/manga/{mangaID}/related-literatures` | Optional | Related manga/literature titles |
| `GET` | `/manga/{mangaID}/related-games` | Optional | Related game titles |
| `GET` | `/manga/{mangaID}/staff` | No | Staff credits |
| `GET` | `/manga/{mangaID}/studios` | Optional | Publishers and studios |
| `GET` | `/manga/{mangaID}/more-by-studio` | Optional | Other titles from the same studio/publisher |
| `POST` | `/manga/{mangaID}/rate` | Yes | Submit or update a rating/review |
| `DELETE` | `/manga/{mangaID}/rate` | Yes | Delete your rating/review |
| `GET` | `/manga/{mangaID}/reviews` | Optional | User reviews for the manga |
| `GET` | `/manga/{mangaID}/parentalguide` | Optional | Parental guide stats and entries |
| `POST` | `/manga/{mangaID}/parentalguide` | Yes | Submit a parental guide entry |

---

## Games

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/games` | Optional | Paginated games index or batch `ids` lookup |
| `GET` | `/games/upcoming` | Optional | Upcoming game list |
| `GET` | `/games/adapted` | Optional | Adapted game list |
| `GET` | `/games/trailers` | Optional | Game trailers feed |
| `GET` | `/games/seasons` | Optional | Browse games by release season and year |
| `GET` | `/games/museum` | Optional | Games museum archive overview |
| `GET` | `/games/museum/{year}` | Optional | Games museum archive for a specific year |
| `GET` | `/games/{gameID}` | Optional | Game details (with optional user library state) |
| `GET` | `/games/{gameID}/cast` | No | Cast information |
| `GET` | `/games/{gameID}/characters` | No | Character appearances |
| `GET` | `/games/{gameID}/editorial` | No | Editorial notes and write-up |
| `GET` | `/games/{gameID}/languages` | No | Available game languages |
| `GET` | `/games/{gameID}/related-shows` | Optional | Related anime titles |
| `GET` | `/games/{gameID}/related-literatures` | Optional | Related manga/literature titles |
| `GET` | `/games/{gameID}/related-games` | Optional | Related game titles |
| `GET` | `/games/{gameID}/songs` | Optional | Game soundtrack songs |
| `GET` | `/games/{gameID}/staff` | No | Staff credits |
| `GET` | `/games/{gameID}/studios` | Optional | Developers and studios |
| `GET` | `/games/{gameID}/more-by-studio` | Optional | Other games from the same studio |
| `POST` | `/games/{gameID}/rate` | Yes | Submit or update a rating/review |
| `GET` | `/games/{gameID}/reviews` | Optional | User reviews for the game |
| `GET` | `/games/{gameID}/parentalguide` | Optional | Parental guide stats and entries |
| `POST` | `/games/{gameID}/parentalguide` | Yes | Submit a parental guide entry |

---

## Episodes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/episodes` | Optional | Batch lookup episodes by `ids` |
| `GET` | `/episodes/{episodeID}` | Optional | Episode details |
| `GET` | `/episodes/{episodeID}/suggestions` | Optional | Suggested next/related episodes |
| `POST` | `/episodes/{episodeID}/watched` | Yes | Toggle or mark episode as watched |
| `DELETE` | `/episodes/{episodeID}/watched` | Yes | Clear watched state for an episode |
| `POST` | `/episodes/{episodeID}/rate` | Yes | Rate or review an episode |
| `DELETE` | `/episodes/{episodeID}/rate` | Yes | Delete your episode rating/review |
| `GET` | `/episodes/{episodeID}/reviews` | Optional | Episode reviews |

---

## Seasons

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/seasons` | Optional | Batch lookup seasons by `ids` |
| `GET` | `/seasons/{seasonID}` | Optional | Season details |
| `GET` | `/seasons/{seasonID}/episodes` | Optional | Paginated episodes in a season |
| `POST` | `/seasons/{seasonID}/watched` | Yes | Mark all episodes in a season watched/unwatched |

---

## Characters

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/characters` | Optional | Paginated character index or batch `ids` lookup |
| `GET` | `/characters/{characterID}` | Optional | Character profile |
| `GET` | `/characters/{characterID}/gallery` | No | Character artwork gallery |
| `GET` | `/characters/{characterID}/people` | No | Voice actors and creators |
| `GET` | `/characters/{characterID}/anime` | Optional | Anime appearances |
| `GET` | `/characters/{characterID}/literatures` | Optional | Manga/literature appearances |
| `GET` | `/characters/{characterID}/games` | Optional | Game appearances |
| `POST` | `/characters/{characterID}/rate` | Yes | Rate or review a character |
| `DELETE` | `/characters/{characterID}/rate` | Yes | Delete your character rating/review |
| `GET` | `/characters/{characterID}/reviews` | Optional | Character reviews |

---

## People

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/people` | Optional | Paginated people index or batch `ids` lookup |
| `GET` | `/people/{personID}` | Optional | Person profile (voice actor, director, staff) |
| `GET` | `/people/{personID}/gallery` | No | Person image gallery |
| `GET` | `/people/{personID}/relationships` | No | Related people (family, collaborators, etc.) |
| `GET` | `/people/{personID}/anime` | Optional | Anime credits |
| `GET` | `/people/{personID}/literatures` | Optional | Manga/literature credits |
| `GET` | `/people/{personID}/games` | Optional | Game credits |
| `GET` | `/people/{personID}/characters` | No | Character portrayals |
| `POST` | `/people/{personID}/rate` | Yes | Rate or review a person |
| `DELETE` | `/people/{personID}/rate` | Yes | Delete your person rating/review |
| `GET` | `/people/{personID}/reviews` | Optional | Person reviews |

---

## Studios

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/studios` | Optional | Paginated studio index or batch `ids` lookup |
| `GET` | `/studios/{studioID}` | Optional | Studio details |
| `GET` | `/studios/{studioID}/predecessors` | Optional | Predecessor studios |
| `GET` | `/studios/{studioID}/successors` | Optional | Successor studios |
| `GET` | `/studios/{studioID}/anime` | Optional | Anime produced by the studio |
| `GET` | `/studios/{studioID}/literatures` | Optional | Manga/literature published by the studio |
| `GET` | `/studios/{studioID}/games` | Optional | Games developed/published by the studio |
| `POST` | `/studios/{studioID}/rate` | Yes | Rate or review a studio |
| `DELETE` | `/studios/{studioID}/rate` | Yes | Delete your studio rating/review |
| `GET` | `/studios/{studioID}/reviews` | Optional | Studio reviews |

---

## Songs

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/songs` | Optional | Paginated song index or batch `ids` lookup |
| `GET` | `/songs/{songID}` | Optional | Song details |
| `GET` | `/songs/{songID}/anime` | Optional | Anime featuring the song |
| `GET` | `/songs/{songID}/games` | Optional | Games featuring the song |
| `POST` | `/songs/{songID}/rate` | Yes | Rate or review a song |
| `DELETE` | `/songs/{songID}/rate` | Yes | Delete your song rating/review |
| `GET` | `/songs/{songID}/reviews` | Optional | Song reviews |
| `GET` | `/songs/{songID}/lyrics` | Optional | Song lyrics |
| `POST` | `/songs/{songID}/apple-music-id` | Yes (Admin) | Update Apple Music catalog ID for a song |

---

## Cast

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/cast/{castID}` | No | Show cast entry details (legacy alias) |
| `GET` | `/show-cast` | No | Batch lookup show cast entries |
| `GET` | `/show-cast/{castID}` | No | Show cast entry details |
| `GET` | `/literature-cast` | No | Batch lookup manga/literature cast entries |
| `GET` | `/literature-cast/{castID}` | No | Manga/literature cast entry details |
| `GET` | `/game-cast` | No | Batch lookup game cast entries |
| `GET` | `/game-cast/{castID}` | No | Game cast entry details |

---

## Charts

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/charts/{chart}` | Optional | Ranked chart (`anime`, `manga`, `games`, `episodes`, `songs`, `characters`, `people`, `studios`) |

---

## Search

Rate limited under the `api.search` bucket (60 requests/min). Accepts Base64-encoded JSON `filter` and `sort` query parameters.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/search` | Optional | Full-text search across content types (`kurozora` or `library` scope) |
| `GET` | `/search/suggestions` | Optional | Autocomplete search suggestions |

---

## Schedule

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/schedule` | Optional | Airing and release schedule |

---

## Feed

Rate limited under the `api.feed` bucket (120 requests/min).

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/feed/explore` | Optional | Public explore feed |
| `GET` | `/feed/home` | Yes | Authenticated personal timeline |
| `POST` | `/feed` | Yes | Create a new feed message, reply, quote, or re-share |
| `GET` | `/feed/messages/{messageID}` | Optional | Feed message details |
| `POST` | `/feed/messages/{messageID}/update` | Yes | Update your feed message |
| `GET` | `/feed/messages/{messageID}/replies` | Optional | Replies to a message |
| `GET` | `/feed/messages/{messageID}/quotes` | Optional | Quote re-shares of a message |
| `GET` | `/feed/messages/{messageID}/re-shares` | Optional | Re-shares of a message |
| `POST` | `/feed/messages/{messageID}/heart` | Yes | Heart or unheart a message |
| `POST` | `/feed/messages/{messageID}/report` | Yes | Report a feed message |
| `POST` | `/feed/messages/{messageID}/pin` | Yes | Pin or unpin your feed message |
| `POST` | `/feed/messages/{messageID}/delete` | Yes | Delete your feed message |

---

## Users

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/users` | Optional | Paginated user directory or batch `ids` lookup |
| `POST` | `/users` | No | Register a new user account (sends verification email) |
| `POST` | `/users/signin` | No | Sign in with email, password, and device metadata |
| `POST` | `/users/two-factor-challenge` | No | Complete a 2FA challenge with OTP or recovery code |
| `POST` | `/users/reset-password` | No | Request a password reset email |
| `POST` | `/users/siwa/signin` | No | Sign in with Apple |
| `POST` | `/users/siwa/update` | No | Update Sign in with Apple account info |
| `GET` | `/users/search/{slug}` | Optional | Search/lookup user by slug |
| `DELETE` | `/users/delete` | Yes | Permanently delete authenticated user account |
| `GET` | `/users/{userID}/profile` | Optional | User profile details |
| `GET` | `/users/{userID}/achievements` | Optional | User's earned achievements |
| `POST` | `/users/{userID}/block` | Yes | Block or unblock a user |
| `GET` | `/users/{userID}/timeout` | Yes (Mod/Admin) | View active moderation timeout for a user |
| `POST` | `/users/{userID}/timeout` | Yes (Mod/Admin) | Issue a moderation timeout for a user |
| `DELETE` | `/users/{userID}/timeout` | Yes (Mod/Admin) | Lift a moderation timeout for a user |
| `GET` | `/users/{userID}/library` | Optional | User's public library (`api.library` rate limit) |
| `GET` | `/users/{userID}/favorites` | Optional | User's favorites |
| `GET` | `/users/{userID}/feed-messages` | Optional | User's feed messages |
| `POST` | `/users/{userID}/follow` | Yes | Follow or unfollow a user |
| `GET` | `/users/{userID}/followers` | Optional | User's followers |
| `GET` | `/users/{userID}/following` | Optional | Accounts the user follows |
| `GET` | `/users/{userID}/reviews` | Optional | User's ratings and reviews (filterable/sortable) |
| `GET` | `/users/{userID}/notes` | Yes | Private user notes overlay |
| `GET` | `/users/{userID}/watched` | Yes | Watched episodes overlay |

---

## Me (Authenticated User)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/me` | Yes | Authenticated user profile |
| `POST` | `/me` | Yes | Update authenticated user profile |
| `GET` | `/me/settings` | Yes | Fetch account preferences and settings |
| `POST` | `/me/settings` | Yes | Update account preferences and settings |
| `GET` | `/me/achievements` | Yes | Authenticated user's achievements |
| `GET` | `/me/blocked` | Yes | Blocked users list |
| `GET` | `/me/followers` | Yes | My followers |
| `GET` | `/me/following` | Yes | Accounts I follow |
| `GET` | `/me/feed-messages` | Yes | My feed messages |
| `GET` | `/me/reviews` | Yes | My ratings and reviews |
| `GET` | `/me/digest` | Yes | Personalized digest overview |
| `GET` | `/me/digest/{section}` | Yes | Specific personalized digest section |
| `GET` | `/me/episodes/up-next` | Yes | Up-next episodes across watching anime |
| `GET` | `/me/episodes/watched` | Yes | Recently watched episodes |
| `GET` | `/me/library` | Yes | My library (`api.library` rate limit) |
| `POST` | `/me/library` | Yes | Add item(s) to library |
| `POST` | `/me/library/update` | Yes | Update library entry metadata/status |
| `POST` | `/me/library/delete` | Yes | Remove item(s) from library |
| `DELETE` | `/me/library/clear` | Yes | Clear entire library |
| `POST` | `/me/library/import` | Yes | Import library from file or external username |
| `POST` | `/me/library/sync` | Yes | Sync local library changes |
| `GET` | `/me/favorites` | Yes | My favorites |
| `POST` | `/me/favorites` | Yes | Add or remove favorites |
| `POST` | `/me/notes` | Yes | Create, update, or clear a private note |
| `GET` | `/me/reminders` | Yes | My airing reminders |
| `POST` | `/me/reminders` | Yes | Add or remove reminders |
| `GET` | `/me/reminders/download` | HTTP Basic | Download iCal (`.ics`) reminders calendar feed |
| `GET` | `/me/notifications` | Yes | Notification list |
| `GET` | `/me/notifications/{notificationUUID}` | Yes | Notification details |
| `POST` | `/me/notifications/update` | Yes | Mark notification(s) as read/unread |
| `POST` | `/me/notifications/delete` | Yes | Batch delete notifications |
| `POST` | `/me/notifications/{notificationUUID}/delete` | Yes | Delete a single notification |
| `GET` | `/me/sessions` | Yes | Active sessions |
| `POST` | `/me/sessions/delete` | Yes | Batch delete multiple sessions |
| `GET` | `/me/sessions/{sessionID}` | Yes | Session details |
| `POST` | `/me/sessions/{sessionID}/delete` | Yes | Revoke a single session |
| `GET` | `/me/access-tokens` | Yes | List personal access tokens |
| `POST` | `/me/access-tokens` | Yes | Issue a new scoped personal access token |
| `POST` | `/me/access-tokens/delete` | Yes | Batch delete access tokens |
| `GET` | `/me/access-tokens/{accessToken}` | Yes | Access token details |
| `POST` | `/me/access-tokens/{accessToken}/update` | Yes | Update an access token |
| `POST` | `/me/access-tokens/{accessToken}/delete` | Yes | Revoke a single access token |
| `GET` | `/me/recap` | Yes | Available Re:CAP periods |
| `GET` | `/me/recap/{year}` | Yes | Yearly Re:CAP summary |
| `GET` | `/me/recap/{year}/{month}` | Yes | Monthly Re:CAP summary |
| `GET` | `/me/recap/{year}/{month}/stats` | Yes | Monthly Re:CAP detailed statistics |
| `POST` | `/me/timeout/appeal` | Yes | Submit an appeal for an active moderation timeout |
| `POST` | `/me/timeout/appeal/update` | Yes | Update an existing timeout appeal |

---

## Scrobble

Requires a Sanctum token with the `scrobble` ability and is rate limited under `api.scrobble` (3 req/sec burst + 60 req/min sustained).

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/me/scrobble/start` | Yes (`scrobble`) | Start a playback scrobble session |
| `POST` | `/me/scrobble/pause` | Yes (`scrobble`) | Pause an active playback scrobble |
| `POST` | `/me/scrobble/stop` | Yes (`scrobble`) | Stop playback and record watched progress |
| `POST` | `/me/scrobble/history` | Yes (`scrobble`) | Submit batch playback scrobble history |
| `DELETE` | `/me/scrobble` | Yes (`scrobble`) | Cancel an active scrobble session |

---

## Reviews

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/reviews/categories` | Optional | List rating categories |
| `GET` | `/reviews/{reviewID}` | No | Review details |
| `GET` | `/reviews/{reviewID}/revisions` | No | Review edit revision history |
| `DELETE` | `/reviews/{reviewID}/delete` | Yes | Delete your review |
| `POST` | `/reviews/{reviewID}/elevate` | Yes | Elevate a rating into a review |
| `POST` | `/reviews/{reviewID}/vote` | Yes | Upvote or downvote a review |
| `POST` | `/reviews/{reviewID}/report` | Yes | Report a review |

---

## Parental Guide

Media-specific parental guide listing and submission endpoints are nested under `/anime/{animeID}/parentalguide`, `/manga/{mangaID}/parentalguide`, and `/games/{gameID}/parentalguide`. Entry mutations live under `/parentalguide`:

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/parentalguide/entries/{entryID}/update` | Yes | Update a parental guide entry |
| `DELETE` | `/parentalguide/entries/{entryID}/delete` | Yes | Delete a parental guide entry |
| `POST` | `/parentalguide/entries/{entryID}/vote` | Yes | Vote on a parental guide entry's helpfulness |
| `POST` | `/parentalguide/entries/{entryID}/report` | Yes | Report a parental guide entry |

---

## Kotodama

Endpoints for the **Kotodama** word minigame:

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/kotodama/daily` | Yes | Fetch today's daily Kotodama game |
| `GET` | `/kotodama/unlimited` | Optional | Start or resume an unlimited Kotodama game |
| `GET` | `/kotodama/archive` | Yes (Pro/Sub) | List past daily Kotodama archives |
| `GET` | `/kotodama/archive/{date}` | Yes (Pro/Sub) | Play an archived daily Kotodama puzzle |
| `POST` | `/kotodama/versus` | Yes | Create a Versus Kotodama challenge seed |
| `GET` | `/kotodama/versus/{seed}` | Optional | Join a Versus Kotodama challenge by seed |
| `GET` | `/kotodama/games/{gameID}` | Optional | Fetch Kotodama game state and details |
| `POST` | `/kotodama/games/{gameID}/guess` | Optional | Submit a guess in a Kotodama game |
| `POST` | `/kotodama/games/{gameID}/abandon` | Optional | Abandon an in-progress Kotodama game |
| `GET` | `/kotodama/leaderboards/daily/{date?}` | No | Daily Kotodama leaderboard |
| `GET` | `/kotodama/leaderboards/streak` | No | Streak Kotodama leaderboard |
| `GET` | `/kotodama/me/stats` | Yes | Authenticated user's Kotodama statistics |

---

## Broadcasting

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/broadcasting/auth` | Yes | Authenticate private Laravel Reverb WebSocket channels |

---

## Genres

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/genres` | Optional | List all genres |
| `GET` | `/genres/{genreID}` | Optional | Genre details |

---

## Themes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/themes` | Optional | List all themes |
| `GET` | `/themes/{themeID}` | Optional | Theme details |

---

## Languages

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/languages` | No | List supported languages |
| `GET` | `/languages/{languageID}` | No | Language details |

---

## Providers

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/providers` | No | List supported streaming and external providers |

---

## Players

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/players` | No | List supported media players (for scrobbling) |

---

## Theme Store

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/theme-store` | Optional | Browse downloadable app themes |
| `GET` | `/theme-store/{appThemeID}` | Optional | App theme details |
| `GET` | `/theme-store/{appThemeID}/download` | Optional | Download theme payload file |

---

## Store

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/store/verify` | Yes | Verify an in-app purchase receipt |
| `POST` | `/store/restore-order` | Yes | Restore a previous purchase order |
| `GET` | `/store/transactions` | Yes | List authenticated user's store transactions |
| `POST` | `/store/subscriptions/apple` | No | Apple App Store Server Notifications webhook |

---

## Images

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/images/random` | Optional | Fetch random catalog artwork |

---

## Stickers

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/stickers/whatsapp/kurochan/bundle` | No | Download Kuro-chan WhatsApp sticker bundle |

---

## Face Detections

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/face-detections/batch` | Yes | Submit or query batch face detection focal points |

---

## MyAnimeList

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/myanimelist/anime/{malID}` | Optional | Lookup anime by MyAnimeList ID |
| `GET` | `/myanimelist/manga/{malID}` | Optional | Lookup manga by MyAnimeList ID |

---

## Legal

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/legal/privacy-policy` | No | Privacy policy |
| `GET` | `/legal/terms-of-use` | No | Terms of use |

---

## Misc

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/info` | No | API version and platform metadata |
| `GET` | `/settings` | No | Public client configuration (including Apple Music developer token) |
| `GET` | `/test` | No | API connectivity and key health check |

---

## SDK Usage

For type-safe wrappers over these endpoints, use the official SDKs:

- **Swift SDK (`v2.2.0`):** [Requests guide](/sdk-swift/requests) — async/await request builders
- **Kotlin SDK (`v2.0.0`):** [API Calls guide](/sdk-kotlin/api-calls) — 27 repository interfaces (29 on `master`)

::: tip Interactive Reference
Access the live interactive reference at [api.kurozora.app/v1/](https://api.kurozora.app/v1/){target="_blank"}.
:::
