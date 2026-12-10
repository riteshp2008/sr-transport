# FleetFlow Deployment Runbook

## 1. Recommended Production Layout

- Supabase: PostgreSQL and Supabase Auth.
- Render: FastAPI backend, built from `backend/Dockerfile`.
- Vercel: Next.js frontend, with the project root set to `frontend/`.

Create separate staging and production projects/secrets. Deploy the backend first so its HTTPS
origin is available when configuring the frontend. Do not put credentials in Git or paste them
into tickets or chat.

## 2. Configure Supabase

1. Create the production project and take note of its project URL, anon key, and database
   connection details. Keep the service-role key server-only.
2. Enable the email/phone sign-in methods the organization will use. Configure the email provider
   for password recovery; employees are provisioned by an admin, not public self-registration.
3. Set the Supabase Auth site URL to the deployed frontend origin and add that origin plus
   `/login` to the redirect allowlist. The app returns password-recovery links to `/login`.
4. Provision the first Supabase Auth user and matching company-scoped `ADMIN` record through a
   trusted one-time setup procedure. Do not enable public self-registration.
5. Keep database backups enabled and verify a restore procedure before production use.

## 3. Configure the Database

1. Back up the database before applying schema changes.
2. Use the Supabase connection details with the `postgresql+pg8000://` SQLAlchemy driver and
   Supabase's official `prod-ca-2021.crt`. Set `DATABASE_SSLROOTCERT` to the certificate file
   path. Keep certificate and hostname verification enabled.
3. Do not include a `pgbouncer` URL query option with either supported SQLAlchemy driver.
   The pooler is selected by the connection host and port. Do not work around TLS errors by
   disabling verification.
4. Run migrations from an approved deployment job or controlled environment with the production
   database settings injected securely:

```powershell
cd backend
.\.venv312\Scripts\python.exe -m alembic upgrade head
.\.venv312\Scripts\python.exe -m alembic current
```

The shared-fleet migration backfills truck access for existing active employees. Do not run
production migrations from a developer machine unless that is the approved release process.

## 4. Deploy the Backend on Render

1. Create a Render Web Service from the repository. Select the Docker runtime, set the root
   directory to `backend`, and use its `Dockerfile`.
2. Set the health check path to `/api/v1/health`.
3. Add these environment variables in Render's environment settings:

```text
ENVIRONMENT=production
DATABASE_URL=postgresql+pg8000://<database-connection>
DATABASE_SSLROOTCERT=/etc/secrets/prod-ca-2021.crt
CORS_ORIGINS=["https://<your-frontend-domain>"]
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<server-side-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<server-only-service-role-key>
SUPABASE_JWT_SECRET=<only-if-using-legacy-HS256-signing>
```

Upload the official CA certificate as a Render secret file at the path configured by
`DATABASE_SSLROOTCERT`. Keep `SUPABASE_SERVICE_ROLE_KEY` and any legacy JWT secret exclusively
on the server. `CORS_ORIGINS` must be a JSON array containing only the deployed frontend origins;
add a preview origin only if it is intentionally allowed.
4. Deploy and confirm the Render health check passes and the service is reachable over HTTPS.

## 5. Deploy the Frontend on Vercel

1. Import the repository into Vercel and set the project root directory to `frontend/`. Use the
   Next.js framework preset and `npm run build`.
2. Add these environment variables for the Production environment before building:

```text
NEXT_PUBLIC_API_URL=https://<your-render-service>
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<supabase-anon-key>
```

`NEXT_PUBLIC_API_URL` is the backend origin; the application appends its `/api/v1` paths.
These public Supabase values are embedded in the frontend build. Never use a `NEXT_PUBLIC_`
prefix for a service-role key or other private credential. `NEXTAUTH_SECRET` is not used by
this application.
3. Deploy, then update Render's `CORS_ORIGINS` with the final Vercel production domain and
   redeploy the backend if needed. Confirm the domain is also allowed in Supabase Auth.
4. Confirm `/manifest.json` and `/sw.js` are deployed. The versioned service worker caches only
   the app shell; it must not cache API, RSC, or `/_next/*` responses. Development unregisters
   the worker to keep hot reload reliable.

## 6. Production Smoke Tests

1. Open `/`, `/login`, `/admin`, and `/employee` over HTTPS. Confirm unauthenticated protected
   routes return to sign-in.
2. Sign in separately with an admin and employee account; confirm the backend validates each
   account and role.
3. As an admin, create a truck and an employee account. Verify first-login password change.
4. Confirm active employees can see the shared active fleet without manual truck assignment.
5. Create daily logs with each role and confirm both see the same company-wide seven-day history.
6. Confirm the daily log contains the necessary trip details; there is no separate trips workflow.
7. Verify tenant boundaries, admin management actions, audit entries, and report export.
8. Test offline queue retry and verify pending mutations are not shown as server-confirmed.
9. Check browser console, backend logs, CORS, and `/api/v1/health` after rollout.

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
