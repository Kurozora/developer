---
description: Integrate Kurozora's social feed in Kotlin — home/explore timelines, posting, replies, quotes, re-shares, hearts, pins, reporting, and deletion.
---

# Feed & Social

KurozoraKit's social feed API lets users browse home and explore timelines, publish posts, reply, quote or re-share messages, heart and pin posts, and report abusive content.

## `FeedRepository` Overview

Accessed via `kurozoraKit.feed()`:

| Method | Return Type | Description |
|--------|-------------|-------------|
| `getHomeFeed(next, limit)` | `Result<FeedMessageResponse>` | Personalized home timeline |
| `getExploreFeed(next, limit)` | `Result<FeedMessageResponse>` | Global discovery / trending feed |
| `postFeedMessage(feedMessageRequest)` | `Result<FeedMessageResponse>` | Create a new post, reply, quote, or re-share |
| `getFeedMessage(messageId)` | `Result<FeedMessageResponse>` | Fetch a single feed message |
| `getFeedMessageReplies(messageId, next, limit)` | `Result<FeedMessageResponse>` | Fetch replies to a message |
| `getFeedMessageQuotes(messageId, next, limit, sort)` | `Result<FeedMessageResponse>` | Fetch quote re-shares |
| `getFeedMessageReShares(messageId, next, limit, sort)` | `Result<FeedMessageResponse>` | Fetch simple re-shares |
| `heartFeedMessage(messageId)` | `Result<FeedMessageUpdateResponse>` | Toggle heart/like |
| `pinFeedMessage(messageId)` | `Result<FeedMessageUpdateResponse>` | Toggle pin on user's profile |
| `updateFeedMessage(messageId, update)` | `Result<FeedMessageUpdateResponse>` | Edit message content/flags |
| `reportFeedMessage(messageId, reason, details)` | `Result<Unit>` | Report a message for moderation |
| `deleteFeedMessage(messageId)` | `Result<Unit>` | Permanently delete a message |

User-specific feeds are also available:

```kotlin
kurozoraKit.user().getMyFeedMessages(next, limit)         // Result<FeedMessageIdentityResponse>
kurozoraKit.auth().getUserFeedMessages(userId, next, limit) // Result<FeedMessageResponse>
```

## `FeedMessage` & `FeedMessageRequest`

### Character Limits

| Account Tier | Max Characters |
|--------------|----------------|
| Standard | `280` |
| Pro | `500` |
| Subscribed | `1000` |

Read the current user's limit dynamically with `FeedMessage.maxCharacterLimit`.

### Constructing `FeedMessageRequest`

```kotlin
@Serializable
data class FeedMessageRequest(
    val content: String,
    val parentIdentity: String? = null,
    val isReply: Boolean? = null,
    val isReShare: Boolean? = null,
    val isNSFW: Boolean = false,
    val isSpoiler: Boolean = false,
)
```

::: info Domain Validation Rules
- A message **cannot** have both `isReply = true` and `isReShare = true`.
- When `isReply == true` or `isReShare == true`, `parentIdentity` is required.
- Violating either rule throws `IllegalArgumentException` immediately.
:::

```kotlin
// New post
FeedMessageRequest(content = "Hello Kurozora!", isSpoiler = false, isNSFW = false)

// Reply
FeedMessageRequest(content = "Agreed!", parentIdentity = "msg-1", isReply = true)

// Quote re-share
FeedMessageRequest(content = "Must watch!", parentIdentity = "msg-1", isReShare = true)

// Simple re-share (empty comment)
FeedMessageRequest(content = "", parentIdentity = "msg-1", isReShare = true)
```

## Reading & Paginating Timelines

```kotlin
// Home timeline (authenticated)
kurozoraKit.feed().getHomeFeed(limit = 20)
    .onSuccess { response ->
        val messages = response.data
        val nextCursor = response.next
    }

// Global explore feed
kurozoraKit.feed().getExploreFeed(limit = 20)
    .onSuccess { response ->
        response.data.forEach { println(it.attributes.content) }
    }
```

## Message Detail, Replies, Quotes & ReShares

Replies are flat within a single level:

```text
FeedMessage (parent)
├── FeedMessage (reply 1)
├── FeedMessage (reply 2)
└── FeedMessage (reply 3)
```

```kotlin
// Single message
kurozoraKit.feed().getFeedMessage("message-id")

// Replies
kurozoraKit.feed().getFeedMessageReplies(messageId = "message-id", limit = 25)

// Quotes & Re-shares with sort order (ReSharesSortType.default, NEWEST, OLDEST)
kurozoraKit.feed().getFeedMessageQuotes(messageId = "message-id", sort = ReSharesSortType.NEWEST)
kurozoraKit.feed().getFeedMessageReShares(messageId = "message-id", sort = ReSharesSortType.OLDEST)
```

## Social Interactions & Moderation

### Heart & Pin

```kotlin
kurozoraKit.feed().heartFeedMessage("message-id")
    .onSuccess { update ->
        println("Hearted: ${update.data.isHearted}")
    }

kurozoraKit.feed().pinFeedMessage("message-id")
    .onSuccess { update ->
        println("Pinned: ${update.data.isPinned}")
    }
```

### Reporting a Feed Message

Report inappropriate messages with a standardized `ReportReason`. Provide `details` when additional context is needed (required when `reason == ReportReason.OTHER`):

```kotlin
import kurozorakit.data.enums.ReportReason

kurozoraKit.feed().reportFeedMessage(
    messageId = "message-id",
    reason = ReportReason.SPAM,
    details = "Repeated promotional links"
).onSuccess {
    showSnackbar("Report submitted for review")
}.onError { error ->
    showSnackbar("Could not report message: ${error.message}")
}
```

### Updating & Deleting Messages

```kotlin
// Edit message
kurozoraKit.feed().updateFeedMessage(
    messageId = "message-id",
    update = FeedMessageRequest(
        content = "Updated post content",
        isNSFW = false,
        isSpoiler = true
    )
)

// Delete message
kurozoraKit.feed().deleteFeedMessage("message-id")
```

::: warning Permanent Deletion
`deleteFeedMessage()` permanently removes the message and cannot be undone. Prompt the user for confirmation before calling it.
:::

## ViewModel Example with Pull-to-Refresh & Optimistic Hearts

```kotlin
class FeedViewModel(private val kit: KurozoraKit) : ViewModel() {

    data class FeedUiState(
        val messages: List<FeedMessage> = emptyList(),
        val isLoading: Boolean = false,
        val isRefreshing: Boolean = false,
        val error: String? = null,
        val hasMore: Boolean = true,
    )

    private val _uiState = MutableStateFlow(FeedUiState())
    val uiState: StateFlow<FeedUiState> = _uiState.asStateFlow()
    private var nextCursor: String? = null

    fun loadInitial() {
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, error = null) }
            fetchPage(next = null)
        }
    }

    fun refresh() {
        viewModelScope.launch {
            _uiState.update { it.copy(isRefreshing = true) }
            nextCursor = null
            fetchPage(next = null)
            _uiState.update { it.copy(isRefreshing = false) }
        }
    }

    fun loadMore() {
        val cursor = nextCursor ?: return
        if (_uiState.value.isLoading) return
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            fetchPage(next = cursor)
        }
    }

    private suspend fun fetchPage(next: String?) {
        kit.feed().getHomeFeed(next = next, limit = 20)
            .onSuccess { response ->
                nextCursor = response.next
                _uiState.update {
                    it.copy(
                        messages = if (next == null) response.data else it.messages + response.data,
                        isLoading = false,
                        hasMore = response.next != null,
                    )
                }
            }
            .onError { error ->
                _uiState.update { it.copy(isLoading = false, error = error.message) }
            }
    }
}
```

## Best Practices

1. **Enforce `FeedMessage.maxCharacterLimit` in the composer** — Show a live character counter before submitting.
2. **Respect `isSpoiler` and `isNSFW` flags** — Blur or collapse flagged messages until tapped.
3. **Use optimistic UI for hearts and pins** — Update UI state immediately and roll back on `Result.Error`.
4. **Always wire `reportFeedMessage()`** — Give users a quick way to flag spam or spoilers.

## Next Steps

- [Authentication](/sdk-kotlin/authentication) — User sessions, follows, and blocks
- [Real-Time WebSockets](/sdk-kotlin/realtime) — Receive live notification events (<Badge type="tip" text="Next / master" />)
