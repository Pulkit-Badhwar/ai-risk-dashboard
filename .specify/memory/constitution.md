<!--
  Sync Impact Report
  ==================
  Version change: (template) → 1.0.0
  Modified principles:
    - [PRINCIPLE_1_NAME] → I. Simplicity-First
    - [PRINCIPLE_2_NAME] → II. Demo-Ready Quality
    - [PRINCIPLE_3_NAME] → III. End-to-End Working Software
    - [PRINCIPLE_4_NAME] → IV. Clean & Readable Code
    - [PRINCIPLE_5_NAME] → V. Lightweight Architecture
  Added sections:
    - Technology Stack (was [SECTION_2_NAME])
    - Anti-Patterns (was [SECTION_3_NAME])
  Removed sections: None
  Templates requiring updates:
    - .specify/templates/plan-template.md ✅ no changes needed
      (Constitution Check section is dynamic; principles align)
    - .specify/templates/spec-template.md ✅ no changes needed
      (User story and requirements structure is compatible)
    - .specify/templates/tasks-template.md ✅ no changes needed
      (Phase structure supports lightweight workflow)
  Follow-up TODOs: None
-->

# AI Log Analyzer Constitution

## Core Principles

### I. Simplicity-First

- Every implementation decision MUST favor the simplest approach
  that fulfills the requirement.
- YAGNI (You Aren't Gonna Need It) is mandatory: do NOT build for
  hypothetical future requirements.
- Premature optimization is prohibited. Optimize only when a
  measurable bottleneck is demonstrated.
- Prefer flat structures, direct function calls, and inline logic
  over abstractions, indirection, or design patterns that add
  layers without immediate value.

### II. Demo-Ready Quality

- Every visible feature MUST be visually polished and presentable
  in a live demo at all times.
- UI MUST include graceful loading states (skeletons or spinners)
  and user-friendly error messages for all async operations.
- Animations (via Framer Motion) MUST be smooth and purposeful,
  never gratuitous.
- Styled Components MUST produce a consistent, professional
  visual language across all views.
- Desktop-first layout is acceptable; responsive/mobile support is
  NOT required for MVP.

### III. End-to-End Working Software

- Every feature MUST be delivered as a complete vertical slice:
  UI, API endpoint, database interaction, and mock AI response.
- No feature is considered done until it works end-to-end in the
  running application.
- AI analysis responses MUST use deterministic mock data that
  produces realistic, repeatable output suitable for demos.
- REST API endpoints MUST be simple, well-named, and follow
  standard HTTP conventions (GET/POST/PUT/DELETE, proper status
  codes).
- All API responses MUST include appropriate loading and error
  states on the frontend.

### IV. Clean & Readable Code

- Code MUST be self-documenting through clear naming conventions:
  descriptive variable names, verb-prefixed functions, PascalCase
  components, camelCase utilities.
- Folder organization MUST be flat and intuitive. Nesting beyond
  two levels requires justification.
- Reusable UI components (buttons, cards, modals, status badges)
  MUST be extracted only when used in two or more places.
- TypeScript types MUST be explicit at module boundaries (props,
  API payloads, database models). Inferred types are acceptable
  for local variables.
- Comments are reserved for non-obvious business logic. Do NOT
  comment self-explanatory code.

### V. Lightweight Architecture

- The application MUST use a two-tier architecture: React
  frontend and Express backend. No additional layers, gateways,
  or middleware services.
- Database access MUST go through Prisma directly from Express
  route handlers or thin service functions. No repository pattern,
  no ORM abstraction layers.
- State management on the frontend MUST use React built-in state
  (useState, useContext). No external state libraries unless a
  concrete, demonstrated need arises.
- Configuration MUST be environment variables only. No config
  files, feature flags, or runtime configuration systems.

## Technology Stack

- **Frontend**: React 18+ with TypeScript, Styled Components,
  Framer Motion
- **Backend**: Node.js with Express and TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Package Manager**: npm
- **Build Tooling**: Vite (frontend), ts-node or tsx (backend dev)
- **Containerization**: NOT required. Local development runs
  directly on Node.js.
- **Testing**: Lightweight only. Manual verification and simple
  integration tests where practical. No mandatory TDD, no
  contract testing, no coverage thresholds.

## Anti-Patterns

The following practices are explicitly prohibited in this project:

- **Microservices or service decomposition**: one backend, one
  frontend, one database.
- **Unnecessary abstractions**: no repository pattern, no service
  layers beyond simple function grouping, no dependency injection
  containers.
- **Infrastructure-heavy solutions**: no Docker requirement, no
  CI/CD pipelines, no Kubernetes, no message queues.
- **Excessive configuration**: no feature flags, no A/B testing
  frameworks, no runtime config services.
- **Advanced scalability work**: no caching layers, no read
  replicas, no connection pooling beyond Prisma defaults.
- **Overcomplicated testing**: no enforced TDD, no snapshot tests,
  no end-to-end browser automation, no mocking frameworks beyond
  simple hand-written mocks.
- **Unnecessary architectural layers**: no DTOs, no mappers, no
  middleware chains, no event buses.

## Governance

- This constitution supersedes all other development practices
  for this project. Every implementation decision MUST be
  evaluated against these principles.
- Scope control is mandatory: every proposed feature MUST
  demonstrate direct contribution to demo value. Features that
  do not visibly improve the demo experience MUST be deferred.
- Complexity MUST be justified. Any deviation from the simplest
  possible implementation requires explicit rationale documented
  in the relevant plan or spec.
- Amendments to this constitution require: (1) documented
  rationale for the change, (2) updated version number following
  semver, and (3) review of dependent templates for consistency.
- Versioning policy: MAJOR for principle removals or
  redefinitions, MINOR for new principles or expanded guidance,
  PATCH for wording clarifications.

**Version**: 1.0.0 | **Ratified**: 2026-05-19 | **Last Amended**: 2026-05-19
