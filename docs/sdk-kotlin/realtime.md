---
description: Real-time Laravel Reverb / Pusher v7 WebSocket client (KKWebSocket) for live Kurozora notifications and user presence — available on master after v2.0.0.
---

# Real-Time WebSockets <Badge type="tip" text="Next / master" />

::: info Availability Notice
`KKWebSocket`, `ReverbConfig`, `Builder.reverbConfig(...)`, `kit.webSocket()`, and `kit.authenticateBroadcastChannel(...)` were added on `master` after `2.0.0` and are **not** included in the Maven Central `2.0.0` artifact. They will be included in the next SDK release.
:::

KurozoraKit provides a built-in Laravel Reverb / Pusher protocol v7 WebSocket client (`KKWebSocket`) in `:core` for receiving real-time notifications, account state updates, library import progress, and user online presence.

## Capabilities

- **Handshake & Heartbeat** — Handles `pusher:connection_established` (tracking `activeSocketId`) and bidirectional `pusher:ping` / `pusher:pong`.
- **Private Channel Authorization** — Automatically authorizes `private-users.{userId}` via `POST /v1/broadcasting/auth` using your configured `TokenProvider`.
- **Reference-Counted Presence** — Multiple screens can subscribe/unsubscribe to `user-status.{userId}` safely without prematurely dropping another screen's subscription.
- **Lifecycle & Connectivity Aware** — Pauses sockets cleanly in the background or when offline and reconnects immediately when ready.
- **Jittered Exponential Backoff** — Automatically reconnects with jittered backoff and re-subscribes all active private and presence channels.

## Configuration (`ReverbConfig`)

Configure `ReverbConfig` on `KurozoraKit.Builder`:

```kotlin
import kurozorakit.core.KurozoraKit
import kurozorakit.core.realtime.ReverbConfig

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .tokenProvider(tokenProvider)
    .reverbConfig(
        ReverbConfig(
            host = "ws.kurozora.app",          // default
            port = 443,                        // default
            scheme = "wss",                    // default ("wss" or "ws")
            appKey = BuildConfig.REVERB_KEY,   // required for live Reverb server
            protocolVersion = 7,               // default
            clientName = "kurozorakit-android",// default
            clientVersion = KurozoraKit.version,
            heartbeatIntervalMs = 120_000L,    // default: 2 minutes
            initialReconnectBackoffMs = 1_000L,// default: 1 second
            maxReconnectBackoffMs = 60_000L,   // default: 60 seconds
        )
    )
    .build()
```

You can also update the configuration at runtime with `kurozoraKit.webSocket().updateConfig(newConfig)`.

## Connecting & Observing State

Access the lazily initialized client via `kurozoraKit.webSocket()`:

```kotlin
import kurozorakit.core.realtime.ReverbConnectionState

val ws = kurozoraKit.webSocket()

// Connect and automatically authorize + subscribe to private-users.{userId}
ws.connect(userId = currentUser.id)

// Observe connection state
// Values: DISCONNECTED, CONNECTING, CONNECTED, RECONNECTING
scope.launch {
    ws.connectionState.collect { state ->
        println("WebSocket state: $state (socketId=${ws.activeSocketId.value})")
    }
}

// Permanently disconnect (e.g., on sign-out)
ws.disconnect()
```

Calling `ws.connect(userId = null)` connects anonymously (useful for public `user-status.{id}` presence without subscribing to a private user channel). Calling `ws.connect(userId = newId)` while already connected switches the private channel cleanly without dropping the socket.

## Collecting Real-Time Events

### Notification & Account Events (`notificationEvents`)

`ws.notificationEvents` is a hot `SharedFlow<UserNotificationEvent>` delivering typed events from `private-users.{userId}`:

```kotlin
import kurozorakit.core.realtime.UserNotificationEvent

scope.launch {
    ws.notificationEvents.collect { event ->
        when (event) {
            is UserNotificationEvent.NotificationReceived -> {
                // Full UserNotification when included, plus notificationId & rawData
                val notif = event.notification
                showInAppNotification(notif, event.notificationId)
            }
            is UserNotificationEvent.NotificationRead -> {
                if (event.markAll) clearUnreadBadge()
                else markReadLocally(event.notificationIds)
            }
            is UserNotificationEvent.NotificationDeleted -> {
                if (event.clearAll) clearNotificationsLocally()
                else removeNotificationsLocally(event.notificationIds)
            }
            is UserNotificationEvent.UserStateChanged -> {
                // Trigger delta sync when library/settings changed on another device
                triggerLibrarySync(event.stateVersion)
            }
            is UserNotificationEvent.LibraryImportProgressed -> {
                updateImportProgress(
                    progress = event.progress,
                    processed = event.processedCount,
                    total = event.totalCount,
                    status = event.status,
                    message = event.message
                )
            }
        }
    }
}
```

### User Presence Events (`userStatusEvents`)

Subscribe to any user's presence channel (`user-status.{userId}`) using reference-counted `subscribeUserStatus` / `unsubscribeUserStatus`:

```kotlin
// Subscribe when entering a profile or chat screen
ws.subscribeUserStatus(targetUserId)

// Collect live ActivityStatus updates (Online, Seen_Recently, Offline)
scope.launch {
    ws.userStatusEvents.collect { statusEvent ->
        println("User ${statusEvent.userId} is now ${statusEvent.status}")
    }
}

// Unsubscribe when leaving the screen
ws.unsubscribeUserStatus(targetUserId)
```

In Jetpack Compose, manage presence subscriptions with `DisposableEffect`:

```kotlin
@Composable
fun UserProfileHeader(userId: String, ws: KKWebSocket) {
    DisposableEffect(userId) {
        ws.subscribeUserStatus(userId)
        onDispose {
            ws.unsubscribeUserStatus(userId)
        }
    }
    // Render presence badge...
}
```

## App Lifecycle & Connectivity Integration

Hook `KKWebSocket` into Android's `ProcessLifecycleOwner` and `ConnectivityManager` to preserve battery and reconnect reliably:

```kotlin
import androidx.lifecycle.DefaultLifecycleObserver
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.ProcessLifecycleOwner

class WebSocketLifecycleObserver(
    private val ws: KKWebSocket
) : DefaultLifecycleObserver {

    override fun onStart(owner: LifecycleOwner) {
        ws.onForeground()
    }

    override fun onStop(owner: LifecycleOwner) {
        ws.onBackground()
    }
}

// Register once in Application.onCreate()
ProcessLifecycleOwner.get().lifecycle.addObserver(
    WebSocketLifecycleObserver(kurozoraKit.webSocket())
)

// Forward network changes from ConnectivityManager.NetworkCallback
connectivityMonitor.observe { isOnline ->
    kurozoraKit.webSocket().onConnectivityChanged(isOnline)
}
```

## Manual Broadcast Channel Authorization

If you need to authorize a custom private or presence channel directly against `POST /v1/broadcasting/auth`, use `KurozoraKit.authenticateBroadcastChannel`:

```kotlin
val authResult = kurozoraKit.authenticateBroadcastChannel(
    channelName = KKWebSocket.privateUserChannel(userId),
    socketId = socketId
)

authResult.onSuccess { payload ->
    println("Signed auth token: ${payload.auth}")
}
```

## Testing Without Real Sockets

`KKWebSocket` accepts a `WebSocketTransport` (`fun interface`) returning a `WebSocketSessionHandle`, enabling deterministic unit tests of handshakes, heartbeats, channel re-subscription, and backoff without opening real network sockets.

## Next Steps

- [Configuration](/sdk-kotlin/configuration) — Configure `reverbConfig` on `KurozoraKit.Builder`
- [Authentication](/sdk-kotlin/authentication) — Bearer token handling for private broadcast auth
- [Library System](/sdk-kotlin/library) — Pair `UserStateChanged` events with `syncMyLibrary()`
