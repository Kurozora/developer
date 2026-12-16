---
description: Contribution workflow, local development setup, code style, commit conventions, and testing guidelines for all Kurozora repositories.
---

# Contributing

Contributions to Kurozora are always welcome! This guide covers the workflow and setup for all repositories in the Kurozora organization.

## Getting Started

1. **Fork** the repository you want to contribute to
2. **Clone** your fork locally
3. **Create a branch** from `master` with a descriptive name
4. **Make your changes** following the guidelines below
5. **Submit a Pull Request** back to the original repository

## Repositories

| Repository | Language / Stack | Description |
|------------|------------------|-------------|
| [kurozora-web](https://github.com/Kurozora/kurozora-web) | PHP 8.5 (Laravel 12) | Backend API and web frontend |
| [kurozora-app](https://github.com/Kurozora/kurozora-app) | Swift 5/6 | Native iOS, macOS, and watchOS application |
| [kurozora-android](https://github.com/Kurozora/kurozora-android) | Kotlin 2.2 (Jetpack Compose) | Native Android application (`:app`) |
| [KurozoraKit](https://github.com/Kurozora/KurozoraKit) | Swift 6.1 tools | Official Swift SDK |
| [kurozorakit-android](https://github.com/Kurozora/kurozorakit-android) | Kotlin 2.2+ | Official Kotlin SDK (Android & JVM) |
| [developer](https://github.com/Kurozora/developer) | VitePress | This documentation site |

## Development Setup

### `kurozora-web` (Laravel)

```bash
git clone https://github.com/Kurozora/kurozora-web.git
cd kurozora-web
composer install
cp .env.example .env  # Configure your database, Redis, Meilisearch, and Reverb
php artisan key:generate
php artisan migrate
php artisan serve
```

Run tests with `php artisan test`.

### `kurozora-app` (Swift)

```bash
git clone https://github.com/Kurozora/kurozora-app.git
cd kurozora-app
pod install  # Install CocoaPods dependencies
open Kurozora.xcworkspace
```

The app uses SwiftLint (`brew install swiftlint`). No commit should introduce lint warnings or errors.

### `kurozora-android` (Native Android)

```bash
git clone https://github.com/Kurozora/kurozora-android.git
cd kurozora-android
./gradlew assembleDebug
```

`kurozora-android` is a single-module (`:app`) native Android application built with Kotlin 2.2, Jetpack Compose, and Material 3 (`minSdk 26`, `targetSdk 36`). Open in Android Studio Ladybug or Meerkat+.

### `KurozoraKit` (Swift SDK)

```bash
git clone https://github.com/Kurozora/KurozoraKit.git
cd KurozoraKit
swift build
swift test
```

Generate DocC documentation:

```bash
swift package --disable-sandbox generate-documentation
```

### `kurozorakit-android` (Kotlin SDK)

```bash
git clone https://github.com/Kurozora/kurozorakit-android.git
cd kurozorakit-android
./gradlew build
LC_ALL=C.UTF-8 ./gradlew dokkaHtmlMultiModule --no-daemon  # Generate multi-module Dokka documentation
```

### `developer` (This Site)

```bash
git clone https://github.com/Kurozora/developer.git
cd developer
npm install
npm run docs:dev    # Start dev server at localhost:5173
npm run docs:build  # Build for production
```

## Code Style

### Swift
- Follow the [Swift API Design Guidelines](https://swift.org/documentation/api-design-guidelines/)
- Use SwiftLint with the project's `.swiftlint.yml`
- Use `async`/`await` over completion handlers
- Mark public types as `Sendable`

### Kotlin
- Follow the [Kotlin Coding Conventions](https://kotlinlang.org/docs/coding-conventions.html)
- Use `sealed class` / `sealed interface` for state and error modeling
- Prefer coroutines and `Flow` over callbacks
- Use `Result<T>` for API responses

### PHP (Laravel)
- Follow PSR-12 coding standards
- Use Laravel Pint / Duster for formatting
- Write feature tests for new API endpoints
- Use Eloquent for database queries

## Commit Messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat(api): add playback scrobble endpoints
fix(kotlin-sdk): normalize pagination cursor URLs
docs(developer): update API v1.15.0 endpoint reference
chore(ci): update GitHub Actions workflow
```

## Pull Request Process

1. Ensure your PR has a clear title and description
2. Reference any related issues (e.g., `Fixes #123`)
3. Add tests for new functionality
4. Update documentation if applicable
5. Ensure all CI checks pass:
   - **Swift SDK:** SwiftLint + unit tests
   - **Kotlin SDK:** Unit tests + multi-module Dokka build
   - **Web:** PHPUnit + Larastan + Duster (TLint + PHP CS Fixer)
6. Request a review from a maintainer

## Testing Guidelines

### Swift SDK
- Write unit tests using XCTest
- Mock `KKNetworkClient` by injecting a custom `URLSession`
- Test both success and error paths
- Use `async`/`await` in all test methods

### Kotlin SDK
- Use JUnit 5 with `kotlinx-coroutines-test` (`runTest`)
- Use the built-in `KurozoraKit.mock()` / `KurozoraMockEngine` or injectable `HttpClientEngine` for deterministic offline tests
- Test `Result<T>` success and all relevant `KurozoraError` paths

### API (Laravel)
- Write feature tests for new endpoints
- Test validation rules, `X-API-Key` / `X-Client-ID`, Bearer auth, and `423` timeout guards
- Aim for 80%+ test coverage on new code

## Reporting Issues

- Use the appropriate repository's GitHub Issues
- Provide steps to reproduce, expected behavior, and actual behavior
- Include device/OS/SDK version information
- Attach screenshots or logs when relevant
- Use the provided issue templates

## Code of Conduct

All contributors are expected to follow our Code of Conduct. Be respectful, constructive, and inclusive in all interactions. Need help? Join us on [Discord](https://discord.gg/IijDhE6).

## License

By contributing, you agree that your contributions will be licensed under the same license as the project (MIT for SDKs and docs, GPL-3.0 for apps and web).
