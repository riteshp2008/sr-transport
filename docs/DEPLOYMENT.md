# FleetFlow Deployment Runbook

## 1. Required Services

- Supabase project for PostgreSQL and Auth
- Vercel project for the Next.js frontend
- Render or another Python host for FastAPI
- PostgreSQL 16 compatible database

## 2. Environment Variables

Configure separate staging and production values:

```text
DATABASE_URL
SUPABASE_URL
SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
SUPABASE_JWT_SECRET
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
NEXT_PUBLIC_API_URL
NEXTAUTH_SECRET
```

Only server environments receive `SUPABASE_SERVICE_ROLE_KEY`; `SUPABASE_JWT_SECRET` is needed
only when the project uses legacy HS256 signing. Never expose either value through `NEXT_PUBLIC_*`.

## 3. Database Deployment

1. Back up the PostgreSQL database.
2. Set `DATABASE_URL` for the migration process.
3. From `backend/`, apply migrations. The shared-fleet migration backfills truck access
   for existing active employees:

```powershell
.\.venv312\Scripts\python.exe -m alembic upgrade head
```

Alembic uses the same verified TLS settings as the backend. For Supabase, use a
`postgresql+pg8000://` migration URL and set `DATABASE_SSLROOTCERT` to the official CA
certificate; do not disable certificate or hostname verification.

4. Verify migration head:

```powershell
.\.venv312\Scripts\python.exe -m alembic current
```

Do not run migrations against production from a developer machine unless it is the approved deployment process.

## 4. Backend Deployment

- Build `backend/Dockerfile` or install `backend/requirements.txt`.
- Use Uvicorn/Gunicorn with HTTPS at the platform edge.
- Restrict CORS to the deployed frontend origin.
- Configure database TLS with certificate and hostname verification. For the `pg8000`
  driver, set `DATABASE_URL` to a `postgresql+pg8000://` URL and `DATABASE_SSLROOTCERT`
  to the path of Supabase's official CA certificate. If unset, the backend uses the operating
  system trust store. Do not disable certificate verification.
- Set `ENVIRONMENT=production`.
- Run `/api/v1/health` after rollout.

## 5. Frontend Deployment

- Set `NEXT_PUBLIC_API_URL` to the HTTPS backend origin.
- Set public Supabase variables.
- Confirm `/manifest.json` and `/sw.js` are deployed.
- Verify service-worker caching does not cache `/api/*`.
- Deploy with `npm run build`.

The local Windows environment may block Next's native SWC binary through Application Control. Verify the build in an environment that permits the Next SWC package or uses the supported WASM fallback.

## 6. Production Smoke Tests

1. Open `/admin` and `/employee` routes.
2. Authenticate as one admin and one employee.
3. As an admin, create an employee with email or phone and verify the first-login password change.
4. Verify tenant isolation using an employee account.
5. As an admin, create a truck and submit a daily log.
6. Confirm every active truck appears for an active employee without manual assignment.
7. Submit a daily log as an employee and confirm both roles see the same recent company logs.
8. Create a trip.
9. Export an Excel report.
10. Verify audit entries.
11. Confirm failed synchronization remains retryable.

## 7. Rollback

- Roll back frontend and backend application deployments independently.
- Do not downgrade database migrations if records depend on newer columns.
- Restore from backup only under the approved incident process.
- Preserve audit and offline queue records.

## 8. Monitoring

Monitor:

- API 5xx rate
- authentication failures
- database connection failures
- migration status
- idempotency conflicts
- offline synchronization failures
- report generation duration
- export failures
