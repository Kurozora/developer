---
description: Authenticate users in KurozoraKit v2.0.0 — sign-up auto-login, 2FA TOTP/recovery flows, Sign in with Apple, TokenProvider persistence, User.current, and onSessionExpired.
---

# Authentication

KurozoraKit supports user registration, email/password sign-in with two-factor authentication (TOTP or recovery codes), Sign in with Apple, password recovery, and secure Bearer token persistence.

## Overview

- **Dynamic Bearer Injection** — `KurozoraApiClient` intercepts outgoing requests via `httpClient.sendPipeline.intercept(HttpSendPipeline.Before)` and reads the latest token from `TokenProvider.getToken()` on every request (avoiding stale token caching across account switches).
- **Auto-Sign-In on Registration** — Both `signUp()` and `signIn()` (and `submitTwoFactorChallenge()`) automatically populate `User.current` and persist the session via `TokenProvider.saveToken(...)`.
- **Session Expiration Hook** — `Builder.onSessionExpired { ... }` fires whenever any API call receives HTTP `401 Unauthorized`.

## Basic Authentication Setup

```kotlin
import kurozorakit.core.KurozoraKit
import kurozorakit.data.models.misc.SignInResult
import kurozorakit.shared.Result

val tokenProvider = SecureTokenProvider(context)

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .userAgent(userAgent)
    .tokenProvider(tokenProvider)
    .onSessionExpired {
        tokenProvider.clearSession()
        User.current = null
        navigateToSignIn()
    }
    .build()
```

## `AuthRepository` Operations

Access authentication methods through `kurozoraKit.auth()`:

### Sign Up (Auto-Signs In)

Creates a new account and **automatically signs the user in** — setting `User.current` and calling `tokenProvider.saveToken(...)` on success:

```kotlin
suspend fun signUp(
    username: String,
    email: String,
    password: String,
    profileImage: ByteArray? = null
) {
    when (val result = kurozoraKit.auth().signUp(username, email, password, profileImage)) {
        is Result.Success -> {
            val user = result.data.data.first()
            // User.current is set and authenticationToken is saved via TokenProvider
            println("Welcome, ${user.attributes.username}!")
            navigateToHome()
        }
        is Result.Error -> {
            when (val error = result.error) {
                is KurozoraError.ValidationError -> showValidationErrors(error.message)
                is KurozoraError.ApiError -> showError(error.message)
                else -> showError("Sign up failed: ${error.message}")
            }
        }
    }
}
```

- **Parameters:** `username: String`, `email: String`, `password: String`, `profileImage: ByteArray? = null`
- **Returns:** `Result<SignInResponse>` (contains `data: List<User>` and `authenticationToken: String`)

### Sign In (with 2FA Support)

```kotlin
suspend fun signIn(email: String, password: String) {
    when (val result = kurozoraKit.auth().signIn(email, password)) {
        is Result.Success -> when (val signInResult = result.data) {
            is SignInResult.SignedIn -> {
                // User.current updated and token saved via TokenProvider
                navigateToHome()
            }
            is SignInResult.RequiresTwoFactor -> {
                // Account has 2FA enabled — prompt for 6-digit OTP or recovery code
                navigateToTwoFactor(signInResult.challengeToken)
            }
        }
        is Result.Error -> when (result.error) {
            is KurozoraError.AuthenticationError -> showError("Invalid email or password")
            is KurozoraError.RateLimitError -> showError("Too many attempts. Try again later.")
            is KurozoraError.OfflineError -> showError("You appear to be offline.")
            else -> showError("Sign in failed: ${result.error.message}")
        }
    }
}
```

- **Returns:** `Result<SignInResult>`
  - `SignInResult.SignedIn(val response: SignInResponse)`
  - `SignInResult.RequiresTwoFactor(val challengeToken: String)`

### Submit Two-Factor Challenge

Resolve a `RequiresTwoFactor` challenge with either a 6-digit TOTP `otp` **or** a single-use `recoveryCode` (never both):

```kotlin
suspend fun submitTwoFactor(
    challengeToken: String,
    otp: String? = null,
    recoveryCode: String? = null
) {
    val result = kurozoraKit.auth().submitTwoFactorChallenge(
        challengeToken = challengeToken,
        otp = otp,
        recoveryCode = recoveryCode
    )

    result.onSuccess {
        // User.current updated and token saved via TokenProvider
        navigateToHome()
    }.onError { error ->
        showError("2FA verification failed: ${error.message}")
    }
}
```

- **Returns:** `Result<SignInResponse>`

### Sign In with Apple

```kotlin
suspend fun signInWithApple(identityToken: String, authorizationCode: String) {
    kurozoraKit.auth().signInWithApple(identityToken, authorizationCode)
        .onSuccess { response ->
            val user = response.data.first()
            println("Welcome ${user.attributes.username}!")
            navigateToHome()
        }
        .onError { error ->
            showError("Apple Sign-In failed: ${error.message}")
        }
}
```

### Reset Password & Delete Account

```kotlin
// Trigger password reset email
kurozoraKit.auth().resetPassword("user@example.com")

// Permanently delete the authenticated user's account
kurozoraKit.auth().deleteUser(password = "currentPassword")
    .onSuccess {
        tokenProvider.clearSession()
        User.current = null
        navigateToSignIn()
    }
```

## `User.current` Session State

`kurozorakit.data.models.user.User` exposes a thread-safe (`@Volatile`) companion state for the active user:

```kotlin
import kurozorakit.data.models.user.User

val currentUser: User? = User.current
val isSignedIn: Boolean = User.isSignedIn
val isPro: Boolean = User.isPro
val isSubscribed: Boolean = User.isSubscribed
```

::: tip Cold Start Restoration
`User.current` lives in memory. On app cold start, if your `TokenProvider` has a saved token, call `kurozoraKit.user().getMyProfile()` (or deserialize `AccountUser.userJson`) to restore `User.current`.
:::

## Handling Expired Sessions (`onSessionExpired`)

Whenever any endpoint returns HTTP `401 Unauthorized`, `KurozoraApiClient` invokes your `onSessionExpired` callback before returning `Result.Error(KurozoraError.AuthenticationError)`:

```kotlin
val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .tokenProvider(tokenProvider)
    .onSessionExpired {
        // Runs whenever a 401 is received — clear credentials and emit a logout event
        sessionManager.notifySessionExpired()
    }
    .build()
```

## Implementing `TokenProvider`

`TokenProvider` in `:api` has exactly two `suspend` methods:

```kotlin
interface TokenProvider {
    suspend fun saveToken(user: AccountUser)
    suspend fun getToken(): String?
}
```

Where `AccountUser` is:

```kotlin
@Serializable
data class AccountUser(
    val id: String,
    val token: String,
    val username: String,
    val profileUrl: String? = null,
    val userJson: String,
)
```

### `EncryptedSharedPreferences` Implementation

```kotlin
import android.content.Context
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey
import kurozorakit.api.AccountUser
import kurozorakit.api.TokenProvider

class SecureTokenProvider(context: Context) : TokenProvider {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .build()

    private val prefs = EncryptedSharedPreferences.create(
        context,
        "kurozora_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    override suspend fun saveToken(user: AccountUser) {
        prefs.edit()
            .putString(KEY_TOKEN, user.token)
            .putString(KEY_USER_ID, user.id)
            .putString(KEY_USERNAME, user.username)
            .putString(KEY_USER_JSON, user.userJson)
            .apply()
    }

    override suspend fun getToken(): String? = prefs.getString(KEY_TOKEN, null)

    fun clearSession() {
        prefs.edit().clear().apply()
    }

    companion object {
        private const val KEY_TOKEN = "auth_token"
        private const val KEY_USER_ID = "user_id"
        private const val KEY_USERNAME = "username"
        private const val KEY_USER_JSON = "user_json"
    }
}
```

::: danger Avoid Plain-Text Storage
Never persist authentication tokens in unencrypted `SharedPreferences` or plain files. Always encrypt tokens at rest using `EncryptedSharedPreferences`, Tink + DataStore, or Android Keystore.
:::

## User Profiles, Batch Hydration & Social Actions

```kotlin
// Single user profile
val profile = kurozoraKit.auth().getUserProfile("1001")

// Batch-hydrate multiple user profiles (available on both auth() and user())
val users = kurozoraKit.auth().getUsers(listOf("1001", "1002", "1003"))

// Follow / block toggles
kurozoraKit.auth().updateFollowStatus("1002")
kurozoraKit.auth().updateBlockStatus("1003")

// Followers, following, and the authenticated user's blocked list
val followers = kurozoraKit.auth().getUserFollowers("1001", limit = 20)
val blocked = kurozoraKit.user().getMyBlockedList(limit = 20)

// Another user's public library
val library = kurozoraKit.auth().getUserLibrary(
    userId = "1001",
    libraryKind = KKLibrary.Kind.SHOWS,
    libraryStatus = KKLibrary.Status.INPROGRESS
)

// Search users by username
val matches = kurozoraKit.auth().searchUsers("kurozora")
```

## Best Practices

1. **Always encrypt tokens at rest** — Back `TokenProvider` with `EncryptedSharedPreferences` or encrypted DataStore.
2. **Wire `onSessionExpired`** — Centralize 401 handling instead of checking for expired tokens on every screen.
3. **Always support `RequiresTwoFactor`** — Handle both `SignedIn` and `RequiresTwoFactor` exhaustively.
4. **Clear `User.current` and storage on sign-out** — Revoke the active session via `kurozoraKit.user().deleteAccessToken(token)` before clearing local state.

## Next Steps

- [Library Management](/sdk-kotlin/library) — Manage the signed-in user's anime, manga, and game collections
- [Error Handling](/sdk-kotlin/error-handling) — Handle authentication, offline, and rate-limit errors
- [Real-Time WebSockets](/sdk-kotlin/realtime) — Authorize private notification channels (<Badge type="tip" text="Next / master" />)
