---
description: Install KurozoraKit 2.2.0 via Swift Package Manager and review platform, Xcode, and Swift tools requirements.
---

# Installation

## Swift Package Manager

KurozoraKit is distributed exclusively through [Swift Package Manager](https://swift.org/package-manager).

### Xcode

1. Open your project in Xcode and go to **File → Add Package Dependencies...**
2. Enter the repository URL:

```text
https://github.com/Kurozora/KurozoraKit.git
```

3. Select **Up to Next Major Version** from `2.2.0` and add the **KurozoraKit** library product to your target.

### Package.swift

Alternatively, add KurozoraKit to your `Package.swift` dependencies:

```swift
// swift-tools-version: 6.1
import PackageDescription

let package = Package(
    name: "MyApp",
    platforms: [
        .iOS(.v15),
        .macOS(.v12),
        .watchOS(.v10)
    ],
    dependencies: [
        .package(url: "https://github.com/Kurozora/KurozoraKit.git", from: "2.2.0")
    ],
    targets: [
        .target(
            name: "MyApp",
            dependencies: ["KurozoraKit"]
        )
    ]
)
```

The package's minimum Swift tools version is **6.1**. KurozoraKit supports both Swift 5 and Swift 6 language modes.

## Version Requirements

| Dependency / Tool | Minimum Version |
|-------------------|-----------------|
| KurozoraKit | 2.2.0+ |
| Swift Tools | 6.1+ (Swift 5 & Swift 6 language modes) |
| Xcode | 16.3+ |
| KeychainAccess | 4.2.2+ |

## Supported Platforms

| Platform | Minimum Version |
|----------|-----------------|
| iOS | 15.0+ |
| macOS | 12.0+ (Monterey) |
| watchOS | 10.0+ |

## CocoaPods (Removed in v2.0.0)

::: warning CocoaPods Support Removed
CocoaPods support was **removed in KurozoraKit v2.0.0**. All v2.x releases are Swift Package Manager only. CocoaPods is only available for legacy v1.x releases and does not receive updates.
:::

If you are maintaining a legacy v1.x integration via CocoaPods, migrate to Swift Package Manager and follow the [Migration Guide (v2)](/sdk-swift/migration-v2).

## Next Steps

- [Quick Start](/sdk-swift/quickstart) — Initialize the client and run your first requests
- [Configuration](/sdk-swift/configuration) — Configure custom endpoints, Keychain, and realtime keys
