# API Contracts: Incident Timeline Analyzer

**Base URL**: `http://localhost:3001/api`

## Endpoints

### POST /api/incidents/upload

Upload a log file and create an analyzed incident.

**Request**: `multipart/form-data`

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| file | File | Yes | Log file (.txt, .log, .json, .csv), max 10MB |

**Response 201**:
```json
{
  "id": "uuid",
  "title": "Database Connection Failure in Production",
  "filename": "prod-incident-2026-05-18.log",
  "severity": "HIGH",
  "summary": "A cascading database connection failure...",
  "rootCause": "Connection pool exhaustion due to...",
  "createdAt": "2026-05-19T10:30:00.000Z",
  "timelineEvents": [
    {
      "id": "uuid",
      "timestamp": "2026-05-18T14:23:00.000Z",
      "description": "First connection timeout detected",
      "eventType": "ERROR",
      "serviceName": "api-gateway",
      "severity": "MEDIUM"
    }
  ],
  "impactedServices": [
    {
      "id": "uuid",
      "name": "api-gateway",
      "impact": "Intermittent 503 errors for 12 minutes"
    }
  ]
}
```

**Response 400**:
```json
{
  "error": "Invalid file type. Accepted formats: .txt, .log, .json, .csv"
}
```

**Response 413**:
```json
{
  "error": "File size exceeds 10MB limit"
}
```

---

### GET /api/incidents

List all incidents, ordered by creation date descending.

**Query Parameters**: None (client-side search)

**Response 200**:
```json
[
  {
    "id": "uuid",
    "title": "Database Connection Failure in Production",
    "filename": "prod-incident-2026-05-18.log",
    "severity": "HIGH",
    "summary": "A cascading database connection failure...",
    "createdAt": "2026-05-19T10:30:00.000Z"
  }
]
```

---

### GET /api/incidents/:id

Get full incident detail including timeline events and impacted services.

**Response 200**:
```json
{
  "id": "uuid",
  "title": "Database Connection Failure in Production",
  "filename": "prod-incident-2026-05-18.log",
  "severity": "HIGH",
  "summary": "A cascading database connection failure...",
  "rootCause": "Connection pool exhaustion due to...",
  "createdAt": "2026-05-19T10:30:00.000Z",
  "timelineEvents": [
    {
      "id": "uuid",
      "timestamp": "2026-05-18T14:23:00.000Z",
      "description": "First connection timeout detected",
      "eventType": "ERROR",
      "serviceName": "api-gateway",
      "severity": "MEDIUM"
    }
  ],
  "impactedServices": [
    {
      "id": "uuid",
      "name": "api-gateway",
      "impact": "Intermittent 503 errors for 12 minutes"
    }
  ]
}
```

**Response 404**:
```json
{
  "error": "Incident not found"
}
```

## Error Format

All error responses follow:
```json
{
  "error": "Human-readable error message"
}
```

## Notes

- All responses use `application/json` content type.
- Timestamps use ISO 8601 format.
- IDs are UUIDs generated server-side.
- The list endpoint returns a subset of fields (no rootCause, timelineEvents, or impactedServices) to keep payloads small.
