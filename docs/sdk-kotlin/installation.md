---
description: Install KurozoraKit v2.0.0 from Maven Central in Android or JVM projects with Gradle, Version Catalogs, and R8/ProGuard rules.
---

# Installation

This guide walks through adding KurozoraKit `2.0.0` to your Android or JVM project.

## Requirements

Before installing KurozoraKit, ensure your project meets these requirements:

- **Kotlin**: `2.2.0` or higher
- **Android**: API level `21+` (Android 5.0+) — note that the official Kurozora Android app targets `minSdk = 26`, while the SDK itself supports `21+`
- **JVM / JDK**: `17` or higher
- **Build System**: Gradle `8.0+`

## Gradle Setup

### Step 1: Add Repository

Add Maven Central to your project's `settings.gradle.kts`:

```kotlin
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral() // KurozoraKit is published here
    }
}
```

### Step 2: Add Dependency

Add the umbrella KurozoraKit artifact to your module's `build.gradle.kts`:

```kotlin
dependencies {
    implementation("app.kurozora:kurozorakit:2.0.0")
}
```

If you only need specific modules, you can include any of the 5 submodules individually:

```kotlin
dependencies {
    implementation("app.kurozora:kurozorakit-api:2.0.0")
    implementation("app.kurozora:kurozorakit-core:2.0.0")
    implementation("app.kurozora:kurozorakit-data:2.0.0")
    implementation("app.kurozora:kurozorakit-domain:2.0.0")
    implementation("app.kurozora:kurozorakit-shared:2.0.0")
}
```

::: info Removed in v2.0.0
The `kurozorakit-store` module (Store5 + SQLDelight) was removed in v2.0.0. If you are upgrading from v1.x, see the [Migration Guide (v1.x → v2.0)](/sdk-kotlin/migration-v2).
:::

### Step 3: Enable Kotlin Serialization

KurozoraKit uses Kotlinx Serialization for JSON parsing. If your own code serializes Kurozora models (for example, persisting `AccountUser` or caching responses), apply the plugin in your `build.gradle.kts`:

```kotlin
plugins {
    kotlin("plugin.serialization") version "2.2.0"
}
```

### Step 4: Configure Java 17 Compatibility

Ensure your project targets Java 17:

```kotlin
android {
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}
```

For pure JVM projects, configure the Kotlin JVM toolchain:

```kotlin
kotlin {
    jvmToolchain(17)
}
```

## Complete `build.gradle.kts` Example

```kotlin
plugins {
    id("com.android.application")
    kotlin("android")
    kotlin("plugin.serialization") version "2.2.0"
}

android {
    namespace = "com.example.myapp"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.example.myapp"
        minSdk = 21
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // KurozoraKit v2.0.0
    implementation("app.kurozora:kurozorakit:2.0.0")

    // Android essentials
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")

    // Coroutines (Android Main dispatcher)
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.2")
}
```

## ProGuard / R8 Configuration

If you enable code shrinking or obfuscation with R8/ProGuard, add these rules to `proguard-rules.pro`:

```text
# KurozoraKit
-keep class kurozorakit.** { *; }
-keepclassmembers class kurozorakit.** { *; }

# Kotlinx Serialization
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Ktor & Coroutines
-keep class io.ktor.** { *; }
-keep class kotlinx.coroutines.** { *; }
```

## Permissions (Android)

Add the required network permissions to `AndroidManifest.xml`:

```xml
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- Required for API requests -->
    <uses-permission android:name="android.permission.INTERNET" />
    <!-- Recommended: for feeding connectivity state into Builder.isOnline() -->
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        ...>
    </application>
</manifest>
```

## Version Catalog (Optional)

If you use Gradle Version Catalogs, add KurozoraKit to `gradle/libs.versions.toml`:

```toml
[versions]
kurozorakit = "2.0.0"
kotlin = "2.2.0"
coroutines = "1.10.2"
kotlinx-serialization = "1.9.0"

[libraries]
kurozorakit = { module = "app.kurozora:kurozorakit", version.ref = "kurozorakit" }
kotlinx-coroutines-android = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-android", version.ref = "coroutines" }

[plugins]
kotlin-serialization = { id = "org.jetbrains.kotlin.plugin.serialization", version.ref = "kotlin" }
```

Then reference it in `build.gradle.kts`:

```kotlin
plugins {
    alias(libs.plugins.kotlin.serialization)
}

dependencies {
    implementation(libs.kurozorakit)
    implementation(libs.kotlinx.coroutines.android)
}
```

## Verify Installation

Run a quick check to confirm KurozoraKit compiles and initializes properly:

```kotlin
import android.os.Build
import kurozorakit.api.Platform
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.UserAgent
import kurozorakit.shared.logging.LogLevel

object MyPlatform : Platform {
    override val platform = "Android"
    override val platformVersion = Build.VERSION.RELEASE
    override val deviceVendor = Build.MANUFACTURER
    override val deviceModel = Build.MODEL
}

val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key-here")
    .platform(MyPlatform)
    .userAgent(
        UserAgent(
            appName = "MyKurozoraApp",
            appVersion = "1.0.0",
            appID = "com.example.kurozora",
            platformName = "Android",
            platformVersion = Build.VERSION.RELEASE
        )
    )
    .logLevel(LogLevel.DEBUG)
    .build()

println("KurozoraKit version: ${KurozoraKit.version}")
```

::: tip Releases
Check the [GitHub Releases](https://github.com/Kurozora/kurozorakit-android/releases) page for the latest published artifact version.
:::

## Next Steps

- [Quick Start](/sdk-kotlin/quickstart) — Fetch your first anime catalog and display it in Compose
- [Configuration](/sdk-kotlin/configuration) — Explore retry policies, logging, offline checks, and DI setup
- [Mock Mode](/sdk-kotlin/mock-mode) — Try the SDK immediately without an API key
