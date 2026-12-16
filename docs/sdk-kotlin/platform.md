---
description: Implement the Platform interface and configure UserAgent in KurozoraKit v2.0.0 for Android, JVM Desktop, and Mock Mode.
---

# Platform & UserAgent

The `Platform` interface supplies device and operating system metadata used by authentication and session endpoints, while `UserAgent` formats the `User-Agent` and `X-Client-ID` HTTP headers attached to every request.

## `Platform` Interface

Defined in `:api` at `kurozorakit.api.Platform`:

```kotlin
interface Platform {
    val platform: String
    val platformVersion: String
    val deviceVendor: String
    val deviceModel: String
}
```

| Property | Type | Description | Example |
|----------|------|-------------|---------|
| `platform` | `String` | Name of the operating system | `"Android"`, `"Windows"`, `"macOS"`, `"Linux"` |
| `platformVersion` | `String` | Version of the operating system | `"14"`, `"15"` |
| `deviceVendor` | `String` | Manufacturer of the device | `"Samsung"`, `"Google"`, `"Apple"` |
| `deviceModel` | `String` | Specific model name | `"SM-S928B"`, `"Pixel 9"` |

This metadata is used in two ways:

1. **Sent on sign-in requests** — `AuthRepository.signIn()` sends `platform`, `platform_version`, `device_vendor`, and `device_model` so users can inspect active sessions in their account settings.
2. **Available via `KurozoraApiClient`** — Accessible as `apiClient.platform` for custom integrations or repositories.

::: tip Automatic `MockPlatform` in Mock Mode
When `Builder.mockMode(true)` or `KurozoraKit.mock()` is used without an explicit `.platform(...)` call, KurozoraKit automatically supplies `kurozorakit.core.mock.MockPlatform` (`Android 15`, `KurozoraMock Simulator`).
:::

## Android Implementation

```kotlin
import android.os.Build
import kurozorakit.api.Platform

object AndroidPlatform : Platform {
    override val platform = "Android"
    override val platformVersion = Build.VERSION.RELEASE   // e.g., "15"
    override val deviceVendor = Build.MANUFACTURER         // e.g., "Google"
    override val deviceModel = Build.MODEL                 // e.g., "Pixel 9"
}
```

## Desktop JVM Implementation

```kotlin
import kurozorakit.api.Platform
import java.net.InetAddress

object DesktopPlatform : Platform {
    override val platform: String = when {
        System.getProperty("os.name")?.lowercase()?.contains("mac") == true -> "macOS"
        System.getProperty("os.name")?.lowercase()?.contains("win") == true -> "Windows"
        System.getProperty("os.name")?.lowercase()?.contains("nix") == true ||
            System.getProperty("os.name")?.lowercase()?.contains("nux") == true -> "Linux"
        else -> System.getProperty("os.name") ?: "JVM"
    }

    override val platformVersion: String
        get() = System.getProperty("os.version") ?: "unknown"

    override val deviceVendor: String
        get() = System.getProperty("java.vm.vendor") ?: "unknown"

    override val deviceModel: String
        get() = try {
            "${InetAddress.getLocalHost().hostName} / ${System.getProperty("os.arch")}"
        } catch (_: Exception) {
            System.getProperty("os.arch") ?: "unknown"
        }
}
```

## `UserAgent`

Defined in `:shared` at `kurozorakit.shared.UserAgent`:

```kotlin
class UserAgent(
    private val appName: String = "",
    private val appVersion: String = "",
    private val appID: String = "",
    private val platformName: String = "",
    private val platformVersion: String = "",
)
```

| Property | Getter | Description | Example |
|----------|--------|-------------|---------|
| `appName` | `getAppName()` | Display name of your application (defaults to `"KurozoraKit"` if blank) | `"MyKurozoraApp"` |
| `appVersion` | `getAppVersion()` | Semantic version of your application (defaults to `"1.0.0"` if blank) | `"2.1.0"` |
| `appID` | `getAppID()` | Bundle identifier or Android package name | `"com.example.kurozora"` |
| `platformName` | `getPlatformName()` | Target platform name (defaults to `"Android"` if blank) | `"Android"`, `"Desktop"` |
| `platformVersion` | `getPlatformVersion()` | Target OS/runtime version (defaults to `"1"` if blank) | `"15"`, `"21"` |

### HTTP Headers Sent Automatically

`KurozoraApiClient` automatically attaches both `User-Agent` and (whenever `userAgent.getAppID()` is non-blank) `X-Client-ID` to every outgoing request:

```text
User-Agent: MyKurozoraApp/2.1.0 (com.example.kurozora; Android 15) KtorClient/3.2.2
X-Client-ID: com.example.kurozora
```

If `appID` is omitted or blank, `X-Client-ID` is omitted and the `User-Agent` format simplifies to:

```text
User-Agent: MyKurozoraApp/2.1.0 (Android 15) KtorClient/3.2.2
```

## Complete Examples

### Android

```kotlin
import android.os.Build
import kurozorakit.api.Platform
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import kurozorakit.shared.logging.LogLevel

object AppPlatform : Platform {
    override val platform = "Android"
    override val platformVersion = Build.VERSION.RELEASE
    override val deviceVendor = Build.MANUFACTURER
    override val deviceModel = Build.MODEL
}

val userAgent = UserAgent(
    appName = "MyApp",
    appVersion = BuildConfig.VERSION_NAME,
    appID = BuildConfig.APPLICATION_ID,
    platformName = "Android",
    platformVersion = Build.VERSION.RELEASE
)

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AppPlatform)
    .userAgent(userAgent)
    .logLevel(LogLevel.DEBUG)
    .build()
```

### Desktop JVM

```kotlin
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import kurozorakit.shared.logging.LogLevel

val userAgent = UserAgent(
    appName = "MyDesktopApp",
    appVersion = "1.0.0",
    appID = "com.example.desktopapp",
    platformName = DesktopPlatform.platform,
    platformVersion = DesktopPlatform.platformVersion
)

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(System.getenv("KUROZORA_API_KEY") ?: "")
    .platform(DesktopPlatform)
    .userAgent(userAgent)
    .logLevel(LogLevel.INFO)
    .build()
```

## Best Practices

1. **Always provide accurate platform info** — Users see their signed-in devices in active sessions management.
2. **Pass your package name as `appID`** — Ensures `X-Client-ID` uniquely identifies your app in API analytics and support diagnostics.
3. **Keep `appVersion` in sync with releases** — Bind it to `BuildConfig.VERSION_NAME` so server logs match your release versions.
4. **Match `platformName` and `platform`** — Keep `UserAgent.platformName` aligned with `Platform.platform`.

## Next Steps

- [Configuration](/sdk-kotlin/configuration) — All `Builder` options and DI examples
- [Authentication](/sdk-kotlin/authentication) — Sign-in, 2FA, and active session management
