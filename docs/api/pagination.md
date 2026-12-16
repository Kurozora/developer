---
description: Cursor-based pagination, page-based search pagination, batch ID lookups, and Base64-encoded JSON filtering and sorting in the Kurozora API v1.15.0.
---

# Pagination & Filtering

The Kurozora API returns paginated collections with a **top-level `next` URL**. Depending on the endpoint, pagination uses either **cursor-based** or **page-based** parameters, and catalog index endpoints also support **batch `ids`** lookups.

## Pagination Modes

| Mode | Query Parameters | Where Used |
|------|------------------|------------|
| **Cursor-based** | `cursor`, `limit` (`1`–`100`, default `25`) | Most collection and relationship endpoints (library, feed, episodes, cast, reviews, followers, notifications, etc.) |
| **Page-based** | `page`, `limit` (`1`–`100`, default `25`) | `/v1/search` and catalog index endpoints delegating to Meilisearch (`/v1/anime`, `/v1/manga`, `/v1/games`, etc.) |
| **Batch IDs** | `ids` (up to `25` IDs) | Catalog and cast index endpoints for hydrating specific resources in a single request |

## Query Parameters

| Parameter | Type | Default | Limits | Description |
|-----------|------|---------|--------|-------------|
| `limit` | integer | `25` | `1`–`100` | Number of items returned per page |
| `cursor` | string | `null` | — | Opaque cursor token returned by the API (cursor-paginated routes) |
| `page` | integer | `1` | `>= 1` | Page number (search and search-backed index routes) |
| `ids` | string / array | — | Max `25` | Specific resource IDs to fetch in a single batch request |
| `filter` | string | — | Base64 JSON | Base64-encoded JSON filter object on `/v1/search` |
| `sort` | string | — | Base64 JSON | Base64-encoded JSON sort object on `/v1/search` |

::: info Treat `next` as Opaque
Do not construct or parse cursors manually. Always follow the top-level `next` URL returned in the previous response until it is `null`.
:::

## Response Format

Every paginated response returns a **top-level `next`** relative URL alongside `data` and `meta`:

```json
{
  "data": [
    { "id": "1", "type": "show", "href": "/v1/anime/1", "attributes": {} }
  ],
  "next": "/v1/anime/1/characters?limit=10&cursor=eyJpZCI6MTB9",
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  }
}
```

| Field | Description |
|-------|-------------|
| `next` | Relative URL for the next page, or `null` when you have reached the end of the collection |

## Iterating Through Pages

### Cursor-Based Example

```bash
# Initial request
curl -X GET "https://api.kurozora.app/v1/anime/1/characters?limit=10" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"

# Follow the top-level `next` URL returned in the response
curl -X GET "https://api.kurozora.app/v1/anime/1/characters?limit=10&cursor=eyJpZCI6MTB9" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"
```

### Page-Based Search Example

```bash
# Page 1
curl -X GET "https://api.kurozora.app/v1/search?scope=kurozora&types[]=shows&query=bebop&limit=10&page=1" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"

# Page 2 (or follow the top-level `next` URL)
curl -X GET "https://api.kurozora.app/v1/search?scope=kurozora&types[]=shows&query=bebop&limit=10&page=2" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"
```

### Batch ID Lookup Example

Fetch up to 25 specific items in one request:

```bash
curl -X GET "https://api.kurozora.app/v1/anime?ids[]=1&ids[]=2&ids[]=3" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"
```

## Filtering & Sorting (`/v1/search`)

`/v1/search` accepts **`filter`** and **`sort`** as **Base64-encoded JSON strings** (rather than `filter[field]=value` bracket query parameters).

For example, to filter shows by status and media type:

```json
{
  "status": 3,
  "media_type": 1
}
```

Encode the JSON payload to Base64 (`eyJzdGF0dXMiOjMsIm1lZGlhX3R5cGUiOjF9`) and pass it as the `filter` query parameter:

```bash
curl -X GET "https://api.kurozora.app/v1/search?scope=kurozora&types[]=shows&limit=25&filter=eyJzdGF0dXMiOjMsIm1lZGlhX3R5cGUiOjF9" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app"
```

Both official SDKs construct and Base64-encode `filter` and `sort` payloads automatically via strongly typed filter models. See [Swift Search](/sdk-swift/search) or [Kotlin Search](/sdk-kotlin/search).

## Best Practices

- **Start without `cursor`/`page`** — Omit pagination parameters on the initial request
- **Check `next == null`** — Stop iterating once the top-level `next` field is `null` (or absent)
- **Use sensible limits** — `limit=25` balances payload size and round-trip latency; stay within `1`–`100`
- **Use batch `ids`** — Hydrate up to 25 known resources in a single request instead of making 25 individual calls

## SDK Pagination

Both SDKs expose the next-page pointer directly on collection responses.

### Swift

```swift
let kurozoraKit = KurozoraKit(apiKey: "your-api-key")

// Initial request — no cursor
let firstPage = try await kurozoraKit.shows()
    .limit(25)
    .response()

print("Got \(firstPage.data.count) shows")

// Next page using `nextCursor`
if let nextCursor = firstPage.nextCursor {
    let secondPage = try await kurozoraKit.shows()
        .cursor(nextCursor)
        .limit(25)
        .response()

    print("Got \(secondPage.data.count) more shows")
}
```

### Kotlin

```kotlin
val kurozoraKit = KurozoraKit.Builder()
    .apiKey("your-api-key")
    .platform(platformInfo)
    .userAgent(userAgent)
    .build()

// Initial request — no next URL
kurozoraKit.show()
    .getShows(limit = 25)
    .onSuccess { response ->
        val shows = response.data
        val nextUrl = response.next

        // Next page using top-level `response.next`
        if (nextUrl != null) {
            kurozoraKit.show()
                .getShows(limit = 25, next = nextUrl)
                .onSuccess { nextResponse ->
                    val moreShows = nextResponse.data
                }
        }
    }
```
