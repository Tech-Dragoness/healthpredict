<p align="center">
  <img src="frontend/src/assets/Logo.png" alt="Logo" width="120">
</p>

# HealthPredict

A full-stack health prediction web application. Patients submit blood test results (glucose, haemoglobin, cholesterol) and receive an AI-generated clinical health assessment, reviewed and finalised by clinical staff before delivery.

---

## Table of Contents

1. [Overview](#overview)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Architecture & Data Flow](#architecture--data-flow)
5. [Backend — Setup & Configuration](#backend--setup--configuration)
6. [Frontend — Setup & Configuration](#frontend--setup--configuration)
7. [Database Schema](#database-schema)
8. [API Reference](#api-reference)
9. [Authentication & Roles](#authentication--roles)
10. [AI Service](#ai-service)
11. [Background Task System](#background-task-system)
12. [Audit Logging](#audit-logging)
13. [PDF Report Generation](#pdf-report-generation)
14. [Environment Variables](#environment-variables)
15. [Running the Application](#running-the-application)
16. [Key Design Decisions](#key-design-decisions)

---

## Overview

HealthPredict is a three-role web application:

| Role | What they do |
|------|-------------|
| **User** | Signs up, submits blood test values, edits or deletes pending applications, adds notes to viewed applications, tracks status, downloads completed report |
| **Staff** | Reviews AI-generated assessments, edits or replaces them, finalises and sends reports to patients |
| **Admin** | Creates, edits, activates, deactivates, and permanently deletes staff accounts |

The application workflow per submission:

```
User submits values
      ↓
Application created (status: sent)
      ↓
AI job enqueued → Gemini generates clinical report
      ↓
Staff opens application (status: viewed)
  ↑ User may add notes here (visible to staff, flagged in pending list)
      ↓
Staff reviews AI report, edits if needed, submits (status: completed)
      ↓
User sees completed report, can download PDF
```

---

## Tech Stack

### Backend
- **Python 3.11+**
- **FastAPI** — async REST API framework
- **SQLAlchemy 2 (async)** — ORM with async session support
- **asyncpg** — async PostgreSQL driver
- **Alembic** — database migrations
- **Pydantic v2** — request/response validation
- **passlib + bcrypt** — password hashing
- **python-jose** — JWT authentication
- **httpx** — async HTTP client for Gemini API calls
- **python-dotenv** — environment variable loading

### Frontend
- **React 18** with Vite
- **React Router v6** — client-side routing
- **Axios** — HTTP client with interceptors
- **react-hot-toast** — toast notifications
- **date-fns** — date formatting
- **jsPDF + jspdf-autotable** — client-side PDF report generation

### Database
- **PostgreSQL** (14+)

### AI
- **Google Gemini 2.5 Flash** (primary) / **Gemini 2.5 Flash Lite** (rate-limit fallback) via REST API

---

## Project Structure

```
healthpredict/
├── README.md
├── .env                          # Secret config — never commit
├── .env.example                  # Safe template to commit
├── .gitignore
├── requirements.txt
├── setup.sql                     # Full DB setup script
│
├── main.py                       # FastAPI app entry point, lifespan, CORS
│
└── app/
    ├── __init__.py
    │
    ├── api/                      # Route layer
    │   ├── __init__.py           # Assembles api_router with prefix /api
    │   └── routes/
    │       ├── __init__.py
    │       ├── auth.py           # /api/auth/* — signup, login, profile, password
    │       ├── applications.py   # /api/applications/* — user + staff CRUD
    │       └── admin.py          # /api/admin/* — staff management
    │
    ├── core/                     # Cross-cutting concerns
    │   ├── __init__.py
    │   ├── security.py           # bcrypt hashing, JWT create/decode
    │   └── dependencies.py       # FastAPI Depends: get_current_user, role guards
    │
    ├── db/                       # Database connectivity
    │   ├── __init__.py
    │   └── connection.py         # Engine, session factory, Base, get_db()
    │
    ├── models/                   # SQLAlchemy ORM models
    │   ├── __init__.py
    │   └── models.py             # User, Application, AuditLog, all enums
    │
    ├── schemas/                  # Pydantic request/response models
    │   ├── __init__.py
    │   └── schemas.py            # All request bodies and response shapes
    │
    ├── services/                 # Business logic / external integrations
    │   ├── __init__.py
    │   ├── ai_service.py         # Gemini API calls, key rotation, retry logic
    │   └── audit_service.py      # Centralised audit log writer
    │
    └── tasks/                    # Background processing
        ├── __init__.py
        └── ai_tasks.py           # asyncio queue worker for AI jobs


frontend/                         # React app (separate directory)
├── index.html
├── package.json
├── vite.config.js
│
└── src/
    ├── main.jsx                  # React root
    ├── App.jsx                   # Router, route definitions
    ├── index.css                 # Global design system (tokens, components)
    ├── App.css                   # Root layout overrides
    │
    ├── api/                      # Axios API wrappers
    │   ├── axiosInstance.js      # Base config, error interceptor, 401 redirect
    │   ├── auth.js               # Auth endpoints
    │   ├── applications.js       # Application endpoints
    │   └── admin.js              # Admin endpoints
    │
    ├── context/
    │   └── AuthContext.jsx       # Auth state, saveAuth, logout
    │
    ├── components/
    │   ├── shared/
    │   │   ├── Navbar.jsx        # Role-aware navigation
    │   │   ├── ProtectedRoute.jsx# Role-gated route wrapper
    │   │   └── ApplicationTimeline.jsx  # 3-step status tracker
    │   └── ui/
    │       ├── FieldInput.jsx    # Labelled input with error display
    │       └── StatusBadge.jsx   # Coloured status pill
    │
    ├── pages/
    │   ├── LandingPage.jsx
    │   ├── LoginPage.jsx
    │   ├── SignupPage.jsx
    │   ├── StaffLoginPage.jsx
    │   ├── AdminLoginPage.jsx
    │   ├── ChangePasswordPage.jsx
    │   ├── UserDashboard.jsx
    │   ├── user/
    │   │   ├── AccountPage.jsx
    │   │   ├── NewApplicationPage.jsx
    │   │   ├── UserApplicationsPage.jsx   # Edit / notes / delete per application
    │   │   └── ApplicationDetailsPage.jsx # Auto-polls until completed
    │   ├── staff/
    │   │   ├── StaffPendingPage.jsx        # Shows "Notes" badge when patient added notes
    │   │   ├── StaffCompletedPage.jsx
    │   │   └── StaffApplicationPage.jsx   # Auto-polls while AI processing
    │   └── admin/
    │       └── AdminStaffPage.jsx          # Activate / deactivate / hard-delete staff
    │
    └── utils/
        ├── helpers.js            # formatDate, formatDateTime, downloadReport, cleanRemarks
        └── validation.js         # Centralised field validators
```

---

## Architecture & Data Flow

### Request lifecycle (application submission)

```
Browser
  │  POST /api/applications/
  ▼
FastAPI route (applications.py)
  │  Validates JWT → require_user dependency
  │  Validates payload → Pydantic ApplicationCreate
  │  Calculates age from user.date_of_birth
  │  Creates Application row (ai_status=processing, status=sent)
  │  Writes audit log: application_created
  │  db.flush() → gets app.id
  ▼
enqueue_ai_job(app.id)          ← non-blocking, returns immediately
  │  Puts {app_id} on asyncio.Queue
  ▼
HTTP 201 response to browser    ← user sees "Application submitted"

─── Meanwhile in background ───

_worker() (running since startup)
  │  Picks job from queue
  ▼
_process_ai_job(app_id)
  │  Loads Application from DB
  │  Checks ai_status != cancelled before proceeding
  │  Calls get_health_prediction(glucose, haemoglobin, cholesterol, age, gender)
  ▼
ai_service.get_health_prediction()
  │  Tries gemini-2.5-flash, rotating through all configured API keys
  │  Falls back to gemini-2.5-flash-lite if all flash keys rate-limited
  │  Exponential backoff on network/server errors
  │  Validates response quality (length floor, truncation check)
  │  Returns structured report text (FINDINGS / RISK ASSESSMENT / etc.)
  ▼
_process_ai_job saves remarks to DB
  ai_status = done
```

### Edit flow (application not yet viewed)

```
User edits values → PUT /api/applications/my/:id
  ai_status = cancelled (signals worker to discard in-flight result)
  db.commit()                    ← worker sees cancelled before re-queue
  New values saved
  ai_status = processing
  Fresh AI job enqueued
```

### Staff review flow

```
Staff opens application → GET /api/applications/staff/:id
  Application status: sent → viewed (auto-marked on first open)
  Audit log: application_viewed
  Staff reads AI-generated remarks
  Patient notes displayed in warning banner if present

Staff submits → PUT /api/applications/staff/:id/remark
  { remarks: "...", cancel_ai: false }
  Application status → completed
  Audit log: report_sent
  completed_at timestamp recorded

User polls GET /api/applications/my/:id (every 8 seconds while pending)
  status == completed → remarks revealed to user
```

---

## Backend — Setup & Configuration

### Prerequisites

- Python 3.11+
- PostgreSQL 14+
- pip

### Installation

```bash
# Clone the repo
git clone <repo-url>
cd healthpredict

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Database setup

Run the provided SQL setup script against your PostgreSQL instance:

```bash
psql -U postgres -f setup.sql
```

This creates:
- Role: `healthapp_user`
- Database: `healthapp`
- All tables, enums, and indexes
- A seeded admin account (`admin@healthpredict.local` / `Admin@1234`)

> **Change the admin password immediately after first login.**

### Environment configuration

```bash
cp .env.example .env
# Then fill in your values
```

See [Environment Variables](#environment-variables) for all required keys.

### Running the backend

```bash
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`.
Interactive docs: `http://localhost:8000/docs`

---

## Frontend — Setup & Configuration

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
cd frontend
npm install
```

### Running the frontend

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

Vite is configured to proxy `/api/*` requests to `http://localhost:8000`, so no CORS issues in development.

### Building for production

```bash
npm run build
```

---

## Database Schema

### `users` table

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID (PK) | Auto-generated |
| `user_id` | VARCHAR(12) | Display ID: `USR-000001`, `STF-000001`, `ADM-000001` |
| `full_name` | VARCHAR(120) | |
| `date_of_birth` | DATE | |
| `gender` | VARCHAR(20) | male / female / other |
| `email` | VARCHAR(255) | Unique, indexed |
| `hashed_password` | VARCHAR(255) | bcrypt hash |
| `role` | ENUM | user / staff / admin |
| `must_change_password` | BOOLEAN | Forces password change on next login (staff) |
| `is_active` | BOOLEAN | Soft-deactivation for staff |
| `created_at` | TIMESTAMPTZ | |
| `updated_at` | TIMESTAMPTZ | |

### `applications` table

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID (PK) | Auto-generated |
| `app_ref` | VARCHAR(20) | Display ref: `APP-000001` |
| `user_id` | UUID (FK → users) | ON DELETE CASCADE |
| `glucose` | NUMERIC(8,2) | mg/dL |
| `haemoglobin` | NUMERIC(8,2) | g/dL |
| `cholesterol` | NUMERIC(8,2) | mg/dL |
| `age_at_submission` | INTEGER | Snapshot at time of submission |
| `gender_at_submission` | VARCHAR(20) | Snapshot at time of submission |
| `ai_status` | ENUM | processing / done / cancelled |
| `remarks` | TEXT | AI-generated or staff-written |
| `remarks_by_staff` | BOOLEAN | True if staff wrote/edited remarks |
| `patient_notes` | TEXT | Optional notes added by user while status=viewed |
| `status` | ENUM | sent / viewed / completed |
| `handled_by` | UUID (FK → users) | Staff member who handled it |
| `sent_at` | TIMESTAMPTZ | Submission time |
| `viewed_at` | TIMESTAMPTZ | When staff first opened it |
| `completed_at` | TIMESTAMPTZ | When staff submitted report |
| `updated_at` | TIMESTAMPTZ | |

### `audit_logs` table

| Column | Type | Notes |
|--------|------|-------|
| `id` | UUID (PK) | Auto-generated |
| `event_type` | ENUM | See audit event types below |
| `actor_id` | VARCHAR(12) | Display ID of who triggered the event |
| `target_id` | VARCHAR(12) | Display ID of the affected party (if different) |
| `app_ref` | VARCHAR(20) | Application ref if relevant |
| `extra` | TEXT | Freeform detail (e.g. deleted staff email) |
| `created_at` | TIMESTAMPTZ | Auto-set, indexed descending |

### Enums

```sql
user_role:          user | staff | admin
application_status: sent | viewed | completed
ai_status:          processing | done | cancelled
audit_event_type:   application_created | application_viewed | application_updated |
                    application_deleted | report_sent |
                    user_created | user_email_changed | user_password_changed |
                    admin_login |
                    staff_created | staff_deactivated | staff_activated | staff_deleted
```

---

## API Reference

All endpoints are prefixed with `/api`.

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/signup` | None | Register new user |
| POST | `/auth/login` | None | User/staff login |
| POST | `/auth/admin/login` | None | Admin-only login |
| GET | `/auth/me` | Bearer | Get current user profile |
| PUT | `/auth/change-password` | Bearer | Change password (requires current password) |
| PUT | `/auth/set-password` | Bearer | Forced first-login password set (staff only, no current password required) |
| PUT | `/auth/update-email` | Bearer | Update email address |

### Applications — `/api/applications`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/applications/` | User | Submit new application |
| GET | `/applications/my` | User | List own applications |
| GET | `/applications/my/:id` | User | Get own application detail |
| PUT | `/applications/my/:id` | User | Edit values (only while status=sent; re-triggers AI) |
| PATCH | `/applications/my/:id/notes` | User | Add/edit patient notes (only while status=viewed) |
| DELETE | `/applications/my/:id` | User | Delete application (not allowed if completed) |
| GET | `/applications/staff/pending` | Staff | List all non-completed apps |
| GET | `/applications/staff/completed` | Staff | List all completed apps |
| GET | `/applications/staff/:id` | Staff | Get application (marks as viewed) |
| PUT | `/applications/staff/:id/remark` | Staff | Submit final remarks |
| GET | `/applications/staff/:id/full-report` | Staff | Full report with patient PII |

### Admin — `/api/admin`

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/admin/staff` | Admin | List all staff |
| POST | `/admin/staff` | Admin | Create staff member |
| GET | `/admin/staff/:id` | Admin | Get staff member |
| PUT | `/admin/staff/:id` | Admin | Update staff name/email |
| DELETE | `/admin/staff/:id` | Admin | Deactivate staff (soft, reversible) |
| PUT | `/admin/staff/:id/activate` | Admin | Reactivate a deactivated staff member |
| DELETE | `/admin/staff/:id/permanent` | Admin | Hard-delete staff (irreversible, requires email confirmation in UI) |

---

## Authentication & Roles

Authentication uses **JWT Bearer tokens** (HS256). Tokens are issued at login/signup and stored in `localStorage` on the frontend.

### Token payload

```json
{
  "sub": "<user UUID>",
  "role": "user | staff | admin",
  "exp": "<unix timestamp>"
}
```

### Role enforcement

Role guards are implemented as FastAPI dependencies in `core/dependencies.py`:

- `get_current_user` — validates JWT, returns User object
- `require_user` — enforces `role == user`
- `require_staff` — enforces `role == staff`
- `require_admin` — enforces `role == admin`

### Session expiry

If a JWT expires mid-session, the Axios response interceptor in `axiosInstance.js` catches the 401, clears all localStorage keys, and redirects to `/` automatically. Users never see a silent failure.

### Separate login portals

| Role | Frontend route | API endpoint |
|------|---------------|--------------|
| User | `/login` | `POST /api/auth/login` |
| Staff | `/staff/login` | `POST /api/auth/login` |
| Admin | `/admin` | `POST /api/auth/admin/login` |

The staff and user portals share the same backend endpoint but the frontend rejects tokens of the wrong role with a generic "invalid credentials" error — not revealing which portal to use.

### Staff forced password change

When admin creates a staff account, `must_change_password = true`. On login the frontend redirects to `/change-password`. `ProtectedRoute` intercepts all navigation until the flag is cleared. The forced-change screen omits the "current password" field (since identity was just verified at login) and uses the `/auth/set-password` endpoint which skips current-password verification but still enforces that the new password differs from the existing hash.

### Security guards

- Passwords must differ from current (enforced on both `/change-password` and `/set-password`)
- Email updates reject the same address as current
- Gender input is validated against an allowlist before interpolation into the AI prompt (injection protection)

---

## AI Service

**File:** `app/services/ai_service.py`

### Model strategy

| Priority | Model | When used |
|----------|-------|-----------|
| 1 | `gemini-2.5-flash` | All requests by default |
| 2 | `gemini-2.5-flash-lite` | Only if all Flash keys are rate-limited |

### Key rotation & retry logic

```
For each model in [flash, flash-lite]:
  For each API key in _ALL_KEYS:
    For attempt in 1..MAX_ERROR_RETRIES (3):
      POST to Gemini API

      429 (rate limited):
        → break inner loop (next key, no retry)
        → all_keys_rate_limited stays True

      5xx (server error):
        → exponential backoff: 1.5s → 3s → 6s (capped at 15s)
        → retry same key
        → all_keys_rate_limited = False

      400 (bad request):
        → rotate to next key (may be per-project API enablement issue)
        → all_keys_rate_limited = False

      Other 4xx:
        → raise RuntimeError immediately (not retryable)

      Network/timeout error:
        → exponential backoff, retry same key

      Success:
        → validate response (finish reason, length floor of 80 words)
        → return result

  All keys rate-limited → try next model
  Any other exhaustion → raise RuntimeError

Both models exhausted → raise RuntimeError("All models and keys rate-limited")
```

No infinite loops: each model × key is tried at most `MAX_ERROR_RETRIES` times for errors, and exactly once for rate limits.

### Response quality validation

After a successful HTTP 200, the response is rejected (and retried) if:
- `finishReason == SAFETY` — content was blocked
- `finishReason == MAX_TOKENS` — response was truncated mid-generation
- Response is under 80 words — indicates an incomplete or degenerate reply

### Prompt injection protection

The `gender` field (the only user-supplied string passed into the prompt) is validated against `_ALLOWED_GENDERS = {"male", "female", "other"}` before interpolation. Any value outside this set is replaced with `"not specified"`. Numeric fields (glucose, haemoglobin, cholesterol, age) are typed as `float`/`int` by Pydantic and cannot carry injection payloads.

### Concurrency control

An `asyncio.Semaphore(3)` limits concurrent in-flight Gemini requests to 3, preventing API flooding under load.

### API key configuration

Up to 5 keys supported. In `.env`:

```
GEMINI_API_KEY=AIza...          # Key 1
GEMINI_API_KEY_2=AIza...        # Key 2 (optional)
GEMINI_API_KEY_3=AIza...        # Key 3 (optional)
```

Get free keys at https://aistudio.google.com/app/apikey — each Google account gets its own free-tier quota (15 RPM, 1,500 req/day on Flash).

### Prompt design

The prompt provides:
- Pre-computed severity grades (glucose stage, haemoglobin status, cholesterol stage) to reduce classification errors
- Age/gender-adjusted reference ranges inline so the model doesn't have to recall them
- Explicit instruction to state "all values normal" rather than manufacturing concerns when values are healthy
- Five mandatory sections with minimum content requirements per section
- `thinkingBudget: 512` for multi-factor clinical reasoning (e.g. glucose + cholesterol interaction → metabolic syndrome)
- Temperature 0.2 for consistent, structured output
- No markdown instruction (enforced) to keep output clean for the PDF pipeline

Report sections:

1. **FINDINGS** — Quantitative deviation from reference ranges, severity classification per value
2. **RISK ASSESSMENT** — Multi-factor analysis, confidence level per diagnosis, cardiovascular risk tier
3. **IMMEDIATE ACTIONS** — 5 numbered, time-bound, specialist-specific actions
4. **LIFESTYLE MODIFICATIONS** — 4 evidence-based long-term recommendations with clinical targets
5. **RECOMMENDATION** — Consultant-letter style summary using ICD-10 aligned terminology

---

## Background Task System

**File:** `app/tasks/ai_tasks.py`

AI prediction calls are decoupled from the HTTP request cycle using an in-process `asyncio.Queue`:

```python
# At startup (main.py lifespan):
asyncio.create_task(_worker())   # Single long-running coroutine

# On application creation:
await _queue.put({"app_id": app.id})   # Non-blocking

# Worker loop:
while True:
    job = await _queue.get()
    await _process_ai_job(job["app_id"])
    _queue.task_done()
```

This means HTTP responses are fast, API calls are serialised, and the queue never floods the API. The queue is in-memory — jobs are lost on server restart. For production, replace with Celery + Redis.

### Cancellation safety

`_process_ai_job` checks `ai_status == cancelled` both before calling the AI and after receiving the result (in case of a concurrent cancel during the API call). Both checks use a fresh DB read (`db.refresh(app)`) to avoid stale state.

When a user edits an application, the route sets `ai_status = cancelled` and commits to the DB before re-enqueueing. This commit-before-enqueue ordering ensures the worker always sees the cancelled state before any new job is processed, eliminating the race condition between the old job completing and the new one starting.

---

## Audit Logging

**File:** `app/services/audit_service.py`

Every significant system event writes a row to `audit_logs` within the same database session as the operation it records. Failures are swallowed (logged to stderr) so an audit write never breaks the main operation.

### Logged events

| Event | actor_id | target_id | app_ref | extra |
|-------|----------|-----------|---------|-------|
| `application_created` | User | — | ✓ | — |
| `application_viewed` | Staff | User | ✓ | — |
| `application_updated` | User | — | ✓ | — |
| `application_deleted` | User | — | ✓ | — |
| `report_sent` | Staff | User | ✓ | — |
| `user_created` | User | — | — | — |
| `user_email_changed` | User | — | — | — |
| `user_password_changed` | User | — | — | — |
| `admin_login` | Admin | — | — | — |
| `staff_created` | Admin | Staff | — | — |
| `staff_deactivated` | Admin | Staff | — | — |
| `staff_activated` | Admin | Staff | — | — |
| `staff_deleted` | Admin | Staff | — | Staff email (preserved after row deletion) |

All IDs stored are display IDs (`USR-000001` format) — no PII, but enough to trace every actor and action.

---

## PDF Report Generation

**File:** `frontend/src/utils/helpers.js` — `downloadReport()`

Reports are generated entirely client-side using **jsPDF**. No server involvement.

The PDF includes:
- HealthPredict branded header (dark green)
- Patient information table (name, DOB, email — user downloads only; staff downloads show User ID only)
- Blood test results table with normal ranges
- Full health assessment remarks (cleaned and sanitised)
- Application timeline (submitted / viewed / completed timestamps)
- Page footer with disclaimer and page numbers

### Text sanitisation pipeline

AI-generated remarks go through three cleaning steps before PDF rendering:

1. **`stripMarkdown()`** — removes `**bold**`, `*italic*`, `# headers`, etc.
2. **`decodeHtmlEntities()`** — converts `&amp;`, `&lt;`, etc.
3. **`toJsPdfSafeString()`** — replaces Unicode outside Latin-1 with ASCII equivalents (smart quotes → straight, em-dash → `--`), strips anything remaining outside U+0000–U+00FF

This prevents the jsPDF "cid:0" bug where non-Latin-1 glyphs render as null bytes.

### Privacy separation

- **User download**: includes full name, DOB, email
- **Staff download (from completed list)**: User ID only — no PII

---

## Environment Variables

Create a `.env` file in the project root (copy from `.env.example`):

```env
# ── Database ──────────────────────────────────────────────────────────────────
DB_HOST=localhost
DB_PORT=5432
DB_NAME=healthapp
DB_USER=healthapp_user
DB_PASSWORD=your_db_password_here

# ── JWT ───────────────────────────────────────────────────────────────────────
SECRET_KEY=your-secret-key-min-32-characters-long-random-string
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# ── Frontend URL (for CORS) ───────────────────────────────────────────────────
FRONTEND_URL=http://localhost:5173

# ── Gemini API Keys ───────────────────────────────────────────────────────────
# At least one required. Up to 5 supported for rotation.
# Get free keys at: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=AIzaSy...
GEMINI_API_KEY_2=AIzaSy...    # optional
GEMINI_API_KEY_3=AIzaSy...    # optional
GEMINI_API_KEY_4=AIzaSy...    # optional
GEMINI_API_KEY_5=AIzaSy...    # optional
```

> **Never commit `.env` to version control.** It is listed in `.gitignore`. Commit `.env.example` with placeholder values instead.

---

## Running the Application

### Development (both servers)

Terminal 1 — Backend:
```bash
cd healthpredict
source venv/bin/activate
uvicorn main:app --reload --port 8000
```

Terminal 2 — Frontend:
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

### Default credentials (seeded by setup.sql)

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@healthpredict.local | Admin@1234 |

Create staff accounts via the Admin portal. Users self-register.

> Change the admin password immediately after first login.

---

## Key Design Decisions

### Why remarks are withheld from users until completion

Users cannot see AI-generated remarks while `status != completed`. The AI output is a draft for staff review — displaying unreviewed AI output to a patient would be clinically inappropriate.

### Why age and gender are snapshotted at submission

`age_at_submission` and `gender_at_submission` are copied from the user's profile at submission time. This ensures the AI assessment stays accurate even if the user later changes their profile, and creates an immutable clinical record at the time of the test.

### Why gender is limited to three options

"Prefer not to say" was intentionally excluded. Haemoglobin normal ranges differ meaningfully between male and female (13.5–17.5 vs 12.0–15.5 g/dL), and cholesterol thresholds differ post-menopause. Allowing an unknown gender forces the model to hedge and degrades report accuracy. "Other" uses female reference ranges as the conservative clinical default.

### Why staff see User ID but not full name/DOB/email

Staff only need to identify which user owns an application for workflow purposes. Full PII is only surfaced on the `/full-report` endpoint used during report generation, not in list or detail views. This limits incidental PII exposure.

### Why patient notes are restricted to status=viewed

If an application is still `sent`, the user can edit the values directly (which re-triggers AI). Notes are only meaningful once the application is under staff review (`viewed`) — adding notes to a `sent` application would be overridden by an edit anyway. Notes are disabled on `completed` applications to prevent post-facto modification of the record.

### Why the edit re-queue uses a commit before enqueue

When a user edits values, the old AI job may still be in-flight. Setting `ai_status = cancelled` and committing before enqueueing the new job ensures the background worker always reads the cancelled status before it could pick up the stale job, eliminating the race condition where the old result overwrites the new one.

### Why `__init__.py` files exist in every package

Python requires `__init__.py` to treat a directory as a package. Many re-export their module's public symbols for cleaner import paths (e.g. `from app.core import get_current_user` instead of `from app.core.dependencies import get_current_user`). They are not redundant — removing them breaks the import chain.