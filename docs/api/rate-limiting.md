---
description: Per-endpoint rate limit buckets, response headers, HTTP 429 error format, and retry strategies for the Kurozora API v1.15.0.
---

# Rate Limiting

The Kurozora API enforces per-endpoint rate limiting to protect platform stability and ensure fair usage across all clients.

## Rate Limit Buckets

Rate limits are configured by HTTP method and route group:

| Bucket / Limiter | Applies To | Limit |
|------------------|------------|-------|
| **Global `GET`** | All `GET /v1/*` requests (unless overridden by a stricter bucket) | **3,600 requests / minute** |
| **Global non-`GET`** | All `POST`, `PATCH`, `DELETE` requests (unless overridden) | **60 requests / minute** |
| **`api.feed`** | `/v1/feed/*` | **120 requests / minute** |
| **`api.library`** | `/v1/me/library/*` and `/v1/users/{user}/library` | **120 requests / minute** |
| **`api.search`** | `/v1/search*` | **60 requests / minute** |
| **`api.scrobble`** | `/v1/me/scrobble/*` | **3 requests / second** burst + **60 requests / minute** sustained |

## Rate Limit Headers

API responses include rate limit metadata in standard response headers:

```http
X-RateLimit-Limit: 120
X-RateLimit-Remaining: 117
X-RateLimit-Reset: 1761307200
Retry-After: 60
```

| Header | Description |
|--------|-------------|
| `X-RateLimit-Limit` | Maximum requests allowed in the active window |
| `X-RateLimit-Remaining` | Remaining requests available in the current window |
| `X-RateLimit-Reset` | Unix timestamp when the current window resets |
| `Retry-After` | Seconds to wait before retrying (included on `429` responses) |

Inspecting rate limit headers with `curl`:

```bash
curl -s -I -X GET "https://api.kurozora.app/v1/explore" \
  -H "Accept: application/json" \
  -H "X-API-Key: your-api-key" \
  -H "X-Client-ID: com.example.app" \
  | grep -iE "x-ratelimit|retry-after"
```

## Exceeding the Limit

When a bucket limit is exceeded, the API responds with HTTP `429 Too Many Requests` and error ID `40029`:

```json
{
  "meta": {
    "version": "1.15.0",
    "minimumAppVersion": "1.15.0",
    "isMaintenanceModeEnabled": false
  },
  "errors": [
    {
      "id": 40029,
      "status": 429,
      "title": "Too Many Requests",
      "detail": "Rate limit exceeded. Please retry after 60 seconds."
    }
  ]
}
```

Always honor the `Retry-After` header before sending another request to the throttled bucket.

## How SDKs Handle Rate Limiting

- **Kotlin SDK (`v2.0.0`)** — Includes configurable `HttpRequestRetry` with exponential backoff and maps HTTP `429` responses to `KurozoraError.RateLimitError(message, retryAfter)`
- **Swift SDK (`v2.2.0`)** — Throws `APIError` with `statusCode == 429` and the underlying `HTTPURLResponse` (so you can read `Retry-After` and apply backoff)

## Best Practices

- **Cache read responses** — Respect `ETag` and `Cache-Control` headers returned by catalog and taxonomy endpoints
- **Debounce search queries** — `/v1/search*` is capped at 60 req/min; debounce user typing by 300–500 ms before calling `/v1/search` or `/v1/search/suggestions`
- **Batch mutations & lookups** — Use batch `ids` (up to 25) and batch library/notification/session endpoints to stay well below write limits
- **Respect scrobble burst limits** — Avoid firing rapid scrobble state transitions (> 3 req/sec) during timeline scrubbing
- **Back off exponentially** — Honor `Retry-After` and add jitter when retrying `429` responses
- **Monitor `X-RateLimit-Remaining`** — Throttle background sync workers proactively when remaining quota drops low
