# Data Model: Incident Timeline Analyzer

**Date**: 2026-05-19

## Entities

### Incident

Represents a single analyzed log file / incident report.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, auto-generated | Unique identifier |
| title | String | Required, max 255 chars | Auto-generated title from log content |
| filename | String | Required | Original uploaded filename |
| severity | Enum | Required (CRITICAL, HIGH, MEDIUM, LOW) | AI-assigned severity level |
| summary | Text | Required | AI-generated incident summary |
| rootCause | Text | Required | AI-identified probable root cause |
| createdAt | DateTime | Auto-set on creation | When the incident was analyzed |

### TimelineEvent

Represents a single event extracted from the log file.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, auto-generated | Unique identifier |
| incidentId | UUID | FK → Incident, Required | Parent incident |
| timestamp | DateTime | Required | When the event occurred |
| description | Text | Required | Event description |
| eventType | String | Required | Category (e.g., ERROR, WARNING, DEPLOY, CONFIG_CHANGE) |
| serviceName | String | Optional | Associated service name |
| severity | Enum | Optional (CRITICAL, HIGH, MEDIUM, LOW) | Event-level severity |

### ImpactedService

Represents a service identified as affected by the incident.

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PK, auto-generated | Unique identifier |
| incidentId | UUID | FK → Incident, Required | Parent incident |
| name | String | Required | Service name |
| impact | String | Optional | Brief description of how this service was affected |

## Relationships

```
Incident 1 ──── * TimelineEvent
Incident 1 ──── * ImpactedService
```

- Deleting an Incident cascades to all its TimelineEvents and ImpactedServices.
- TimelineEvents are ordered by timestamp ascending within an Incident.
- ImpactedServices have no ordering requirement.

## Notes

- The `summary` field on Incident serves as the AI-generated summary. No separate summaries table is needed since there is exactly one summary per incident. This keeps the model flat per Constitution Principle I (Simplicity-First).
- Severity enum is shared between Incident (overall) and TimelineEvent (per-event). The Incident severity represents the overall assessment; individual events may have their own severity.
