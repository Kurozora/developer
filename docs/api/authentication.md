---
description: Authenticate with the Kurozora API v1.15.0 using required API Key and Client ID headers, Laravel Sanctum Bearer tokens, two-factor authentication, Sign in with Apple, and scoped access tokens.
---

# Authentication

The Kurozora API uses two authentication layers: **API Key + Client ID** (required on every `/v1/*` request for application identification) and **Bearer Tokens** powered by Laravel Sanctum 4 (for user authentication and scoped integrations).

## API Key & Client ID (Required)

Every request to `/v1/*` (except the `/v1` index) must send both `X-API-Key` and a client identifier via `X-Client-ID` (or a structured `User-Agent` header such as `AppName/1.0.0 (com.example.app; build:1; iOS 18.5.0) Client/1.0.0`). The server validates the `(identifier, token)` pair against registered `APIClientToken` records.

```bash
curl -X GET https://api.kurozora.app/v1/explore \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"
```

If `X-API-Key` or `X-Client-ID` is missing or invalid, the API responds with `401 Unauthorized` (`id: 40001`). API keys are issued by the Kurozora team and identify your application — they do not authenticate an individual user.

## Bearer Token (Sanctum)

Bearer tokens authenticate a specific user session (prefixed with `kurozora_`, e.g. `1|kurozora_...`). They are issued through sign-in or Sign in with Apple and must be stored securely.

### Sign In

`POST /v1/users/signin` requires credentials plus device metadata (`platform`, `platform_version`, `device_vendor`, `device_model`). Pass `"client_supports_2fa": true` to opt into the structured two-factor authentication challenge flow:

```bash
curl -X POST https://api.kurozora.app/v1/users/signin \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -d '{
    "email": "user@example.com",
    "password": "your_password",
    "platform": "iOS",
    "platform_version": "18.5.0",
    "device_vendor": "Apple",
    "device_model": "iPhone16,2",
    "client_supports_2fa": true
  }'
```

**Success Response (no 2FA):**

```json
{
  "data": [
    {
      "id": "9f8c7b6a-...",
      "type": "users",
      "href": "/v1/users/9f8c7b6a-.../profile",
      "attributes": {
        "username": "otaku123",
        "email": "user@example.com"
      }
    }
  ],
  "authenticationToken": "1|kurozora_aBcDeFgHiJkLmNoPqRsTuVwXyZ...",
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  }
}
```

Include `authenticationToken` in the `Authorization: Bearer {token}` header on subsequent requests.

### Two-Factor Authentication (2FA)

When the account has 2FA enabled and `client_supports_2fa: true` was sent during sign-in, `/v1/users/signin` returns a challenge response instead of a token:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "two_factor": true,
  "challenge_token": "temporary-challenge-token"
}
```

Complete the challenge at `POST /v1/users/two-factor-challenge` with either a 6-digit TOTP `otp` code or a `recovery_code` (`XXXXXXXXXX-XXXXXXXXXX`):

```bash
# Using a TOTP code
curl -X POST https://api.kurozora.app/v1/users/two-factor-challenge \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -d '{
    "challenge_token": "temporary-challenge-token",
    "otp": "123456"
  }'

# Or using a recovery code
curl -X POST https://api.kurozora.app/v1/users/two-factor-challenge \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -d '{
    "challenge_token": "temporary-challenge-token",
    "recovery_code": "XXXXXXXXXX-XXXXXXXXXX"
  }'
```

A valid challenge returns the same `data` + `authenticationToken` payload as standard sign-in.

### Sign Up

`POST /v1/users` creates a new account using `username`, `email`, and `password` (with optional `profileImage` and `hasLocalLibrary` fields; `password_confirmation` is not used):

```bash
curl -X POST https://api.kurozora.app/v1/users \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -d '{
    "username": "otaku123",
    "email": "user@example.com",
    "password": "secure_password"
  }'
```

::: info Email Verification Required
Sign-up sends a verification email and does **not** immediately issue an `authenticationToken`. The user must verify their email address and then call `POST /v1/users/signin` to obtain a Bearer token.
:::

### Sign in with Apple

Authenticate with an Apple identity token via `POST /v1/users/siwa/signin`:

```bash
curl -X POST https://api.kurozora.app/v1/users/siwa/signin \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -d '{
    "token": "apple-identity-token",
    "platform": "iOS",
    "platform_version": "18.5.0",
    "device_vendor": "Apple",
    "device_model": "iPhone16,2"
  }'
```

The response includes `authenticationToken` and an `action` field indicating whether the client should proceed directly (`"signIn"`) or complete profile onboarding (`"setupAccount"`). Apple account token updates are handled via `POST /v1/users/siwa/update`.

### Password Reset

```bash
curl -X POST https://api.kurozora.app/v1/users/reset-password \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -d '{
    "email": "user@example.com"
  }'
```

### Account Deletion

```bash
curl -X DELETE https://api.kurozora.app/v1/users/delete \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "password": "your_password"
  }'
```

## Using the Token

Include the Sanctum token in the `Authorization` header alongside `X-API-Key` and `X-Client-ID`:

```bash
curl -X GET https://api.kurozora.app/v1/me \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer 1|kurozora_aBcDeFgHiJkLmNoPqRsTuVwXyZ..."
```

## Auth Error Codes (`401` vs `403`)

| Status | Error ID | Meaning |
|--------|----------|---------|
| `401` | `40001` | Missing or invalid `X-API-Key` / `X-Client-ID` pair, or invalid email/password/OTP credentials during sign-in |
| `403` | `40003` | Missing, revoked, or invalid `Authorization: Bearer` token on an authenticated endpoint, or token lacks a required ability (e.g., `scrobble`) or moderation role |

## Token Lifecycle

Kurozora uses Laravel Sanctum 4 with `expiration => null` — tokens do **not** expire on a fixed timer and remain valid until explicitly revoked or signed out:

| Event | Behavior |
|-------|----------|
| Sign In / SIWA | New `kurozora_`-prefixed Sanctum token issued |
| Sign Up | Sends verification email; no token issued until verified and signed in |
| Sign Out / Delete Session or Token | Token is revoked server-side immediately |
| Expiration | None by default (`expiration => null`) — tokens stay valid until revoked |

## Session Management

Inspect and revoke active device sessions (individually or in batch):

```bash
# List all active sessions
curl -X GET https://api.kurozora.app/v1/me/sessions \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Revoke a specific session
curl -X POST https://api.kurozora.app/v1/me/sessions/{sessionID}/delete \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Batch revoke multiple sessions
curl -X POST https://api.kurozora.app/v1/me/sessions/delete \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{ "sessions": ["session-id-1", "session-id-2"] }'
```

## Scoped Access Tokens

Personal access tokens can be issued with granular abilities (for example, `scrobble` for media player scrobbling at `/v1/me/scrobble/*`), updated, or revoked individually and in batch:

```bash
# List access tokens
curl -X GET https://api.kurozora.app/v1/me/access-tokens \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Issue a scoped access token (e.g., for scrobbling)
curl -X POST https://api.kurozora.app/v1/me/access-tokens \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "name": "My Media Player",
    "abilities": ["scrobble"]
  }'

# Batch delete access tokens
curl -X POST https://api.kurozora.app/v1/me/access-tokens/delete \
  -H "Accept: application/json" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{ "accessTokens": ["token-id-1", "token-id-2"] }'
```

## Public vs Authenticated Endpoints

All `/v1/*` endpoints below still require `X-API-Key` + `X-Client-ID`.

### Public / Optional-Auth (No Bearer Token Required)

| Endpoint | Description |
|----------|-------------|
| `GET /v1/explore` | Browse explore page (enriched with user context if signed in) |
| `GET /v1/anime/{animeID}` | View anime details |
| `GET /v1/manga/{mangaID}` | View manga details |
| `GET /v1/games/{gameID}` | View game details |
| `GET /v1/charts/{chart}` | View ranked charts |
| `GET /v1/search` | Search the catalog |
| `GET /v1/schedule` | View airing schedule |

### Authenticated (Bearer Token Required)

| Endpoint | Description |
|----------|-------------|
| `GET /v1/me` | Current user profile |
| `POST /v1/me/library` | Add items to library |
| `POST /v1/me/favorites` | Manage favorites |
| `POST /v1/feed` | Post a feed message |
| `POST /v1/anime/{animeID}/rate` | Rate or review an anime |
| `POST /v1/me/scrobble/start` | Start playback scrobble (requires `scrobble` ability) |

## SDK Authentication

### Swift

```swift
import KurozoraKit
import KeychainAccess

// Set the authentication key directly
let kurozoraKit = KurozoraKit(apiKey: "your-api-key")
    .authenticationKey("your-bearer-token")

// Or configure Keychain integration for persistent storage
let keychain = Keychain(service: "AppName")
    .synchronizable(true)
    .accessibility(.afterFirstUnlock)

let services = KKServices(keychain: keychain)
let kit = KurozoraKit(
    apiKey: "your-api-key",
    authenticationKey: "your-bearer-token",
    services: services
)
```

For full details including sign-in, sign-up, and 2FA flows, see the [Swift Authentication guide](/sdk-swift/authentication).

### Kotlin

Implement the `TokenProvider` interface (two `suspend` methods: `saveToken` and `getToken`) and pass it to `KurozoraKit.Builder`:

```kotlin
import kurozorakit.api.AccountUser
import kurozorakit.api.TokenProvider
import kurozorakit.core.KurozoraKit

class MyTokenProvider : TokenProvider {
    override suspend fun saveToken(user: AccountUser) {
        // Persist user.token and profile metadata securely (e.g., EncryptedSharedPreferences / DataStore)
    }

    override suspend fun getToken(): String? {
        // Return the stored Bearer token, or null if signed out
        return null
    }
}

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .userAgent(userAgent)
    .tokenProvider(MyTokenProvider())
    .build()

// Sign in — token is automatically saved via TokenProvider
kurozoraKit.auth()
    .signIn(email = "user@example.com", password = "your_password")
    .onSuccess { /* handle SignInResult (Success or TwoFactorRequired) */ }
```

For full details, see the [Kotlin Authentication guide](/sdk-kotlin/authentication).

## Security Best Practices

::: warning Keep Credentials Secret
Never embed user Bearer tokens in source code, URLs, logs, or public version control.
:::

- **Store tokens securely** — Use Apple Keychain on iOS/macOS and EncryptedSharedPreferences / Tink-encrypted DataStore on Android
- **Use HTTPS only** — All API calls must go over TLS (enforced by both SDKs)
- **Handle `401` and `403` gracefully** — Verify API key headers on `401` (`40001`), and prompt re-authentication on `403` (`40003`) if a Bearer token was revoked
- **Use scoped tokens for integrations** — Issue minimal-ability tokens (such as `scrobble`) for third-party tools instead of reusing primary session tokens
- **Revoke unused sessions** — Clean up stale device sessions via `/v1/me/sessions`
