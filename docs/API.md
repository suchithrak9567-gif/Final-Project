# CivicSense REST API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require `Authorization: Bearer <jwt_token>`.

---

## Health

### `GET /api/health`
Returns API and MongoDB connection status.
- **Auth**: Public
- **Response `200`**: `{ "status": "ok", "service": "civicsense-api", "dbConnected": true, "timestamp": "..." }`

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
Registers a new Citizen account (`bcrypt` hashed password, returns JWT).
- **Body**: `{ "name": string, "email": string, "password": string (min 6), "area"?: string }`
- **Response `201`**: `{ "user": SafeUser, "token": string }`

### `POST /api/auth/login`
Authenticates Citizen, Department Officer, or Admin/Supervisor.
- **Body**: `{ "email": string, "password": string }`
- **Response `200`**: `{ "user": SafeUser, "token": string }`

### `GET /api/auth/me`
Returns the authenticated user's profile (`protect`).

### `PATCH /api/auth/me`
Updates authenticated user's `name` and `area` (`protect`).

---

## Reports (`/api/reports`)

### `GET /api/reports`
Role-scoped listing (`protect`):
- **Citizen**: only own reports
- **Officer**: only reports assigned to them or their department
- **Admin**: all reports (supports `?status=...&page=1&limit=50`)

### `POST /api/reports`
Creates a new civic issue report (`Citizen` only, `multipart/form-data` or JSON).
- **Fields**: `title`, `description`, `category` (`road_damage` | `garbage` | `water_leakage` | `streetlight`), `severity` (`low` | `medium` | `high`), `area`, `address`, optional `lat`, `lng`, `pinX`, `pinY`, optional file field `image` (`.jpg`/`.jpeg`/`.png`/`.webp`, ≤ 5 MB, magic-byte verified).
- **Behavior**: Runs server-side AI triage with rule-based fallback; saves report in `Under Review`.
- **Response `201`**: `{ "report": SerializedReport }`

### `GET /api/reports/:code`
Fetches a single report by `reportCode` (e.g. `CS2025001`) with role/ownership check.

### `GET /api/reports/:code/media`
Streams the uploaded image attachment after verifying JWT + role/ownership permission.

### `PATCH /api/reports/:code`
Edits report details:
- **Citizen**: own reports only while in `Submitted` or `Under Review`
- **Admin**: any report (including priority, department, and officer assignment)

### `DELETE /api/reports/:code`
Deletes a report and records a `REPORT_DELETED` audit log entry:
- **Citizen**: own reports only while in `Submitted` or `Under Review`
- **Admin**: any report

### `GET /api/reports/activity/me`
Returns role-scoped audit activity (edits, updates, assignments, deletions).

---

## Admin / Supervisor (`/api/admin`) — Requires `role = admin`

### `GET /api/admin/summary`
Returns live dashboard counts (`total`, `inProgress`, `resolved`, `pendingReview`, `rejected`), category distribution, priority breakdown, and active departments.

### `POST /api/admin/reports/:code/review`
Mandatory human review gate before assignment.
- **Body**:
  - Approve & Assign: `{ "decision": "Approved", "finalCategory"?: ..., "finalPriority"?: ..., "assignedDepartmentId"?: ..., "assignedOfficerId"?: ..., "note"?: string }`
  - Reject: `{ "decision": "Rejected", "note": string (required) }`

### `GET /api/admin/users`
Lists safe user records (no `passwordHash`) and departments.

### `POST /api/admin/officers`
Creates a new Department Officer account (`name`, `email`, `password`, `departmentId`, `area`).

### `GET /api/admin/audit-logs`
Lists recent system-wide audit logs.

---

## Department Officer (`/api/officer`) — Requires `role = officer`

### `PATCH /api/officer/reports/:code/status`
Updates assigned report progress or advances status along permitted transitions:
- `Assigned` → `In Progress` | `Resolved`
- `In Progress` → `Resolved`
- **Body**: `{ "nextStatus"?: "Assigned" | "In Progress" | "Resolved", "note": string }`

---

## Notifications (`/api/notifications`) — Requires `protect`

- `GET /api/notifications` — List notifications for authenticated user
- `PATCH /api/notifications/:id/read` — Mark single notification as read
- `PATCH /api/notifications/read-all` — Mark all notifications as read
