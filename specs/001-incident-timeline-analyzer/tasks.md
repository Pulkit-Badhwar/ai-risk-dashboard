# Tasks: Incident Timeline Analyzer

**Input**: Design documents from `specs/001-incident-timeline-analyzer/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/api.md

**Tests**: Not requested. Manual verification only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)

## Phase 1: Setup

**Purpose**: Project initialization and folder structure

- [x] T001 Create backend project: initialize `backend/` with `npm init`, install Express, TypeScript, Prisma, multer, ts-node, cors, and dev dependencies (@types/express, @types/multer, @types/cors, typescript, nodemon). Create `backend/tsconfig.json` and `backend/package.json` scripts (`dev`, `build`, `start`)
- [x] T002 [P] Create frontend project: run `npm create vite@latest frontend -- --template react-ts` in repo root. Install styled-components, framer-motion, react-router-dom, and dev dependencies (@types/styled-components). Configure `frontend/vite.config.ts` with API proxy to `http://localhost:3001`
- [x] T003 [P] Create `backend/.env` with `DATABASE_URL="postgresql://localhost:5432/ai_log_analyzer"` and `PORT=3001`
- [x] T004 [P] Create Prisma schema at `backend/prisma/schema.prisma` with Incident, TimelineEvent, and ImpactedService models per data-model.md. Use `uuid` for IDs, `Severity` enum (CRITICAL, HIGH, MEDIUM, LOW), cascade deletes, and timestamp ordering

**Checkpoint**: Both projects initialized, dependencies installed, Prisma schema defined

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story

**CRITICAL**: No user story work can begin until this phase is complete

- [x] T005 Run `npx prisma migrate dev --name init` in `backend/` to generate and apply initial database migration
- [x] T006 Create Express app entry point at `backend/src/index.ts`: configure cors, express.json(), mount `/api` routes, start server on PORT from env
- [x] T007 [P] Create centralized error handler middleware at `backend/src/middleware/errorHandler.ts`: catch errors, return `{ error: message }` JSON with appropriate status codes (400, 404, 413, 500)
- [x] T008 [P] Create shared TypeScript types at `frontend/src/types.ts`: define Incident, TimelineEvent, ImpactedService, Severity, and IncidentListItem interfaces matching API contract from contracts/api.md
- [x] T009 [P] Create Styled Components theme at `frontend/src/theme.ts`: define colors (primary, background, surface, text, severity colors for CRITICAL/HIGH/MEDIUM/LOW), spacing scale, typography (font family, sizes), border radius, shadows
- [x] T010 [P] Create global styles at `frontend/src/globalStyles.ts`: minimal CSS reset (box-sizing, margin, font-family from theme), dark or light base background
- [x] T011 Create React entry point at `frontend/src/main.tsx`: render App with ThemeProvider and global styles
- [x] T012 Create API client at `frontend/src/api/incidents.ts`: implement `fetchIncidents()`, `fetchIncidentById(id)`, and `uploadIncidentFile(file)` functions using fetch API, targeting `/api` endpoints per contracts/api.md

**Checkpoint**: Backend server runs, database migrated, frontend builds, API client ready, theme system in place

---

## Phase 3: User Story 1 - Upload and Analyze Incident File (Priority: P1)

**Goal**: User uploads a log file, system parses it, generates mock AI analysis, persists the incident, and displays the full result

**Independent Test**: Upload a sample .log file and verify a complete incident appears with timeline, summary, root cause, impacted services, and severity

### Implementation for User Story 1

- [x] T013 [US1] Create log parser service at `backend/src/services/logParser.ts`: implement `parseLogFile(content: string, filename: string)` that detects file format (.txt/.log via regex line parsing, .json via JSON.parse, .csv via comma splitting), extracts timestamped events with description, eventType, serviceName, and severity. Return array of parsed event objects. Handle unrecognized formats by returning a single event with the raw content
- [x] T014 [P] [US1] Create mock AI service at `backend/src/services/mockAi.ts`: implement `generateAnalysis(events, filename)` that deterministically produces title, summary, rootCause, severity, and impactedServices from parsed events. Use keyword detection (error/critical/timeout/failure patterns) to determine severity. Extract unique service names for impactedServices. Generate realistic summary and root cause text from event patterns
- [x] T015 [US1] Create incidents route file at `backend/src/routes/incidents.ts`: configure multer with memory storage and 10MB limit, file type filter (.txt, .log, .json, .csv). Implement `POST /api/incidents/upload` handler that: (1) validates file presence and type, (2) reads file buffer as UTF-8 string, (3) calls logParser.parseLogFile, (4) calls mockAi.generateAnalysis, (5) creates Incident with related TimelineEvents and ImpactedServices in a single Prisma transaction, (6) returns full incident with relations as 201 JSON
- [x] T016 [US1] Mount incident routes in `backend/src/index.ts`: import and use the incidents router at `/api/incidents`, add error handler middleware after routes
- [x] T017 [P] [US1] Create reusable LoadingSpinner component at `frontend/src/components/LoadingSpinner.tsx`: styled spinning animation with Framer Motion, centered in container, accepts optional `message` prop
- [x] T018 [P] [US1] Create reusable ErrorMessage component at `frontend/src/components/ErrorMessage.tsx`: styled error card with icon, message text, and optional retry button. Use theme error color
- [x] T019 [P] [US1] Create reusable SeverityBadge component at `frontend/src/components/SeverityBadge.tsx`: colored pill/badge displaying severity level (CRITICAL=red, HIGH=orange, MEDIUM=yellow, LOW=green) using theme severity colors. Accept `severity` prop
- [x] T020 [US1] Create FileUpload component at `frontend/src/components/FileUpload.tsx`: drag-and-drop zone with click-to-browse fallback using styled-components. Show accepted file types (.txt, .log, .json, .csv) and size limit (10MB). Display selected filename. Disable upload button during processing. Show loading state during upload via LoadingSpinner. Show error messages via ErrorMessage. On successful upload, call `uploadIncidentFile` from API client and navigate to `/incidents/:id` using React Router
- [x] T021 [US1] Create UploadPage at `frontend/src/pages/UploadPage.tsx`: page wrapper with heading "Upload Incident File" and FileUpload component. Add Framer Motion page enter animation
- [x] T022 [US1] Create Layout component at `frontend/src/components/Layout.tsx`: app shell with styled navigation bar (logo/title "Incident Analyzer", nav links: "Dashboard" → `/`, "Upload" → `/upload`), main content area with padding. Use Styled Components
- [x] T023 [US1] Create App component at `frontend/src/App.tsx`: set up BrowserRouter with Routes — `/` → DashboardPage (placeholder for now), `/upload` → UploadPage, `/incidents/:id` → IncidentDetailPage (placeholder for now). Wrap routes in Layout component
- [x] T024 [US1] Verify end-to-end: start backend and frontend, upload sample .log file, confirm incident is created in database and 201 response is returned with full data, confirm frontend redirects to incident detail route

**Checkpoint**: Core upload-and-analyze flow works end-to-end. User can upload a file and see it processed.

---

## Phase 4: User Story 4 - View Incident Timeline Detail (Priority: P2)

**Goal**: User views a complete incident detail page with animated timeline, summary, root cause, and impacted services

**Independent Test**: Navigate to `/incidents/:id` for an existing incident and verify all sections render with correct data and smooth animations

### Implementation for User Story 4

- [x] T025 [US4] Implement `GET /api/incidents/:id` in `backend/src/routes/incidents.ts`: query Prisma for incident by ID with included timelineEvents (ordered by timestamp asc) and impactedServices. Return 404 with error message if not found. Return full incident JSON
- [x] T026 [US4] Create Timeline component at `frontend/src/components/Timeline.tsx`: animated vertical timeline using Styled Components and Framer Motion. Render a vertical line with event cards branching off. Each card shows: timestamp (formatted), description, eventType badge, serviceName (if present), severity indicator. Use Framer Motion `staggerChildren` for cascading entrance animation. Accept `events: TimelineEvent[]` prop
- [x] T027 [US4] Create IncidentDetailPage at `frontend/src/pages/IncidentDetailPage.tsx`: fetch incident by ID from URL params using `fetchIncidentById`. Show LoadingSpinner while loading. Show ErrorMessage on failure. On success display: incident title + SeverityBadge, summary section, root cause section, impacted services list (service name + impact description), Timeline component with all events. Add Framer Motion page enter animation. Include back button that navigates to `/`

**Checkpoint**: Users can view full incident details with animated timeline. Upload → view detail flow is complete.

---

## Phase 5: User Story 2 - Browse Incident History (Priority: P2)

**Goal**: User sees a list of all analyzed incidents on the dashboard, can click through to detail view

**Independent Test**: With multiple incidents in the database, navigate to `/` and verify all incidents appear as cards with title, severity, date, and summary. Click a card and verify navigation to detail page

### Implementation for User Story 2

- [x] T028 [US2] Implement `GET /api/incidents` in `backend/src/routes/incidents.ts`: query Prisma for all incidents ordered by createdAt desc, select only list fields (id, title, filename, severity, summary, createdAt — no relations). Return JSON array
- [x] T029 [P] [US2] Create EmptyState component at `frontend/src/components/EmptyState.tsx`: styled container with illustration/icon, message text ("No incidents yet"), and call-to-action button ("Upload your first file" → navigates to `/upload`). Use Framer Motion fade-in
- [x] T030 [US2] Create DashboardPage at `frontend/src/pages/DashboardPage.tsx`: fetch all incidents using `fetchIncidents`. Show LoadingSpinner while loading. Show ErrorMessage on failure. Show EmptyState when list is empty. Render incident cards in a grid/list layout: each card shows title, SeverityBadge, formatted createdAt date, truncated summary (first 150 chars). Cards are clickable and navigate to `/incidents/:id`. Use Framer Motion `staggerChildren` for card entrance animation. Add page heading "Incident Dashboard"

**Checkpoint**: Dashboard shows all incidents. Full flow works: upload → redirect to detail → navigate to dashboard → click incident → view detail.

---

## Phase 6: User Story 3 - Search Incidents (Priority: P3)

**Goal**: User can filter the incident list by typing a keyword

**Independent Test**: With multiple incidents, type a keyword that matches only some incident titles/summaries and verify the list filters correctly. Clear the search and verify all incidents reappear

### Implementation for User Story 3

- [x] T031 [US3] Add search functionality to DashboardPage in `frontend/src/pages/DashboardPage.tsx`: add a styled search input at the top of the page. Use `useState` for search term. Filter the fetched incidents list client-side by checking if title or summary includes the search term (case-insensitive). Debounce input with 300ms delay using a simple setTimeout/clearTimeout. Show "No incidents match your search" message when filter produces empty results (different from EmptyState). Preserve search term in input while filtering

**Checkpoint**: Search works. All four user stories are complete.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Visual refinements and final quality pass

- [x] T032 [P] Add page transition animations in `frontend/src/App.tsx`: wrap route content with Framer Motion AnimatePresence for smooth page transitions (fade + slight slide)
- [x] T033 [P] Create sample log files at `backend/sample-logs/`: create 2-3 sample .log files with realistic incident data (database failure, deployment rollback, API outage) for demo purposes. Reference in quickstart.md
- [x] T034 [P] Add hover and interaction animations to incident cards in DashboardPage: subtle scale/shadow lift on hover using Styled Components and Framer Motion whileHover
- [x] T035 Polish all views for demo readiness: verify consistent spacing, typography, color usage across all pages. Ensure severity colors are visually distinct. Verify all loading and error states display correctly. Check that animations are smooth and not janky. Fix any visual inconsistencies
- [x] T036 Run quickstart.md validation: follow the quickstart guide from scratch to verify setup instructions are accurate and the demo flow works end-to-end

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Phase 2 — core flow, must complete first
- **US4 (Phase 4)**: Depends on Phase 3 (needs upload endpoint + data to view)
- **US2 (Phase 5)**: Depends on Phase 3 (needs incidents in DB to list)
- **US3 (Phase 6)**: Depends on Phase 5 (adds search to existing dashboard)
- **Polish (Phase 7)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundational — no other story dependencies
- **US4 (P2)**: After US1 — needs upload endpoint to create incidents for viewing
- **US2 (P2)**: After US1 — needs incidents in database to display in list
- **US3 (P3)**: After US2 — adds search to existing dashboard page
- Note: US4 and US2 can run in parallel after US1 is complete

### Within Each User Story

- Backend routes/services before frontend pages that consume them
- Reusable components before pages that use them
- Core implementation before integration verification

### Parallel Opportunities

- T001/T002/T003/T004: All setup tasks can run in parallel
- T007/T008/T009/T010: All foundational tasks after T005/T006
- T013/T014: Parser and mock AI can be built in parallel
- T017/T018/T019: All reusable UI components in parallel
- US4 and US2 can run in parallel after US1 completes
- T032/T033/T034: All polish tasks in parallel

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1 (Upload + Analyze)
4. **STOP and VALIDATE**: Upload a file, see full analysis
5. Demo-ready with core feature

### Incremental Delivery

1. Setup + Foundational → Framework ready
2. Add US1 → Upload and analyze works → Demo (MVP!)
3. Add US4 → Incident detail with animated timeline → Demo
4. Add US2 → Dashboard with incident cards → Demo
5. Add US3 → Search added to dashboard → Demo
6. Polish → Final visual pass → Ship

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story
- Each user story is independently testable after completion
- Commit after each task or logical group
- US4 is placed before US2 because the detail page is needed for the upload redirect (US1 acceptance scenario)
- No test tasks generated — spec does not request TDD or testing infrastructure
