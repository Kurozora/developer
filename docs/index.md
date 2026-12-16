---
layout: home

hero:
  name: Kurozora Developer
  text: Build Powerful Apps
  tagline: Integrate your apps with the Kurozora platform using our API and official SDKs for Swift and Kotlin.
  image:
    src: /KurozoraKit.png
    alt: KurozoraKit
  actions:
    - theme: brand
      text: Get Started
      link: /guide/getting-started
    - theme: alt
      text: Swift Quick Start
      link: /sdk-swift/quickstart
    - theme: alt
      text: Kotlin Quick Start
      link: /sdk-kotlin/quickstart

features:
  - icon: 🌐
    title: Kurozora API
    details: RESTful API v1.15.0 powered by Laravel 12, PHP 8.5 & Octane. Top-level cursor and page pagination, API Key + Bearer auth, and per-endpoint rate limiting.
    link: /api/
    linkText: Explore API

  - icon: 🍎
    title: KurozoraKit (Swift)
    details: First-party Swift 6 SDK (v2.2.0) with async/await, native URLSession networking, Keychain integration, Laravel Reverb / Pusher-compatible WebSocket real-time events, and DocC reference. For iOS 15+, macOS 12+, watchOS 10+.
    link: /sdk-swift/
    linkText: Swift Docs

  - icon: 🤖
    title: KurozoraKit (Kotlin)
    details: Multi-module Kotlin 2.2+ SDK (v2.0.0) with 5 modules, Ktor 3.2, kotlinx.serialization, coroutines, 27+ repository interfaces, multi-sink logging, and built-in offline mock mode. Published on Maven Central. For Android API 21+ and JVM 17+.
    link: /sdk-kotlin/
    linkText: Kotlin Docs

  - icon: 📚
    title: Massive Catalog
    details: Thousands of anime, manga, games, and music entries with detailed metadata including episodes, seasons, characters, voice actors, studios, genres, themes, charts, and parental guides.

  - icon: 🔐
    title: API Key & Token Auth
    details: Secure authentication with API Key (X-API-Key + X-Client-ID), Bearer tokens (Sanctum), Sign in with Apple, two-factor authentication, and session & scoped token management.
    link: /api/authentication
    linkText: Auth Guide

  - icon: 🚀
    title: Open Source
    details: Fully open-source under MIT (SDKs) and GPL-3.0 (apps) licenses. Contribute on GitHub, join the Discord community, and help shape the future of the platform.
    link: /community
    linkText: Join Community
---
