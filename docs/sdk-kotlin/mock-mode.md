---
description: Use KurozoraKit v2.0.0's built-in offline Mock Mode (KurozoraKit.mock(), KurozoraMockConfig, KurozoraMockState) and custom HttpClientEngine injection for unit tests, UI tests, and Compose Previews.
---

# Offline Mock Mode & Testing

KurozoraKit v2.0.0 ships with a stateful, in-memory mock backend (`KurozoraMockEngine` + `KurozoraMockState`) pre-seeded with realistic anime, manga, games, characters, people, studios, songs, episodes, reviews, feed messages, parental guide entries, and user state. Every repository works end-to-end with zero network calls and no API key.

## Quick Start with `KurozoraKit.mock()`

Use the `KurozoraKit.mock { ... }` factory for instant offline usage:

```kotlin
import kurozorakit.core.KurozoraKit

val kit = KurozoraKit.mock()

// Works across all repositories with stateful mutations!
val show = kit.show().getShow("1").getOrNull()?.data?.first()
println(show?.attributes?.title) // "One Piece"
```

When mock mode is enabled:
- `platform` automatically defaults to `MockPlatform` (`Android 15`, `KurozoraMock Simulator`) if omitted.
- `apiKey` defaults to `"mock-api-key"`.
- `maxRetries` defaults to `0` (so simulated errors fail immediately without retry delays).
- `consoleLogging` is disabled by default in `KurozoraKit.mock()` to keep test output clean.

## Configuring `Builder.mockMode()` & `KurozoraMockConfig`

You can also enable mock mode on `KurozoraKit.Builder` (for example, when combining it with `isOnline`, `onSessionExpired`, or a custom `TokenProvider`):

```kotlin
val kit = KurozoraKit.Builder()
    .tokenProvider(testTokenProvider)
    .onSessionExpired { sessionExpiredCount++ }
    .mockMode(enabled = true) {
        latencyMs = 150L
        jitterMs = 50L
        errorRate = 0.0
        requireAuthForMeEndpoints = true
        requireTwoFactorOnSignIn = false
    }
    .build()
```

### `KurozoraMockConfig` DSL Reference

| Property / Function | Default | Description |
|---------------------|---------|-------------|
| `latencyMs: Long` | `0L` | Base artificial network delay in milliseconds applied to every simulated request |
| `jitterMs: Long` | `0L` | Random extra delay (`0..jitterMs`) simulating network jitter |
| `errorRate: Double` | `0.0` | Probability (`0.0..1.0`) of injecting HTTP `500` responses for chaos/resilience testing |
| `requireAuthForMeEndpoints: Boolean` | `false` | When `true`, `me/*` and authenticated mutations require an `Authorization: Bearer ...` header and return `401` otherwise |
| `requireTwoFactorOnSignIn: Boolean` | `false` | When `true`, `auth().signIn()` returns `SignInResult.RequiresTwoFactor` so you can test the 2FA challenge flow |
| `state: KurozoraMockState?` | `null` | Supply a pre-configured `KurozoraMockState` instance (defaults to a freshly seeded state) |
| `overrideStatus(pathContains, statusCode)` | — | Forces any request whose relative path contains `pathContains` to return `statusCode` (`401`, `403`, `404`, `429`, `500`, etc.) |
| `onRoute(pathContains, handler)` | — | Registers a custom `MockRouteHandler` evaluated before default mock routes |

### Simulating Error Statuses (`overrideStatus`)

```kotlin
val kit = KurozoraKit.mock {
    overrideStatus("anime/999", 404)
    overrideStatus("me/library", 429)
    overrideStatus("feed/home", 503)
}

val notFound = kit.show().getShow("999") // Result.Error(NotFoundError)
val rateLimited = kit.user().getMyLibrary(
    KKLibrary.Kind.SHOWS,
    KKLibrary.Status.INPROGRESS
) // Result.Error(RateLimitError)
```

### Custom Route Overrides (`onRoute`)

Intercept any route with a `MockRouteHandler` receiving `MockRequestContext` and mutable `KurozoraMockState`:

```kotlin
import kurozorakit.core.mock.MockRouteResponse

val kit = KurozoraKit.mock {
    onRoute("info") { request, state ->
        println("Intercepted ${request.method} /v1/${request.path} (auth=${request.isAuthenticated})")
        MockRouteResponse(
            statusCode = 200,
            body = """{"meta":{"version":"2.0.0","isMaintenanceModeEnabled":true}}"""
        )
    }
}
```

`MockRequestContext` exposes `method`, `path`, `queryParameters`, `formParameters`, `formParam(name)`, `textBody`, `headers`, and `isAuthenticated`.

## Inspecting & Resetting `kit.mockState`

Every mock `KurozoraKit` instance exposes `val mockState: KurozoraMockState?` (`null` for live API instances):

```kotlin
val kit = KurozoraKit.mock()

// Mutate via real repository APIs
kit.user().addToLibrary(KKLibrary.Kind.SHOWS, KKLibrary.Status.COMPLETED, listOf("1"))
kit.user().updateMyFavorites(KKLibrary.Kind.SHOWS, listOf("1"), isFavorited = true)

// Inspect recorded HTTP requests and stateful collections
val state = requireNotNull(kit.mockState)
assertTrue(state.recordedRequests.any { it.path.contains("me/library") })
assertTrue((KKLibrary.Kind.SHOWS.value to "1") in state.favorites)

// Restore clean initial seed between tests
state.reset()
```

Key mutable properties on `KurozoraMockState`:
- Seeded catalogs: `shows`, `literatures`, `games`, `characters`, `people`, `studios`, `songs`, `seasons`, `episodes`, `genres`, `themes`, `appThemes`, `users`, `exploreCategories`, `achievements`, `recaps`
- User & social state: `library`, `favorites`, `reminders`, `watchedEpisodeIds`, `followingUserIds`, `blockedUserIds`, `reviews`, `feedMessages`, `parentalGuideEntries`, `notifications`, `sessions`, `userSettings`
- Test diagnostics: `recordedRequests`, `withLock { ... }`, `reset()`

## Custom Ktor `HttpClientEngine` Injection

When you need low-level control over HTTP transport — such as Ktor's `MockEngine`, a custom proxy, or certificate pinning — inject any `HttpClientEngine` via `Builder.httpClientEngine(...)`:

```kotlin
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kurozorakit.core.KurozoraKit
import kurozorakit.core.mock.MockPlatform

val customEngine = MockEngine { request ->
    respond(
        content = """{"data":[]}""",
        status = HttpStatusCode.OK,
        headers = headersOf(HttpHeaders.ContentType, "application/json")
    )
}

val kit = KurozoraKit.Builder()
    .apiKey("test-key")
    .platform(MockPlatform)
    .httpClientEngine(customEngine)
    .maxRetries(0)
    .build()
```

## Unit Testing Example

```kotlin
import kotlinx.coroutines.test.runTest
import kurozorakit.core.KurozoraKit
import kurozorakit.data.models.misc.SignInResult
import kurozorakit.shared.Result
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertIs
import kotlin.test.assertTrue

class AuthTwoFactorTest {
    private lateinit var kit: KurozoraKit

    @BeforeTest
    fun setUp() {
        kit = KurozoraKit.mock {
            requireTwoFactorOnSignIn = true
        }
    }

    @Test
    fun `completes 2FA sign-in flow offline`() = runTest {
        val signIn = kit.auth().signIn("demo@kurozora.app", "password123")
        val challenge = assertIs<Result.Success<SignInResult>>(signIn).data
        val requires2fa = assertIs<SignInResult.RequiresTwoFactor>(challenge)

        val verify = kit.auth().submitTwoFactorChallenge(
            challengeToken = requires2fa.challengeToken,
            otp = "123456"
        )
        assertTrue(verify.isSuccess)
    }
}
```

## Jetpack Compose `@Preview` Example

Use `KurozoraKit.mock()` (or read directly from `KurozoraMockState().shows`) to populate rich Compose Previews without writing hand-crafted fixture builders:

```kotlin
import androidx.compose.runtime.Composable
import androidx.compose.ui.tooling.preview.Preview
import kurozorakit.core.mock.KurozoraMockState

@Preview(showBackground = true)
@Composable
fun ShowCardPreview() {
    val sampleShow = KurozoraMockState().shows.first() // "One Piece" with full metadata
    ShowCard(show = sampleShow)
}
```

## Next Steps

- [Error Handling](/sdk-kotlin/error-handling) — Test all 9 `KurozoraError` subtypes
- [Best Practices](/sdk-kotlin/best-practices) — Testing and DI strategies
- [Builder Pattern](/sdk-kotlin/builder-pattern) — Full `KurozoraKit.Builder` reference
