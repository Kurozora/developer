---
description: Configure KurozoraKit v2.0.0's multi-sink logging pipeline — ConsoleLogger, RotatingFileLogger (SIZE, DAILY, SIZE_AND_DAILY), MemoryBufferSink, custom sinks, and HTTP header redaction.
---

# Logging

KurozoraKit includes a thread-safe, multi-sink logging pipeline in `:shared` (`kurozorakit.shared.logging`) that routes SDK diagnostics, HTTP traffic, and your own application logs to console output, rotating log files, an in-memory ring buffer, or custom analytics sinks.

## Architecture Overview

Every log call creates an immutable `LogPacket` containing caller metadata (class, file, line number, thread name, timestamp) and dispatches it through `KurozoraLogger` to either a single `Logger` or a `CompositeLogger` fanning out to multiple sinks:

```text
KurozoraLogger.debug / info / warning / error
                   │
                   ▼
             CompositeLogger
        ┌──────────┼──────────┬───────────────┐
        ▼          ▼          ▼               ▼
  ConsoleLogger  Rotating   MemoryBuffer    Custom
   (ANSI/plain)  FileLogger    Sink        Logger(s)
                 (async IO) (ring buffer) (Crashlytics)
```

## `LogLevel` & `LogPacket`

```kotlin
package kurozorakit.shared.logging

enum class LogLevel(val value: Int) {
    VERBOSE(0),
    DEBUG(1),
    INFO(2),   // Default
    WARN(3),
    ERROR(4),
    ASSERT(5),
    NONE(6)
}

data class LogPacket(
    val timestamp: Instant,
    val level: LogLevel,
    val tag: String,
    val message: String,
    val throwable: Throwable? = null,
    val threadName: String = Thread.currentThread().name,
    val sourceClass: String? = null,
    val sourceFile: String? = null,
    val sourceLine: Int? = null
)
```

## Configuring Sinks via `KurozoraKit.Builder`

Configure all built-in and custom sinks directly on `KurozoraKit.Builder`:

```kotlin
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kurozorakit.core.KurozoraKit
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.RotationStrategy
import java.io.File

val loggingScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .logLevel(if (BuildConfig.DEBUG) LogLevel.DEBUG else LogLevel.WARN)
    .consoleLogging(BuildConfig.DEBUG)
    .fileLogging(
        path = File(context.filesDir, "logs/kurozora.log").absolutePath,
        maxSize = 5 * 1024 * 1024, // 5 MB (default)
        maxBackupFiles = 3,        // default: 3
        rotationStrategy = RotationStrategy.SIZE_AND_DAILY
    )
    .memoryBuffer(capacity = 500)
    .customSink(CrashlyticsLogger())
    .loggingScope(loggingScope)
    .build()
```

::: warning `fileLogging()` Requires a File Path and `loggingScope()`
1. Pass a **file path** (e.g. `"/path/to/logs/kurozora.log"`), not a directory path. Parent directories are created automatically.
2. You **must** also call `.loggingScope(...)` whenever `.fileLogging(...)` is enabled; omitting it throws `IllegalStateException` during `build()`.
:::

## Built-In Sinks

### 1. `ConsoleLogger`

Enabled by default (`consoleLogging(true)`). Automatically detects ANSI color support on Unix/macOS terminals and falls back to plain formatting elsewhere.

```kotlin
class ConsoleLogger(
    private var minLogLevel: LogLevel = LogLevel.INFO,
    private val output: PrintStream = System.out,
    private val useAnsi: Boolean = detectAnsiSupport()
) : Logger
```

### 2. `RotatingFileLogger` & `RotationStrategy`

Writes formatted log lines asynchronously on `Dispatchers.IO` using an unbounded `Channel`, flushing every `flushIntervalMs` (default `5000` ms) or when `bufferCapacity` (default `100` entries) is reached.

```kotlin
enum class RotationStrategy {
    SIZE,           // Rotates kurozora.log -> .1, .2, ... when length > maxFileSizeBytes
    DAILY,          // Writes kurozora_YYYY-MM-DD.log and rolls over at midnight
    SIZE_AND_DAILY  // Dated filenames plus size rotation within each day
}
```

When instantiating `RotatingFileLogger` manually, call `close()` during shutdown to stop its background writer cleanly.

### 3. `MemoryBufferSink` (Debug Overlays)

A thread-safe circular ring buffer storing the most recent `capacity` `LogPacket` entries (default `500`), exposing both a synchronous `snapshot()` and a reactive `logFlow: Flow<List<LogPacket>>` (backed by a `replay = 1` `SharedFlow`).

To read or observe the buffer in a Compose debug overlay, instantiate `MemoryBufferSink` yourself and pass it to `customSink(...)`:

```kotlin
import kurozorakit.shared.logging.MemoryBufferSink

val memorySink = MemoryBufferSink(capacity = 500)

val kurozoraKit = KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .logLevel(LogLevel.DEBUG)
    .customSink(memorySink)
    .build()

// Read current snapshot on demand (e.g., attach to a bug report)
val recentEntries: List<LogPacket> = memorySink.snapshot()

// Or observe live updates in Compose
@Composable
fun DebugLogOverlay(memorySink: MemoryBufferSink) {
    val logs by memorySink.logFlow.collectAsState(initial = memorySink.snapshot())

    LazyColumn {
        items(logs) { packet ->
            Text("[${packet.level}] ${packet.tag}: ${packet.message}")
        }
    }
}

// Clear buffered entries
memorySink.clear()
```

### 4. Custom Sinks (`Logger` Interface)

Implement `kurozorakit.shared.logging.Logger` to forward warnings/errors to Crashlytics, Sentry, Timber, or Android's `android.util.Log`:

```kotlin
import android.util.Log
import kurozorakit.shared.logging.LogLevel
import kurozorakit.shared.logging.LogPacket
import kurozorakit.shared.logging.Logger

class AndroidLogcatSink(
    private var minLevel: LogLevel = LogLevel.DEBUG
) : Logger {

    override fun log(packet: LogPacket) {
        if (packet.level.value < minLevel.value) return
        when (packet.level) {
            LogLevel.VERBOSE -> Log.v(packet.tag, packet.message, packet.throwable)
            LogLevel.DEBUG -> Log.d(packet.tag, packet.message, packet.throwable)
            LogLevel.INFO -> Log.i(packet.tag, packet.message, packet.throwable)
            LogLevel.WARN -> Log.w(packet.tag, packet.message, packet.throwable)
            LogLevel.ERROR -> Log.e(packet.tag, packet.message, packet.throwable)
            LogLevel.ASSERT -> Log.wtf(packet.tag, packet.message, packet.throwable)
            LogLevel.NONE -> Unit
        }
    }

    override fun getMinLogLevel(): LogLevel = minLevel

    override fun setMinLogLevel(level: LogLevel) {
        minLevel = level
    }
}
```

Register it on the builder:

```kotlin
KurozoraKit.Builder()
    .apiKey(BuildConfig.KUROZORA_API_KEY)
    .platform(AndroidPlatform)
    .consoleLogging(false)
    .customSink(AndroidLogcatSink(minLevel = LogLevel.DEBUG))
    .build()
```

## Direct Logging with `KurozoraLogger`

You can also log application events through the shared `KurozoraLogger` facade so they flow through the exact same configured sinks:

```kotlin
import kurozorakit.shared.logging.KurozoraLogger
import kurozorakit.shared.logging.LogLevel

KurozoraLogger.verbose("[Sync]", "Starting library sync")
KurozoraLogger.debug("[Sync]", "Loaded cursor=$cursor")
KurozoraLogger.info("[Sync]", "Synced 42 library entries")
KurozoraLogger.warning("[Sync]", "Retryable 503 received")
KurozoraLogger.error("[Sync]", "Unexpected failure", throwable)
KurozoraLogger.assertLog("[Sync]", "Invariant violated")

// Adjust log level dynamically at runtime
KurozoraLogger.setMinLogLevel(LogLevel.WARN)
```

## HTTP Traffic Logging & Automatic Redaction

`KurozoraApiClient` automatically gates Ktor's `Logging` plugin behind `LogLevel.DEBUG`:

- When `logLevel` is **`LogLevel.DEBUG`** or **`LogLevel.VERBOSE`**, full HTTP request/response headers and bodies are emitted to `KurozoraLogger.debug("[HTTP]", ...)`.
- When `logLevel` is **`LogLevel.INFO`** or higher (such as `LogLevel.WARN` in release builds), the Ktor `Logging` plugin is **not installed at all**, eliminating body buffering and string formatting overhead.
- Whenever HTTP logging is active, sensitive headers are **automatically redacted** before reaching any sink:
  - `Authorization: [REDACTED]`
  - `X-API-Key: [REDACTED]`
  - `Cookie: [REDACTED]`
  - `Set-Cookie: [REDACTED]`

::: tip Production Recommendation
Use `LogLevel.WARN` + `.consoleLogging(false)` in release builds, optionally paired with a `RotatingFileLogger` (or a `MemoryBufferSink` / custom Crashlytics sink) so you retain actionable diagnostics without overhead or console noise.
:::

## Next Steps

- [Configuration](/sdk-kotlin/configuration) — Full `KurozoraKit.Builder` guide
- [Best Practices](/sdk-kotlin/best-practices) — Production security and observability checklist
