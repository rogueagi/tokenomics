# Dashboard API

The web dashboard runs on a local Express server (default port `3847`) and exposes a REST API that the frontend uses to fetch data.

## Endpoints

### `GET /api/overview`

Returns summary data for the dashboard overview page.

**Response:**

```json
{
  "totalSpend": 127.44,
  "totalEvents": 342,
  "dailySpend": [
    { "date": "2026-02-21", "cost": 18.50 },
    { "date": "2026-02-22", "cost": 22.10 }
  ],
  "byTool": [
    { "tool": "claude-code", "totalCost": 95.20, "totalInputTokens": 500000, "totalOutputTokens": 120000, "eventCount": 280 }
  ],
  "byModel": [
    { "model": "claude-opus-4-5", "totalCost": 80.00, "totalInputTokens": 400000, "totalOutputTokens": 100000, "eventCount": 200 }
  ]
}
```

### `GET /api/sessions`

Returns all tracked sessions within the last 30 days.

**Response:**

```json
[
  {
    "id": "uuid",
    "label": "auth-refactor",
    "startedAt": "2026-02-25T10:00:00Z",
    "endedAt": "2026-02-25T12:14:00Z",
    "totalCost": 12.47,
    "totalInputTokens": 142000,
    "totalOutputTokens": 38000,
    "notes": null
  }
]
```

### `GET /api/budgets`

Returns current budget configuration and spend progress.

**Response:**

```json
{
  "budgets": [
    {
      "id": "uuid",
      "period": "daily",
      "amount": 25.00,
      "alertThreshold": 0.8,
      "currentSpend": 18.50,
      "percentUsed": 0.74
    }
  ]
}
```

### `GET /api/rate-limits`

Returns rate limit events from the last 7 days.

**Response:**

```json
[
  {
    "id": "uuid",
    "timestamp": "2026-02-25T14:00:00Z",
    "tool": "claude-code",
    "limitType": "5h-window",
    "currentUsage": 0.85,
    "maxUsage": 1.0,
    "estimatedReset": "2026-02-25T19:00:00Z"
  }
]
```

### `GET /api/optimization`

Returns optimization suggestions based on recent usage.

**Response:**

```json
{
  "suggestions": [
    {
      "category": "model-switch",
      "title": "Switch to a cheaper model for routine tasks",
      "description": "40% of your Opus usage could be handled by Sonnet.",
      "estimatedSavings": 45.00,
      "priority": "high"
    }
  ]
}
```

## Authentication

The dashboard API is local-only (binds to `127.0.0.1`) and does not require authentication. It is not exposed to the network.

## Data Source

All API routes query the same SQLite database at `~/.tokenomics/tokenomics.sqlite` using the shared `StorageClient` interface.
