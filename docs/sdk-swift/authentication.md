---
description: Authenticate users in KurozoraKit with email/password sign-in, Sign in with Apple, two-factor challenges, and session or access token management.
---

# Authentication

KurozoraKit uses token-based authentication. This guide covers the full authentication lifecycle: sign-up, sign-in (including Sign in with Apple), two-factor authentication, session and access token management, sign-out, and account deletion.

---

## Overview

Authentication state is managed through a combination of:

1. **`KurozoraKit.authenticationKey`** — a bearer token stored in memory on the `KurozoraKit` instance.
2. **`User.current`** — a read-only (`public internal(set)`) static property representing the currently signed-in `User`.
3. **`KUserIsSignedInDidChange` notification** — posted on `NotificationCenter.default` whenever the sign-in state transitions.
4. **`KKServices` / KeychainAccess** — optional but recommended for persisting tokens across app launches.

When a request factory method is called, `KurozoraKit` snapshots the current authentication state (including the `Authorization: Bearer <token>` header) so in-flight requests are unaffected by subsequent credential changes.

---

## Sign Up

Create a new user account with `signUp(username:emailAddress:password:profileImage:)`.

```swift
let result: KKSuccess = try await kurozoraKit
    .signUp(
        username: "fan_of_anime",
        emailAddress: "user@example.com",
        password: "securePassword123",
        profileImage: UIImage(named: "avatar")
    )
    .response()
```

::: info Platform Availability
`signUp(username:emailAddress:password:profileImage:)` is unavailable on watchOS (`#if !os(watchOS)`). Use `signIn(withAppleIDToken:)` or share a Keychain token from the companion iOS app on watchOS.
:::

Parameters:

| Parameter | Type | Description |
|-----------|------|-------------|
| `username` | `String` | The desired username |
| `emailAddress` | `String` | The email address |
| `password` | `String` | The password |
| `profileImage` | `UIImage?` | Optional profile image (compressed to JPEG at 10% quality) |

On success the request returns `KKSuccess`. The user is **not** automatically signed in after sign-up; call `signIn(email:password:)` separately.

---

## Sign In

Authenticate with email and password:

```swift
let result: SignInResult = try await kurozoraKit
    .signIn(email: "user@example.com", password: "securePassword123")
    .response()

switch result {
case .signedIn(let signInResponse):
    // Persist the token in Keychain for future launches
    let token = signInResponse.authenticationToken
    let user = signInResponse.data.first
    print("Signed in as \(user?.attributes.username ?? "unknown")")

case .requiresTwoFactor(let challengeToken):
    // Navigate to 2FA entry screen
    print("2FA challenge token: \(challengeToken)")
}
```

`SignInResult` is an enum with two cases:

| Case | Associated Value | Meaning |
|------|------------------|---------|
| `.signedIn` | `SignInResponse` | Authentication succeeded. Contains `data: [User]` and `authenticationToken: String`. |
| `.requiresTwoFactor` | `challengeToken: String` | Account has 2FA enabled. Must complete a two-factor challenge before a session is issued. |

On `.signedIn`, `KurozoraKit` automatically:
- Sets `authenticationKey` to the returned bearer token
- Updates `User.current` to the returned user
- Posts `Notification.Name.KUserIsSignedInDidChange`

::: info Device Metadata
On non-watchOS platforms, `signIn(email:password:)` automatically sends the device name, system version, platform, and vendor so the session is identifiable in the user's active sessions list.
:::

---

## Sign In with Apple

Sign in or register using an Apple ID identity token:

```swift
// Obtain the identity token from AuthenticationServices
let identityToken: String = // ... from ASAuthorizationAppleIDCredential

let response: OAuthResponse = try await kurozoraKit
    .signIn(withAppleIDToken: identityToken)
    .response()

// The token and user are automatically applied
let token = response.authenticationToken
let action = response.action // Optional OAuthAction for follow-up
```

`OAuthResponse` contains:

| Property | Type | Description |
|----------|------|-------------|
| `data` | `[User]?` | The signed-in user(s) |
| `authenticationToken` | `String` | Bearer token for subsequent requests |
| `action` | `OAuthAction?` | Optional follow-up action |

As with email sign-in, `KurozoraKit` automatically updates `authenticationKey`, sets `User.current`, and posts `KUserIsSignedInDidChange`.

---

## Two-Factor Authentication

When `signIn(email:password:)` returns `.requiresTwoFactor(let challengeToken)`, resolve the challenge with either a TOTP code or a recovery code before the user is authenticated.

### With a TOTP code

```swift
let challengeToken: String = // from SignInResult.requiresTwoFactor

let response: SignInResponse = try await kurozoraKit
    .submitTwoFactorChallenge(token: challengeToken)
    .otp("123456")    // Six-digit code from authenticator app
    .response()
```

### With a recovery code

```swift
let response: SignInResponse = try await kurozoraKit
    .submitTwoFactorChallenge(token: challengeToken)
    .recoveryCode("abcde12345-fghij67890")
    .response()
```

`TwoFactorChallengeRequest` provides two mutually exclusive modifiers:

| Modifier | Parameter | Description |
|----------|-----------|-------------|
| `.otp(_:)` | `code: String` | Six-digit TOTP code from the user's authenticator app |
| `.recoveryCode(_:)` | `code: String` | Single-use recovery code generated during 2FA enrollment |

Calling `.otp(_:)` clears any previously set recovery code, and calling `.recoveryCode(_:)` clears any previously set OTP code — whichever modifier is called last takes effect. Calling `.response()` without setting either credential throws an `APIError` synchronously without performing a network request.

On success, the session is applied automatically (identical to `.signedIn` from regular sign-in).

---

## Setting the Authentication Key

You can restore an existing bearer token directly without running the sign-in flow:

```swift
kurozoraKit.authenticationKey = "your-bearer-token"
```

Or use the builder-style method:

```swift
kurozoraKit.authenticationKey("your-bearer-token")
```

After restoring a token on app launch, call `kurozoraKit.profileDetails().response()` to validate the session and populate `User.current`.

### Persisting Tokens with KeychainAccess

Use `KeychainAccess` to persist bearer tokens securely across launches and share them with `KKServices`:

```swift
import KeychainAccess
import KurozoraKit

let keychain = Keychain(service: "com.yourapp.kurozora")
let services = KKServices(keychain: keychain)
let kurozoraKit = KurozoraKit(apiKey: "your-api-key", services: services)

// Restore token from Keychain on launch
if let savedToken = try? keychain.get("authenticationToken") {
    kurozoraKit.authenticationKey(savedToken)
    _ = try? await kurozoraKit.profileDetails().response()
}
```

---

## How Authentication State Is Managed

### `User.current`

```swift
if let currentUser = User.current {
    print("Signed in as: \(currentUser.attributes.username)")
} else {
    print("No user signed in")
}
```

`User.current` is declared `public internal(set)` — it is read-only outside `KurozoraKit` and updated automatically by the SDK:

- Set on successful `signIn(email:password:)` (`.signedIn`) or `submitTwoFactorChallenge(token:)`
- Set on successful `signIn(withAppleIDToken:)`
- Updated on `profileDetails()` success
- Cleared on `signOut()` or `deleteAccount(password:)`

You can also check `User.isSignedIn`, `User.isPro`, and `User.isSubscribed` convenience properties.

### `KUserIsSignedInDidChange` Notification

Subscribe to `.KUserIsSignedInDidChange` to react to sign-in and sign-out transitions anywhere in your app:

```swift
NotificationCenter.default.addObserver(
    self,
    selector: #selector(signInStateChanged),
    name: .KUserIsSignedInDidChange,
    object: nil
)

@objc private func signInStateChanged() {
    if User.isSignedIn {
        // User signed in
    } else {
        // User signed out
    }
}
```

---

## Sessions & Access Tokens

KurozoraKit provides endpoints to inspect active sessions and access tokens, register Apple Push Notification (APN) device tokens, and revoke remote sessions or tokens.

### Active Sessions

```swift
// List paginated active sessions
let sessions: ResourceCollection<SessionIdentity> = try await kurozoraKit
    .sessions()
    .limit(25)
    .response()

// Revoke a specific session
if let sessionIdentity = sessions.data.first {
    let success: KKSuccess = try await kurozoraKit
        .deleteSession(sessionIdentity)
        .response()
}
```

### Access Tokens & Push Notification Registration

```swift
// List paginated access tokens
let tokens: ResourceCollection<AccessToken> = try await kurozoraKit
    .accessTokens()
    .limit(25)
    .response()

// Fetch details for a specific access token
let detail: ResourceCollection<AccessToken> = try await kurozoraKit
    .accessTokenDetail(tokenString)
    .response()

// Register an APNs device token against the current access token
let registered: KKSuccess = try await kurozoraKit
    .updateAccessToken(withAPNToken: apnDeviceTokenHex)
    .response()

// Revoke a specific access token
let deleted: KKSuccess = try await kurozoraKit
    .deleteAccessToken(tokenString)
    .response()
```

| Method | Return Type | Description |
|--------|-------------|-------------|
| `sessions()` | `SessionsRequest` → `ResourceCollection<SessionIdentity>` | Fetches paginated active sessions (`.cursor(_:)`, `.limit(_:)`) |
| `deleteSession(_:)` | `DeleteSessionRequest` → `KKSuccess` | Revokes a session by `SessionIdentity` |
| `accessTokens()` | `AccessTokensRequest` → `ResourceCollection<AccessToken>` | Fetches paginated access tokens (`.cursor(_:)`, `.limit(_:)`) |
| `accessTokenDetail(_:)` | `AccessTokenDetailRequest` → `ResourceCollection<AccessToken>` | Fetches details for a given access token string |
| `updateAccessToken(withAPNToken:)` | `UpdateAPNTokenRequest` → `KKSuccess` | Associates an APNs device token with the current session |
| `deleteAccessToken(_:)` | `DeleteAccessTokenRequest` → `KKSuccess` | Revokes the specified access token |

---

## Sign Out

Sign the current user out by invalidating their access token on the server:

```swift
let success: KKSuccess = try await kurozoraKit
    .signOut()
    .response()
```

`signOut()` extracts the token identifier from `authenticationKey` (the segment before the `|` separator), sends a `POST` request to invalidate it, clears `authenticationKey` and `User.current`, and posts `.KUserIsSignedInDidChange`.

::: warning Always Invalidate on the Server
Call `signOut().response()` before discarding your stored Keychain token so the server-side access token is revoked.
:::

---

## Password Reset

Send a password reset link to the user's email address (no authentication required):

```swift
let success: KKSuccess = try await kurozoraKit
    .resetPassword(emailAddress: "user@example.com")
    .response()
```

---

## Account Deletion

Delete the authenticated user's account by confirming their current password:

```swift
let success: KKSuccess = try await kurozoraKit
    .deleteAccount(password: "securePassword123")
    .response()
```

| Parameter | Type | Description |
|-----------|------|-------------|
| `password` | `String` | The user's current password (required for confirmation) |

On success, `KurozoraKit` automatically clears `authenticationKey`, resets `User.current` to `nil`, and posts `.KUserIsSignedInDidChange`.

---

## Error Handling for Auth Errors

Authentication endpoints throw `APIError` on failure:

```swift
do {
    let result = try await kurozoraKit
        .signIn(email: email, password: password)
        .response()
} catch let error as APIError {
    switch error.statusCode {
    case 401:
        showError("Invalid email or password.")
    case 403:
        showError(error.message)
    case 422:
        for apiError in error.errors {
            print("\(apiError.title): \(apiError.detail)")
        }
    case 429:
        showError("Too many attempts. Please try again later.")
    default:
        showError(error.message)
    }
}
```

Common authentication status codes:

| Status Code | Meaning |
|-------------|---------|
| 400 | Invalid request (for example, missing fields) |
| 401 | Invalid credentials or expired/revoked token |
| 403 | Account suspended, email unverified, or 2FA required |
| 404 | Account not found |
| 422 | Validation failed (weak password, username taken, etc.) |
| 429 | Rate limited |

See [Error Handling](/sdk-swift/error-handling) for comprehensive error handling patterns.

---

## Best Practices for Token Storage

1. **Use Keychain, not UserDefaults** — Persist bearer tokens with `KeychainAccess` rather than `UserDefaults` or plain-text files.
2. **Restore tokens on launch** — Read the saved token from Keychain on app launch, apply it via `kurozoraKit.authenticationKey(savedToken)`, and fetch `profileDetails()` to populate `User.current`.
3. **Handle `401` responses globally** — If an authenticated call returns `401`, the server has invalidated the session. Remove the stored token from Keychain, clear `kurozoraKit.authenticationKey`, and prompt the user to sign in again:

```swift
if let apiError = error as? APIError, apiError.statusCode == 401 {
    // Attempt server sign-out or clear local credentials
    _ = try? await kurozoraKit.signOut().response()
    kurozoraKit.authenticationKey = ""
    try? keychain.remove("authenticationToken")
    // Present sign-in UI
}
```

4. **Observe `.KUserIsSignedInDidChange`** — Keep UI state and realtime subscriptions synchronized with auth changes (see [Real-time Events](/sdk-swift/realtime)).
5. **Do not serialize `User.current` across launches** — Re-fetch the profile on launch using the persisted bearer token so roles, subscriptions, and profile details stay fresh.
