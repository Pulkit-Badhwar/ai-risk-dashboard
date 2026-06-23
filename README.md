# AI Risk Dashboard

AI Risk Dashboard (Speckit project) is a small web app that parses application error logs and produces incidents with timelines, severity, and AI-assisted summaries.

Goal
- Let users upload log files and get an incident analysis (timeline, severity, summary) in the UI.

Minimal quick start (bare minimum to run locally)
Prerequisites:
- Node.js (18+) and npm

1. Start the backend (no database required for a dev quick-start)

   cd backend
   npm install
   npm run dev

   - The backend runs on http://localhost:3001 by default.
   - No PostgreSQL setup is required to start the server for local testing.
   - If GEMINI_API_KEY is not provided the backend uses the built-in mock AI analyzer.

2. Start the frontend

   cd frontend
   npm install
   npm run dev

   - Vite will show a local URL (usually http://localhost:5173). Open it in your browser.
   - The frontend talks to the backend at /api/incidents (same host/port when proxied). Start both servers for full UI functionality.

Uploading and testing
- Example test logs live in the testing_error_logs/ folder (error_logs.txt, error_logs2.txt, ...).
- From the UI: use the file upload control to select a file from testing_error_logs and submit.
- From the command line (Windows):

  curl -X POST http://localhost:3001/api/incidents/upload -F "file=@C:\\full\\path\\to\\testing_error_logs\\error_logs.txt"

- Accepted file types: .txt, .log, .json, .csv. Max size: 10 MB.

What the project does
- Parses uploaded log files into timeline events
- Computes basic metrics (error rate, MTTR)
- Uses AI (Gemini) when GEMINI_API_KEY is present, otherwise falls back to a local mock analyzer
- Stores incidents (requires DB only if you want persistence across restarts)
- Provides an incident chat interface to ask questions about an incident

Production / optional configuration (last priority)
- Database (optional for production): set up PostgreSQL and configure DATABASE_URL in backend/.env if you want persistence and to run Prisma migrations.
  - Example DATABASE_URL: postgresql://USER:PASSWORD@HOST:PORT/DBNAME?schema=public
  - Then run:
    npx prisma generate
    npx prisma migrate deploy
  - Seed (optional): npm run seed

- AI: Add GEMINI_API_KEY to backend/.env to enable calls to Google Generative AI (Gemini). Be aware of usage costs.

Environment variables (optional for dev)
- PORT: backend port (default 3001)
- GEMINI_API_KEY: Google Gemini API key (optional)
- DATABASE_URL: only required if you want persistence / migrations

Notes
- This README focuses on getting the app running locally with the minimum friction: install dependencies and start both servers. Persistence (DB) and production hardening are optional and documented above.
- The testing_error_logs folder is provided for quick manual uploads and validation.

Where to look
- Backend: backend/src
- Frontend: frontend/src
- API contract and specs: specs/001-incident-timeline-analyzer/

If you'd like, add a one-line script to run both servers concurrently (npm workspace or a single PowerShell script) and the README can be updated accordingly.
