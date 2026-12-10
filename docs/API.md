# FleetFlow API Specification

## 1. Convention

- Base path: `/api/v1`
- Authentication: Supabase JWT bearer token
- Content type: `application/json`
- Tenant scope: derived from the authenticated backend user profile
- Pagination: `page`, `page_size`, `sort`, `order`
- Idempotency: `Idempotency-Key` header for offline mutations
- Correlation: `X-Correlation-ID` header

```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Errors use a consistent shape:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "details": []
  }
}
```

## 2. Authentication

| Method | Endpoint | Role | Purpose |
|---|---|---|---|
| GET | `/auth/me` | authenticated | Current profile and permissions |
| POST | `/auth/change-password` | authenticated | Change password |

Supabase handles email/password and phone/password sign-in. FastAPI independently verifies JWTs
and database-backed roles. Email password-reset requests are made directly to Supabase Auth from
the frontend; phone-account password resets are performed by an admin.

## 3. Employees

| Method | Endpoint | Role |
|---|---|---|
| GET | `/employees` | admin |
| POST | `/employees` | admin |
| PATCH | `/employees/{employee_id}` | admin |
| PATCH | `/employees/{employee_id}/status` | admin |
| PUT | `/employees/{employee_id}/password` | admin |
| DELETE | `/employees/{employee_id}` | admin |

Admins create email- or phone-based Supabase Auth accounts with a temporary password.
Phone numbers are confirmed by the admin. Employees must change the temporary password at
first login; passwords are not stored in the FleetFlow database or audit log. The delete
endpoint permanently removes the employee and Supabase Auth identity only when no operational
or audit history references them. Otherwise it deactivates the account and returns
`outcome: "archived"`; linked records are retained. The status endpoint remains available for
explicit deactivation/reactivation.

## 4. Trucks and Assignments

| Method | Endpoint | Role |
|---|---|---|
| GET | `/trucks` | admin/employee |
| POST | `/trucks` | admin |
| GET | `/trucks/{truck_id}` | authorized |
| PATCH | `/trucks/{truck_id}` | admin |
| DELETE | `/trucks/{truck_id}` | admin |
| GET | `/trucks/{truck_id}/history` | authorized |
| POST | `/assignments` | admin |
| GET | `/assignments` | admin/assigned employee |
| DELETE | `/assignments/{assignment_id}` | admin |

Every active employee is automatically assigned every company truck when a truck or
employee is created, and when either is reactivated. Employee truck listings return all
active trucks in the company without a separate manual assignment step. Assignments remain
the backend authorization boundary; the admin assignment endpoint is idempotent and does
not revoke another employee's access.
Truck deletion permanently removes the truck only when it has no logs, trips, assignments, or
audit history. Otherwise the endpoint archives it and returns `outcome: "archived"` so linked
records remain available.

## 5. Trips

| Method | Endpoint | Role |
|---|---|---|
| GET | `/trips` | authorized |
| POST | `/trips` | employee/admin |
| GET | `/trips/{trip_id}` | authorized |
| PATCH | `/trips/{trip_id}` | authorized correction or admin |
| POST | `/trips/{trip_id}/updates` | assigned employee/admin |
| POST | `/trips/{trip_id}/complete` | assigned employee/admin |

Trip update, completion, and other mutation routes accept `Idempotency-Key`.

## 6. Daily Logs

| Method | Endpoint | Role |
|---|---|---|
| GET | `/daily-logs` | authorized |
| POST | `/daily-logs` | assigned employee/admin |
| PATCH | `/daily-logs/{log_id}` | authorized/admin |

`GET /daily-logs` returns logs from today and the previous six calendar days in the
company's configured time zone. Admins see company logs; employees see logs for trucks
assigned to them. Since the shared-fleet policy assigns every company truck to every active
employee, both roles see the same company daily-log history. History entries include truck
registration and employee name. The admin overview displays the seven-day history; the admin
daily-log page is for entering logs, while employees see the same history on Today (not on the
daily-log entry page).
The service calculates total distance and validates closing odometer values.

## 7. Dashboard

| Method | Endpoint | Role |
|---|---|---|
| GET | `/dashboard/summary` | admin |
| GET | `/dashboard/trends` | admin |
| GET | `/dashboard/missing-records` | admin |

Dashboard endpoints accept `start_date` and `end_date`.

## 8. Reports

| Method | Endpoint | Role |
|---|---|---|
| GET | `/reports` | admin |
| POST | `/reports/export` | admin |

Report export response is an Excel download or generated export metadata, depending on size policy.

## 9. Notifications, Audit, and Settings

| Method | Endpoint | Role |
|---|---|---|
| GET | `/notifications` | authenticated |
| PATCH | `/notifications/{notification_id}/read` | recipient |
| GET | `/audit-logs` | admin |
| GET | `/settings/daily-reporting` | admin |
| PATCH | `/settings/daily-reporting` | admin |

## 10. Status Codes

- `200`: successful read/update
- `201`: successful creation
- `202`: accepted for asynchronous export/sync processing
- `400`: invalid domain operation
- `401`: missing or invalid authentication
- `403`: insufficient role or unauthorized tenant resource
- `404`: resource absent from the tenant scope
- `409`: duplicate or conflicting state
- `422`: schema validation failure
- `429`: rate limited
- `500`: never exposes internal exceptions
