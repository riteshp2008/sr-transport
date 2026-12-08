# Copilot Instructions - FleetFlow

## Project Goal

Build FleetFlow, a production-minded, mobile-first transport fleet management SaaS for SR Transports using the monorepo architecture documented in `docs/`.

## Required Workflow

1. Inspect the repository and relevant existing files before changing code.
2. Work phase by phase. Do not implement an entire application in one change.
3. Explain intended changes before implementation.
4. After each phase:
   - run linting
   - run type checks
   - run relevant tests
   - update directly related documentation
   - summarize completed work
   - identify remaining tasks
5. Wait for approval before starting the next development phase.

## Engineering Principles

- SOLID, DRY, KISS, separation of concerns
- Dependency injection
- Repository and service layers
- Strong typing
- Idempotent mutations
- Secure-by-default behavior
- Normalized database design
- Consistent error handling

Keep business logic out of React components and keep backend routes thin. Put domain decisions in backend services.

## Technology Constraints

- Next.js 16 App Router
- TypeScript strict mode
- Tailwind CSS, shadcn/ui, Lucide React
- React Hook Form, Zod, TanStack Query
- Recharts
- FastAPI, Pydantic v2, SQLAlchemy 2.x, Alembic
- PostgreSQL/Supabase
- openpyxl
- Pytest

Use compatible stable versions only.

## Tenant and Security Rules

- Every business record is tenant-scoped by `company_id`.
- The frontend must not make authorization decisions authoritative.
- FastAPI independently verifies JWT and database-backed role.
- Employees must only access assigned trucks and permitted records.
- Never expose service-role credentials to the browser.
- Never store plaintext passwords.
- Never silently delete historical fleet or trip records.
- Every sensitive operation must generate audit history.

## Offline Rules

- IndexedDB queues preserve pending mutations across restarts.
- Mutation payloads use UUID idempotency keys.
- States are only `LOCAL_PENDING`, `SYNCING`, `SYNCED`, or `SYNC_FAILED`.
- Pending records must not be presented as server-confirmed.
- Backend duplicate prevention uses database constraints and idempotency records.

## UI Rules

- Mobile-first employee workflows.
- Premium, readable, accessible SaaS design.
- Complete loading, empty, error, confirmation, and toast states.
- No placeholder buttons or fake API responses in production screens.
- Keep desktop administration and mobile employee experiences clearly separated.
