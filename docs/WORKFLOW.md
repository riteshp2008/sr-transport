# FleetFlow Workflows

## 1. Authentication

1. Supabase Auth creates or authenticates the identity.
2. FastAPI verifies the bearer JWT signature and issuer.
3. The backend loads the user profile, role, and company.
4. API dependencies reject inactive accounts.
5. An employee with `must_change_password=true` is routed to the password-change screen.
6. Admin-created credentials never expose the plaintext password in application records.

## 2. Admin creates an employee

1. Admin submits employee details.
2. Backend validates the company and role.
3. Supabase Auth creates the login identity.
4. Backend creates the tenant user profile in a transaction.
5. A temporary password is delivered through the approved onboarding channel.
6. The account is marked `must_change_password=true`.
7. The sensitive operation is added to the audit log.

## 3. Truck assignment

1. Every active employee receives access to all trucks in their company.
2. Creating a truck assigns it to all current active employees; creating or reactivating an
   employee assigns all company trucks to them.
3. Company-row locking and the assignment uniqueness constraint make automatic provisioning
   safe to repeat and coordinate concurrent changes.
4. An admin may still create or reactivate an individual assignment without revoking other
   employees' shared-fleet access.
5. Assignment history remains queryable and is checked by backend authorization.
6. Employee truck and daily-log access remains restricted to their company and active
   assignments.

## 4. Trip lifecycle

Existing trip records are retained, but trip workflows are no longer exposed in the employee or
admin interface.

Allowed status transitions:

```text
PLANNED -> IN_TRANSIT
PLANNED -> CANCELLED
IN_TRANSIT -> REACHED_DESTINATION
IN_TRANSIT -> DELAYED
IN_TRANSIT -> ON_HOLD
IN_TRANSIT -> CANCELLED
DELAYED -> IN_TRANSIT
DELAYED -> REACHED_DESTINATION
DELAYED -> ON_HOLD
DELAYED -> CANCELLED
ON_HOLD -> IN_TRANSIT
ON_HOLD -> CANCELLED
REACHED_DESTINATION -> COMPLETED
COMPLETED -> no normal transition
REACHED_DESTINATION/CANCELLED/COMPLETED are terminal for normal workflows
```

Every update creates a `trip_updates` row and validates the odometer against the trip and truck readings. Completed trips require an authorized audit-backed correction workflow.

## 5. Daily submission

1. Employee opens Company trucks.
2. The app determines each truck's reporting requirement for the business date.
3. Opening and closing readings are validated against the truck.
4. Backend calculates distance.
5. Duplicate log submissions are rejected or resolved through idempotency.
6. Successful submissions create notifications for admins.
7. Missing logs are reported by the dashboard and reporting service.
8. Admins and active employees can review the same company-scoped logs from the last seven
   calendar days.

If offline, the payload is saved to IndexedDB with `LOCAL_PENDING` state. Synchronization only occurs when the app or service worker attempts to submit it through the API.

## 6. Retaining or deleting fleet records

1. An admin confirms deletion of a truck or employee in the management screen.
2. The API checks for tenant-scoped operational and audit references while the record is locked.
3. If linked history exists, the truck is archived or the employee account is deactivated; all
   existing records remain available and the response reports `outcome: "archived"`.
4. If there is no linked history, the record is permanently deleted and the response reports
   `outcome: "deleted"`. Employee deletion also removes the associated Supabase Auth identity.
5. The operation and its outcome are written to the audit log.

## 7. Offline synchronization

```mermaid
sequenceDiagram
    participant E as Employee
    participant P as PWA
    participant I as IndexedDB
    participant A as API
    participant D as PostgreSQL

    E->>P: Submit trip/log
    P->>I: Store payload + UUID idempotency key
    P->>P: Mark LOCAL_PENDING
    loop When online
        P->>A: POST mutation with idempotency key
        A->>D: Validate and transactionally store
        D-->>A: Entity result
        A-->>P: 200/201 confirmed result
        P->>I: Mark SYNCED with server ID
    end
```

Temporary failures retain the payload and retry after a backoff. Validation failures become `SYNC_FAILED` and remain visible until edited or removed by an authorized action.

## 7. Report generation

1. Admin selects a period or custom dates.
2. Backend validates scope and dates.
3. Report service executes aggregate and detail queries.
4. openpyxl builds the six required worksheets.
5. Export is streamed or stored according to size and policy.
6. `export_logs` records the requested period and outcome.

## 8. Corrections

1. An admin or authorized operator submits a correction with a reason.
2. Backend revalidates odometer, status, and company scope.
3. Previous and new values are stored in the audit log.
4. The business record is updated transactionally.
5. The notification/audit history reflects the correction.
