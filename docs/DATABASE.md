# FleetFlow Database Design

## 1. Core Tables

| Table | Purpose |
|---|---|
| `companies` | Tenant and business settings |
| `users` | Employee profiles and Supabase identity mapping |
| `trucks` | Fleet inventory and current odometer/status |
| `truck_assignments` | Audited shared-fleet employee-to-truck access history |
| `trips` | Trip lifecycle and odometer totals |
| `trip_updates` | Append-only trip status and progress history |
| `daily_logs` | One truck activity record per reporting date |
| `audit_logs` | Append-only sensitive-operation history |
| `notifications` | In-app operational alerts |
| `export_logs` | Generated report history and status |
| `idempotency_keys` | Duplicate-safe mutation and sync responses |

Every business table includes `company_id` except tables with a direct tenant-scoped parent where it would be redundant. Supabase service operations and FastAPI queries must continue to enforce tenant scope.

## 2. Entity Relationship Diagram

```mermaid
erDiagram
    companies ||--o{ users : employs
    companies ||--o{ trucks : owns
    companies ||--o{ trips : operates
    companies ||--o{ daily_logs : submits
    users ||--o{ truck_assignments : receives
    trucks ||--o{ truck_assignments : assigned_to
    trucks ||--o{ trips : performs
    users ||--o{ trips : creates
    trips ||--o{ trip_updates : has
    trucks ||--o{ daily_logs : reports
    users ||--o{ daily_logs : submits
    companies ||--o{ audit_logs : contains
    companies ||--o{ notifications : contains
    companies ||--o{ export_logs : generates
    companies ||--o{ idempotency_keys : scopes

    companies {
        uuid id PK
        string name
        string timezone
        json settings
        datetime created_at
    }
    users {
        uuid id PK
        uuid company_id FK
        uuid auth_user_id UK
        string full_name
        string username UK
        string role
        string account_status
        boolean must_change_password
    }
    trucks {
        uuid id PK
        uuid company_id FK
        string registration_number
        string truck_name
        string status
        decimal current_odometer
        boolean is_active
    }
    truck_assignments {
        uuid id PK
        uuid company_id FK
        uuid truck_id FK
        uuid employee_id FK
        date start_date
        date end_date
        boolean is_active
    }
    trips {
        uuid id PK
        uuid company_id FK
        uuid truck_id FK
        uuid created_by FK
        string status
        decimal starting_odometer
        decimal ending_odometer
        decimal calculated_distance
    }
    trip_updates {
        uuid id PK
        uuid company_id FK
        uuid trip_id FK
        uuid updated_by FK
        string previous_status
        string new_status
        uuid idempotency_key UK
    }
    daily_logs {
        uuid id PK
        uuid company_id FK
        uuid truck_id FK
        uuid employee_id FK
        date log_date
        decimal opening_odometer
        decimal closing_odometer
        decimal total_distance
        string activity_type
    }
```

## 3. Required Constraints

- UUID primary keys for every table.
- `trucks(company_id, registration_number)` unique.
- `users(company_id, username)` unique.
- `daily_logs(company_id, truck_id, log_date)` unique unless the reporting policy explicitly supports multiple records.
- Positive or zero odometer values.
- Closing odometer greater than or equal to opening odometer.
- Trip distance derived only by validated backend odometer readings.
- Foreign keys with `RESTRICT` for historical records and `CASCADE` only for true dependent child data.
- Trucks are never physically deleted; archive with `is_active=false`.
- Idempotency uniqueness is enforced by `(company_id, operation, idempotency_key)`.
- Trip and log timestamps use timezone-aware UTC storage.

## 4. Audit Data

Audit rows are append-only and include:

- `company_id`
- `actor_id`
- `entity_type`
- `entity_id`
- `action`
- `previous_values` JSON
- `new_values` JSON
- `reason`
- `created_at`
- optional correlation and request IDs

No endpoint may update or delete an audit record.

## 5. Indexing

Create indexes for:

- `company_id` on every tenant-owned table.
- `(company_id, truck_id)`.
- `(company_id, employee_id)`.
- Trip status and start-date columns.
- Daily-log date and truck/date combinations.
- Audit timestamp and entity.
- Notification recipient/read state.
- Export status and creation timestamp.

Indexes must be reviewed with `EXPLAIN` for dashboard and report query shapes before deployment.

## 6. Migrations

- Use Alembic revision files for all schema changes.
- Every migration must be reversible unless irreversibly destructive.
- Run migrations before application rollout.
- Seed only non-sensitive development data.
- Production migrations must retain historical records.
