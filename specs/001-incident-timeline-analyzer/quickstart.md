# Quickstart: Incident Timeline Analyzer

## Prerequisites

- Node.js 18+
- PostgreSQL running locally (default port 5432)
- npm

## Setup

### 1. Clone and install dependencies

```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Configure database

Create a PostgreSQL database:

```bash
createdb ai_log_analyzer
```

Set the connection string in `backend/.env`:

```
DATABASE_URL="postgresql://localhost:5432/ai_log_analyzer"
PORT=3001
```

### 3. Run database migrations

```bash
cd backend
npx prisma migrate dev
```

### 4. Start the application

Terminal 1 (backend):
```bash
cd backend
npm run dev
```

Terminal 2 (frontend):
```bash
cd frontend
npm run dev
```

### 5. Open the application

Navigate to `http://localhost:5173` in your browser.

## Quick Demo

1. Click "Upload" in the navigation
2. Select a sample log file (any .txt, .log, .json, or .csv file)
3. Click "Analyze" to upload and process the file
4. View the generated incident summary, root cause, impacted services, and timeline
5. Click the logo or "Incidents" to browse all analyzed incidents
6. Use the search bar to filter incidents by keyword

## Sample Log File

Create a file named `sample-incident.log` with content like:

```
2026-05-18T14:23:00Z [ERROR] api-gateway: Connection timeout to database
2026-05-18T14:23:15Z [WARN] auth-service: Failover initiated
2026-05-18T14:23:30Z [ERROR] api-gateway: 503 Service Unavailable returned
2026-05-18T14:24:00Z [INFO] monitoring: Alert triggered - high error rate
2026-05-18T14:25:00Z [ERROR] payment-service: Transaction failed - DB unavailable
2026-05-18T14:30:00Z [INFO] api-gateway: Connection restored
2026-05-18T14:30:15Z [INFO] monitoring: Error rate returning to normal
```

Upload this file to see the analyzer in action.
