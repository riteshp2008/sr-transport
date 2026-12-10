# FleetFlow Development Guide

## 1. Prerequisites

- Node.js compatible with the selected stable Next.js 16 release
- Python 3.12 for local development and container builds
- PostgreSQL for local development
- Supabase project for auth and optional storage
- Docker and Docker Compose optional

Never install canary or experimental framework versions.

## 2. Environment Setup

Copy `.env.example` and supply separate local credentials:

```text
ENVIRONMENT=development
DATABASE_URL=postgresql+psycopg://...
DATABASE_SSLROOTCERT=
CORS_ORIGINS=["http://localhost:3000"]
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_JWT_SECRET= # only for legacy HS256 signing
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Only server processes receive service-role credentials. The frontend loads root `.env` values
for `NEXT_PUBLIC_*` settings. Never use a `NEXT_PUBLIC_` prefix for private credentials.
`NEXTAUTH_SECRET` is not used by the current application.

Configure Supabase Auth's site URL and redirect allowlist for the frontend URL (including
`/login`). The root URL (`/`) is the public Shri Rokdeshwar Transport landing page; its
Admin and Employee portal links open the shared sign-in screen with role-specific context.
Configure the Supabase email provider for password reset emails. Employee accounts are
provisioned by an admin; do not enable public self-registration.

## 3. Local Commands

Frontend:

```powershell
cd frontend
npm install
npm run dev
npm run lint
npx tsc --noEmit
npm run build
```

Backend:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
pytest
alembic upgrade head
```

Docker Compose may provide PostgreSQL and combined local orchestration.

## 4. Code Standards

- TypeScript strict mode.
- Pydantic v2 for API contracts.
- SQLAlchemy 2.x declarative mapping.
- Alembic for all database changes.
- Repository and service separation.
- FastAPI route handlers remain thin.
- React components do not own business rules.
- Stable, explicit enums instead of stringly typed statuses.
- UUID idempotency keys on offline mutations.
- Structured errors and correlation IDs.

## 5. Testing

Backend tests use Pytest and realistic tenant data. Minimum areas:

- Authentication and role authorization
- Company isolation
- Shared-fleet assignment visibility and tenant isolation
- Trip transitions and odometer validation
- Daily-log uniqueness
- Idempotency and concurrent synchronization
- Audit logging
- Excel workbook structure

Frontend tests cover:

- Form validation
- Authentication route handling
- Offline queue state transitions
- Synchronization success/failure
- Access-aware UI behavior

Production credentials must never be used in tests.

## 6. Validation Before a Phase is Complete

Run the smallest relevant lint, typecheck, and test commands, then expand validation based on changed surfaces. Fix all reported errors. Update API, database, and architecture documents when contracts or schemas change.

## 7. Deployment Checklist

- Configure separate staging and production secrets.
- Run migrations before production traffic rollout.
- Verify HTTPS and CORS.
- Verify Supabase Auth redirect URLs.
- Confirm password reset emails reach the configured frontend URL.
- Run backend health checks.
- Build and test the PWA service worker.
- Verify database backups.
- Run production smoke tests for login, daily-log submission, and report download.
