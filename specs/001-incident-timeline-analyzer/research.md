# Research: Incident Timeline Analyzer

**Date**: 2026-05-19
**Feature**: 001-incident-timeline-analyzer

## Log File Parsing Strategy

**Decision**: Use simple regex-based line parsing with format detection heuristics.

**Rationale**: Log files in .txt/.log formats follow common patterns (ISO timestamps, syslog-style, etc.). A small set of regex patterns covers the majority of formats. JSON and CSV files can be parsed structurally. No need for a full grammar or parser library.

**Alternatives considered**:
- Parser combinator library (overkill for MVP, adds dependency)
- ML-based log parsing (far too complex, unnecessary for deterministic mock responses)

## Mock AI Integration Approach

**Decision**: Use a deterministic mock service that maps file characteristics (line count, detected keywords, service names) to pre-built JSON response templates. No external AI API calls.

**Rationale**: The spec explicitly requires deterministic, repeatable mock responses. A simple function that reads the parsed log data and returns a structured JSON response (summary, root cause, severity, impacted services) is sufficient. Responses should vary based on input characteristics to feel realistic in demos.

**Alternatives considered**:
- OpenAI/Claude API integration (out of scope, adds cost/complexity/latency)
- Random response generation (not deterministic, harder to demo reliably)

## File Upload Handling

**Decision**: Use multer middleware for Express with in-memory storage, 10MB limit. File content is read as UTF-8 text and passed to the parser. Original files are not persisted to disk.

**Rationale**: multer is the standard Express file upload middleware. In-memory storage avoids filesystem management. The parsed content and AI analysis are stored in PostgreSQL; keeping the raw file is unnecessary for MVP.

**Alternatives considered**:
- Disk storage with cleanup (adds filesystem management complexity)
- S3/cloud storage (infrastructure-heavy, violates constitution)
- formidable (less common, multer is the Express standard)

## Frontend Routing Structure

**Decision**: Three routes using React Router: dashboard/list view (`/`), upload view (`/upload`), incident detail view (`/incidents/:id`).

**Rationale**: Maps directly to the three user stories. Simple flat routing with no nested routes or layouts beyond a shared app shell.

**Alternatives considered**:
- Single page with tab navigation (harder to deep-link, less polished)
- Nested routing with outlet (unnecessary complexity for 3 routes)

## Timeline Visualization Approach

**Decision**: Custom vertical timeline component using Styled Components and Framer Motion. Each event is a card positioned along a vertical line with staggered entrance animations.

**Rationale**: A custom component avoids external timeline library dependencies and gives full control over styling and animation. Framer Motion's staggerChildren and AnimatePresence provide smooth entry effects with minimal code.

**Alternatives considered**:
- react-vertical-timeline-component (adds dependency, limits styling control)
- D3.js timeline (massive overkill for a vertical card list)
- Plain CSS timeline (loses animation quality)

## Search Implementation

**Decision**: Client-side filtering on the incident list. The frontend fetches all incidents and filters by title/summary match using JavaScript string includes.

**Rationale**: For MVP scale (likely <100 incidents), client-side search is instant and requires zero backend work. A debounced input handler filters the already-loaded list.

**Alternatives considered**:
- Backend search endpoint with SQL LIKE (unnecessary round-trip for MVP scale)
- Full-text search with pg_trgm (infrastructure-heavy, violates constitution)
- Fuse.js fuzzy search (adds dependency for minimal gain)

## Styling Architecture

**Decision**: Styled Components with a single theme file defining colors, spacing, typography, and shadows. No CSS reset library; use a minimal global style.

**Rationale**: Styled Components provides component-scoped CSS-in-JS, which aligns with the constitution's requirement for component-scoped styling. A shared theme ensures visual consistency across all views.

**Alternatives considered**:
- Tailwind CSS (explicitly excluded by user)
- CSS Modules (less ergonomic for dynamic theming)
- Emotion (similar to styled-components, no advantage for this use case)
