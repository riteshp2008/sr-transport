# FleetFlow Security Design

## 1. Authentication and Authorization

- Supabase Auth manages identities and password security.
- FastAPI verifies every JWT server-side, using Supabase's published JWKS for ES256 tokens
  and the server-only JWT secret for legacy HS256 tokens. Issuer and audience are validated.
- The backend loads role and company from the database rather than trusting frontend claims.
- Employees have no public registration route.
- Admins create employee identities with temporary passwords through the server-side Supabase
  Admin API. Passwords are never stored in FleetFlow or included in audit records; employees
  must change them at first login.
- Admin-issued phone credentials are confirmed by the admin and require Supabase phone/password
  authentication to be enabled.
- Active/inactive status is enforced on every protected request.
- Protected business routes are blocked until a temporary password is changed; `/auth/me` and
  `/auth/change-password` remain available to complete that flow.
- Route dependencies compose authentication, role, and company authorization.
- Every company truck is automatically assigned to each active employee. Employee access
  still requires an active assignment and remains company-scoped; the shared-fleet policy
  makes daily logs for the company fleet visible to all active employees.
- Truck and employee deletion is tenant-scoped and admin-only. Records with operational or
  audit references are archived/deactivated; permanent deletion is allowed only when no
  relevant history exists. Employee Auth deletion is coordinated with the database operation.

## 2. Tenant Isolation

Every business query must include `company_id` from the authenticated database profile. Resource lookups must include both the resource ID and company ID. Cross-company IDs return `404` or `403` without data disclosure.

The browser must not receive Supabase service-role credentials. Direct Supabase access must use least-privilege RLS and is not required for business operations.

## 3. Password and Session Security

- Never store plaintext passwords.
- Use Supabase/Auth secure password handling.
- Temporary passwords require first-login password change.
- Password reset is admin-controlled or verified through a secure reset workflow.
- The frontend stores access and rotating refresh tokens in `sessionStorage` and refreshes expired
  access tokens through Supabase Auth. Because browser scripts can read this storage, protect the
  frontend from script injection and consider an HttpOnly backend session before higher-risk use.
- Logout revokes or invalidates the applicable session as supported by auth provider configuration.
- Never log credentials or JWT values.

## 4. API Security

- HTTPS is mandatory in deployed environments.
- CORS is restricted to trusted frontend origins.
- Apply rate limits to authentication and mutation endpoints.
- Validate all request bodies with Pydantic v2.
- Use parameterized SQLAlchemy queries.
- Do not expose stack traces or internal database errors.
- Use correlation IDs for logs and support diagnostics.
- Use idempotency keys for offline and retryable mutations.
- Reject unexpected file types and scan or isolate uploaded documents.

## 5. Database Security

- Use least-privilege database credentials for application processes.
- Keep migration credentials separate from runtime credentials.
- Store secrets in environment variables or a deployment secret manager.
- Enable TLS for database connections.
- Use PostgreSQL constraints and transactions.
- Enable row-level security if direct client access is introduced.
- Restrict audit table writes to backend audit services.

## 6. Audit and Correction Controls

Audit-sensitive operations include:

- Truck and employee create/edit/archive/delete
- Assignment changes
- Status changes
- Odometer edits
- Daily-log corrections
- Password reset
- Export creation
- Settings changes

Audit records are append-only and include actor, previous values, new values, reason, and timestamp.

Completed trip edits require explicit authorization and a reason.

## 7. Frontend Security

- Avoid storing tokens in insecure browser storage.
- Do not place service keys in `NEXT_PUBLIC_*` variables.
- Sanitize rendered user content.
- Use accessibility-safe confirmation dialogs for destructive operations.
- Hide unauthorized controls while still enforcing authorization in the API.
- Offline data must be treated as local and never trusted as server-confirmed.

## 8. Reporting Security

- Reports are always tenant-scoped.
- Report URLs and export files must not expose predictable public access.
- Export access is restricted to authorized admins.
- Export logs avoid storing sensitive file content.
- Prefer temporary signed storage URLs or direct streaming.

## 9. Operational Controls

- Rotate production secrets periodically.
- Create and test PostgreSQL backups.
- Configure centralized application and audit logs without secrets.
- Monitor authentication failures, idempotency conflicts, sync failures, and migration health.
- Do not use production credentials in tests or developer environments.
