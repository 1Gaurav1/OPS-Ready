# OpsReady — Engineering Service Readiness & Reliability Auditor

> **Know what's missing before production finds out.**

OpsReady is a full-stack MERN (MongoDB, Express.js, React, Node.js) engineering productivity and operational readiness platform. It enables software engineering, DevOps, and SRE teams to maintain a centralized service registry, evaluate services against a deterministic 100-point operational readiness rubric, track deduplicated remediation findings, and export audit reports as printable views or downloadable PDFs.

> **Product Positioning:** Built as a complementary DevOps / SRE engineering productivity tool inspired by modern cloud operations workflows. OpsReady does not claim to be an official Frigga Cloud product or integrate directly with live production infrastructure agents.

---

## Problem Statement

As organizations scale microservices and APIs, operational standards frequently drift. Services often reach production without:
- Clear ownership or escalation contacts
- Configured monitoring and alerting
- Registered health check endpoints
- Linked incident response runbooks
- Documented rollback instructions
- Automated deployment pipelines

OpsReady surfaces those operational gaps early, assigns deterministic readiness scores, prioritizes remediation findings, and records historical audit snapshots.

---

## Key Features

- **Organization-Scoped Security & Auth:** Registration, login, logout, and session persistence via `HttpOnly` JWT cookies, `bcryptjs` password hashing, `helmet`, `cors`, `express-rate-limit`, `express-validator`, and tenant-level access verification (`assertOrganizationAccess`).
- **Centralized Service Registry:** Full CRUD with search, environment filtering (`production`, `staging`, `development`), readiness tier filtering, operational status badges, and delete confirmation.
- **Deterministic Readiness Scoring Engine (100 Points):**
  - Service ownership (`15 pts`)
  - Monitoring configuration (`20 pts`)
  - Health check endpoint (`15 pts`)
  - Incident runbook (`15 pts`)
  - Rollback instructions (`15 pts`)
  - Automated deployment pipeline (`10 pts`)
  - Alert escalation contact (`10 pts`)
  - Classifications: **Excellent** (90–100), **Good** (75–89), **Needs Attention** (50–74), **Critical** (0–49).
  - Automatically recalculates when operational fields change and records historical `Audit` snapshots.
- **Findings Management:** Automatically creates findings for failed checks without creating duplicate open findings across repeated audits, auto-resolves findings when fixed, and supports manual status transitions (`Open` → `In Progress` → `Resolved`) plus severity/status filtering.
- **Real-Time Operations Dashboard:** Live MongoDB aggregations for KPI cards, Recharts visualizations (Readiness Distribution & Services by Environment), Services Requiring Attention queue, Recent Audits, and Recent Findings.
- **Reports & PDF Export:** Service-wise audit report viewer with browser print support and server-generated downloadable PDF reports (`pdfkit`).
- **Optional GitHub Repository Inspection:** Server-side GitHub REST API inspection (`README`, `Dockerfile`, `.github/workflows`) presented strictly as supplementary evidence.

---

## Technology Stack

- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Lucide React, Recharts
- **Backend:** Node.js, Express 5, Mongoose 9, JSON Web Tokens, bcryptjs, express-validator, cookie-parser, helmet, cors, express-rate-limit, PDFKit
- **Database:** MongoDB (local or MongoDB Atlas)
- **Testing:** Vitest, Supertest, React Testing Library, jsdom

---

## Architecture & Folder Structure

```text
OpsReady/
  package.json                 # Root helper scripts for client & server
  README.md
  client/                      # React + Vite + Tailwind frontend
    vercel.json                # SPA rewrite config for nested routes
    src/
      components/
        common/                # Button, Input, Select, Textarea, Modal, StatusBadge, Card, etc.
        dashboard/             # StatCard, ReadinessCharts
        layout/                # Sidebar, TopHeader
        services/              # ServiceForm, DeleteServiceModal
      context/                 # AuthContext
      hooks/                   # useAuth, useAsyncData, useDebounce
      layouts/                 # AppLayout, AuthLayout
      pages/                   # Login, Register, Dashboard, Services, AddService, ServiceDetail, Audits, Findings, Reports, Settings
      routes/                  # AppRoutes, ProtectedRoute, PublicOnlyRoute
      services/                # Axios client + domain API modules
      tests/                   # Vitest + React Testing Library suites
      utils/                   # cn, formatters, readiness badge helpers
  server/                      # Express + Mongoose backend
    config/                    # env.js, db.js
    controllers/               # HTTP handlers (thin layer)
    middleware/                # auth, validation, ObjectId guard, rate limiting, centralized errors
    models/                    # Organization, User, Service, Finding, Audit
    routes/                    # Modular /api/* routers
    services/                  # Business logic (readinessEngine, serviceService, auditService, findingService, dashboardService, reportService, githubService)
    tests/                     # Vitest + Supertest integration & unit suites
    utils/                     # AppError, asyncHandler
    validators/                # express-validator schemas
    app.js                     # Express app factory (testable without port binding)
    server.js                  # Entry point & graceful shutdown
```

---

## Database Schema Overview

- **Organization:** Workspace/tenant root (`name`, `description`).
- **User:** Authenticated team member (`name`, `email` unique, `passwordHash` `select: false`, `role`, `organization` ref).
- **Service:** Registered service (`name`, `slug`, `description`, `owner`, `ownerTeam`, `organization` ref, `environment`, `status`, `repositoryUrl`, `technology`, `healthCheckUrl`, `runbookUrl`, `rollbackInstructions`, `monitoringConfigured`, `deploymentPipelineConfigured`, `alertContact`, `contactEmail`, `dependencies`, `tags`). Indexed uniquely by `{ organization, name, environment }` and `{ organization, slug }`.
- **Finding:** Operational gap linked to `service` and `organization` (`checkKey`, `title`, `description`, `category`, `severity`, `status`, `recommendedAction`).
- **Audit:** Readiness assessment snapshot (`service`, `organization`, `score`, `classification`, `passedChecks`, `totalChecks`, `checkResults[]`, `findings[]`, `triggeredBy`). Service deletion also removes that service's audit and finding records.

---

## API Endpoint Documentation

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Application & MongoDB connection health check |
| `POST` | `/api/auth/register` | Public | Register engineer & create organization (sets HttpOnly cookie) |
| `POST` | `/api/auth/login` | Public | Authenticate user (sets HttpOnly cookie) |
| `POST` | `/api/auth/logout` | Public | Clear authentication cookie |
| `GET` | `/api/auth/me` | Protected | Return current authenticated user & organization |
| `GET` | `/api/services` | Protected | Search/filter/paginate services enriched with latest audit |
| `POST` | `/api/services` | Protected (`admin`/`engineer`) | Create service & run initial readiness audit |
| `GET` | `/api/services/:id` | Protected | Fetch service details, audit history, and findings |
| `PUT` / `PATCH` | `/api/services/:id` | Protected (`admin`/`engineer`) | Update service & recalculate score if operational fields change |
| `DELETE` | `/api/services/:id` | Protected (`admin`/`engineer`) | Delete service and cascade-clean its audits & findings |
| `POST` | `/api/services/:id/audit` | Protected (`admin`/`engineer`) | Trigger on-demand readiness audit |
| `GET` | `/api/findings` | Protected | Filter findings by severity, status, service, or query |
| `GET` | `/api/findings/:id` | Protected | Fetch single finding details |
| `PATCH` | `/api/findings/:id/status` | Protected (`admin`/`engineer`) | Update finding status (`open`, `in_progress`, `resolved`) |
| `GET` | `/api/audits` | Protected | List completed audits with pagination |
| `GET` | `/api/audits/rubric` | Protected | Return deterministic scoring rubric weights |
| `GET` | `/api/audits/:id` | Protected | Fetch audit snapshot details |
| `GET` | `/api/audits/:id/report` | Protected | Structured JSON report (`?format=pdf` downloads PDF) |
| `GET` | `/api/dashboard/summary` | Protected | Real MongoDB KPIs, charts, attention queue, and activity |
| `POST` | `/api/github/inspect` | Protected | Optional GitHub repository supplementary metadata check |

---

## Environment Variables

Create `OpsReady/server/.env` based on `OpsReady/server/.env.example` (never commit `.env`):

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/opsready
JWT_SECRET=replace-with-a-long-random-secret-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
COOKIE_NAME=opsready_token
GITHUB_TOKEN=
```

For production frontend deployment on Vercel, set `VITE_API_URL` to your deployed backend `/api` URL (e.g. `https://your-api.onrender.com/api`).

---

## Installation & Running Locally (Windows PowerShell)

1. **Install dependencies:**
   ```powershell
   cd OpsReady\server
   npm install
   cd ..\client
   npm install
   ```

2. **Start MongoDB** (local `MongoDB` service or configure Atlas `MONGO_URI` in `OpsReady/server/.env`).

3. **Run the Backend API (`http://localhost:5000`):**
   ```powershell
   cd OpsReady\server
   npm run dev
   ```

4. **Run the Frontend (`http://localhost:5173`):**
   ```powershell
   cd OpsReady\client
   npm run dev
   ```

---

## Testing Instructions & Observed Results

- **Backend suite** (`OpsReady/server`, Vitest + Supertest against MongoDB `opsready_test`):
  ```powershell
  cd OpsReady\server
  npm test
  ```
  Covers health/404, Mongoose validation/indexes, ObjectId & error middleware, Auth/JWT/cookies/expired tokens, deterministic readiness scoring boundaries, full Service CRUD + org isolation, findings deduplication/resolution, dashboard aggregations, PDF report binary generation, and GitHub URL/mocked API inspection.

- **Frontend suite & build** (`OpsReady/client`, Vitest + React Testing Library + ESLint + Vite):
  ```powershell
  cd OpsReady\client
  npm test
  npm run lint
  npm run build
  ```

---

## AI-Assisted Development Using Code0

Development of OpsReady combined structured engineering planning in Code0 (tracked in `.code0/tasks/6b1d99e664032c3550532e66.md`) with iterative implementation and automated test verification:

1. **Application Architecture & Gap Planning:** Analyzed backend Service Registry requirements (CRUD, validation, invalid ObjectId handling, centralized errors, and controller/service separation) and produced an ordered implementation checklist in `.code0/tasks/6b1d99e664032c3550532e66.md`.
2. **Database Schema & Slug Normalization:** Extended `Service.js` with `slug` auto-normalization (`pre('validate')`), `ownerTeam`, `status`, `tags`, and partial unique indexing per organization, verified via `tests/models.test.mjs`.
3. **Request Validation & Production Error Hardening:** Added `validateObjectId.js` middleware, payload-too-large handling, and production stack-trace suppression in `errorMiddleware.js`, verified via `tests/validation.test.mjs`.

---

## Known Limitations & Future Improvements

- **Known Limitations:**
  - Service monitoring and deployment pipelines are self-attested metadata flags rather than live integrations with Prometheus, Datadog, or CI webhooks.
  - GitHub inspection relies on unauthenticated public API limits unless `GITHUB_TOKEN` is configured on the server.
- **Future Improvements:**
  - Team invitation & role-management UI (`admin` inviting `engineer` and `viewer` accounts).
  - Scheduled automated health-check endpoint pinging and webhook notifications (Slack/PagerDuty) on readiness score regressions.
