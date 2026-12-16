---
description: Step-by-step migration guide from KurozoraKit v1.x to v2.0.0 — removing :store/Store5/SQLDelight, :domain extraction, StaffResponse, SignInResult (2FA), signUp auto-login, and OfflineError.
---

# Migration Guide (v1.x → v2.0.0)

KurozoraKit `2.0.0` streamlines the SDK into a lighter, faster, 5-module library with built-in offline Mock Mode, Charts, Parental Guides, 2FA authentication, and fail-fast offline detection. This guide walks through every breaking change when upgrading from `1.x`.

## 1. Update Gradle Coordinates & Remove `:store`

Update your dependency version to `2.0.0` and remove any `kurozorakit-store`, `SQLDelight`, or `Store5` references added solely for KurozoraKit:

```kotlin
// Before (v1.x)
dependencies {
    implementation("app.kurozora:kurozorakit:1.2.5")
    // or submodule:
    implementation("app.kurozora:kurozorakit-store:1.2.5")
}

// After (v2.0.0)
dependencies {
    implementation("app.kurozora:kurozorakit:2.0.0")
    // Available submodules: kurozorakit-api, kurozorakit-core,
    // kurozorakit-data, kurozorakit-domain, kurozorakit-shared
}
```

### Remove `databaseDriverFactory()` & `kit.store()`

The `:store` module (`Store5`, `SQLDelight`, `DatabaseDriverFactory`, `KurozoraStore`, `StoreData`, `DataOrigin`) was removed in v2.0.0 to eliminate heavy transitive dependencies and let apps own their caching policy.

```kotlin
// Before (v1.x)
val kit = KurozoraKit.Builder()
    .apiKey(apiKey)
    .platform(AndroidPlatform)
    .userAgent(userAgent)
    .databaseDriverFactory(AndroidDatabaseDriverFactory(context)) // REMOVED
    .build()

kit.store().showStore.getShow("1").collect { ... } // REMOVED

// After (v2.0.0)
val kit = KurozoraKit.Builder()
    .apiKey(apiKey)
    .platform(AndroidPlatform)
    .userAgent(userAgent)
    .isOnline { connectivityMonitor.isConnected() }
    .onSessionExpired { sessionManager.handleExpiredSession() }
    .build()

val result = kit.show().getShow("1")
```

::: tip App-Layer Caching & Delta Sync
If your app requires offline persistence, cache hydrated models in your own Room or SQLDelight database in the application layer. On `master` (<Badge type="tip" text="Next / master" />), you can also use `kit.user().syncMyLibrary(since = cursors)` to perform efficient cursor-based delta synchronization of the user's library into your local database.
:::

## 2. `:domain` Module Extraction

Repository interfaces **and** their `*RepositoryImpl` implementations were extracted into `:domain` (`app.kurozora:kurozorakit-domain`), while `:data` holds `@Serializable` models, search filters, enums, and `DefaultTokenProvider`.

If you import submodules individually instead of the umbrella `app.kurozora:kurozorakit:2.0.0` artifact, make sure `app.kurozora:kurozorakit-domain:2.0.0` is included. Package names under `kurozorakit.data.repositories.*` remain source-compatible.

## 3. `get*Staff` Now Returns `Result<StaffResponse>`

`getShowStaff`, `getLiteratureStaff`, and `getGameStaff` now return full `Staff` resources directly instead of identity stubs (`StaffIdentityResponse`):

```kotlin
// Before (v1.x)
val staffIds: Result<StaffIdentityResponse> = kit.show().getShowStaff("1")

// After (v2.0.0)
val staff: Result<StaffResponse> = kit.show().getShowStaff("1")
staff.onSuccess { response ->
    response.data.forEach { member ->
        val role = member.attributes.role.name
        val personName = member.relationships?.person?.data?.firstOrNull()?.attributes?.fullName
        println("$personName — $role")
    }
}
```

## 4. `Literature` & `Game` Relationships Upgrade

`Literature.Relationships` and `Game.Relationships` were upgraded to expose richer typed relationships consistent with `Show.Relationships`:

- `characters` is now `CharacterResponse?` (full `Character` payloads)
- `staff` is now `StaffResponse?` (full `Staff` payloads)
- `Literature.Relationships` also includes `relatedMangas: RelatedLiteratureResponse?`
- `Game.Relationships` also includes `showSongs: ShowSongResponse?`

Update any call sites that previously treated `literature.relationships?.characters` or `staff` as identity responses.

## 5. `User.Attributes.activityStatus` Is Now Nullable

`User.Attributes.activityStatus` changed from a non-null type to `String? = null` because activity presence is no longer always populated on REST user payloads:

```kotlin
// Before (v1.x)
val statusText = user.attributes.activityStatus

// After (v2.0.0)
val statusText = user.attributes.activityStatus ?: "Offline"
```

## 6. `signIn()` Returns `Result<SignInResult>` (2FA Support)

`AuthRepository.signIn()` now supports two-factor authentication and returns `Result<SignInResult>` instead of `Result<SignInResponse>`:

```kotlin
// Before (v1.x)
when (val res = kit.auth().signIn(email, password)) {
    is Result.Success -> navigateToHome()
    is Result.Error -> showError(res.error)
}

// After (v2.0.0)
when (val res = kit.auth().signIn(email, password)) {
    is Result.Success -> when (val outcome = res.data) {
        is SignInResult.SignedIn -> navigateToHome()
        is SignInResult.RequiresTwoFactor -> {
            // Prompt user for 6-digit TOTP or recovery code, then call:
            // kit.auth().submitTwoFactorChallenge(outcome.challengeToken, otp = code)
            navigateToTwoFactor(outcome.challengeToken)
        }
    }
    is Result.Error -> showError(res.error)
}
```

## 7. `signUp()` Returns `Result<SignInResponse>` and Auto-Signs In

`AuthRepository.signUp()` now returns `Result<SignInResponse>` (previously `Result<Unit>`) and automatically signs the new user in — updating `User.current` and saving the token via `TokenProvider.saveToken(...)`:

```kotlin
// After (v2.0.0)
kit.auth().signUp(username = username, email = email, password = password)
    .onSuccess { response ->
        // User.current is populated & token is saved — navigate directly to home!
        navigateToHome()
    }
```

## 8. Handle the New `KurozoraError.OfflineError` Branch

`KurozoraError` grew from 8 to **9** subtypes with the addition of `KurozoraError.OfflineError(override val message: String)`. Add an `is KurozoraError.OfflineError` branch to every exhaustive `when (error)` expression:

```kotlin
when (error) {
    is KurozoraError.OfflineError -> showOfflineBanner(error.message)
    is KurozoraError.NetworkError -> ...
    is KurozoraError.ApiError -> ...
    is KurozoraError.AuthenticationError -> ...
    is KurozoraError.NotFoundError -> ...
    is KurozoraError.RateLimitError -> ...
    is KurozoraError.ValidationError -> ...
    is KurozoraError.StorageError -> ...
    is KurozoraError.UnknownError -> ...
}
```

## 9. Clean Up ProGuard / R8 Rules

Remove the obsolete SQLDelight and Store5 keep rules from `proguard-rules.pro`:

```text
# Remove these rules in v2.0.0:
# -keep class app.cash.sqldelight.** { *; }
# -keep class kurozorakit.store.db.** { *; }
# -keep class org.mobilenativefoundation.store.** { *; }
```

## Quick Migration Checklist

- [ ] Bump `app.kurozora:kurozorakit` to `2.0.0` and remove `kurozorakit-store`.
- [ ] Delete all `.databaseDriverFactory(...)` builder calls and `kit.store()` usages.
- [ ] Update `getShowStaff` / `getLiteratureStaff` / `getGameStaff` consumers to `StaffResponse`.
- [ ] Update `Literature.Relationships` / `Game.Relationships` (`characters`, `staff`) consumers.
- [ ] Handle nullable `User.Attributes.activityStatus`.
- [ ] Handle `SignInResult.SignedIn` and `SignInResult.RequiresTwoFactor` on `signIn()`.
- [ ] Remove redundant follow-up `signIn()` calls after `signUp()`.
- [ ] Add `KurozoraError.OfflineError` to exhaustive `when (error)` blocks and wire `Builder.isOnline` / `Builder.onSessionExpired`.
- [ ] Replace `InMemoryDatabaseDriverFactory()` test setups with `KurozoraKit.mock { ... }`.

## Next Steps

- [Mock Mode](/sdk-kotlin/mock-mode) — Replace legacy in-memory DB tests with `KurozoraKit.mock()`
- [Charts & Parental Guide](/sdk-kotlin/charts-parental-guide) — Explore new v2.0.0 repositories
- [Logging](/sdk-kotlin/logging) — Multi-sink logging configuration
