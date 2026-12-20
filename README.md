<<<<<<< HEAD
# CivicSense — Autonomous Civic Issue Intelligence & Resolution Platform

CivicSense is a full-stack civic issue reporting, AI-assisted triage, human supervisor review, and municipal resolution platform built with **React + Vite + Redux Toolkit** on the frontend and **Node.js + Express + MongoDB + Mongoose** on the backend.

## Architecture & Folder Structure

```text
CivicsenseProject/
  client/                 # React + Vite + Tailwind CSS + Redux Toolkit SPA
    src/
      components/         # Reusable UI, ProtectedImage, Edit/Delete modals, Layout
      pages/              # Public, Auth, Citizen, Officer, and Admin/Supervisor pages
      routes/             # Role-protected routes
      services/           # Axios client & AI suggestion preview helper
      store/              # Redux Toolkit slices (auth, reports, notifications)
      utils/              # Constants, Zod schemas, file validation
  server/                 # Express REST API + Mongoose + Multer + JWT
    src/
      config/             # Environment, MongoDB connection, idempotent seed script
      controllers/        # Auth, Reports, Admin, Officer, Notifications controllers
      middleware/         # JWT auth, role checks, Zod validation, Multer image security
      models/             # User, Department, Report, AuditLog, Notification
      routes/             # REST API route definitions
      services/           # AI triage with rule-based fallback, audit & notification helpers
      validators/         # Zod request schemas
    tests/                # API integration tests (permissions, uploads, AI fallback, transitions)
  docs/
    API.md                # Full REST API specification
```

## Key Features & Governance Rules

- **No Static Demo Data**: All Citizen, Department Officer, and Admin/Supervisor views load and persist live records from MongoDB.
- **Role-Based Access Control (Backend-Enforced)**:
  - **Citizen**: Register/login, submit reports with optional validated image upload (`JPG`, `PNG`, `WEBP` ≤ 5 MB + magic-byte verification), edit/delete own pending reports, track status timelines, and receive notifications.
  - **Admin / Supervisor**: View dashboard counts & analytics, inspect AI triage suggestions, **approve / edit / reject** reports before official assignment, assign to Department & Officer, edit/delete any report, create Department Officer accounts, and inspect timestamped audit logs.
  - **Department Officer**: View only cases assigned to themselves or their department, post progress updates, and advance permitted statuses (`Assigned` → `In Progress` → `Resolved`) with resolution notes.
- **AI Safety & Fallback**:
  - AI output is strictly labeled as a *recommendation* requiring human supervisor approval before assignment.
  - If external `AI_API_KEY` is not configured or the AI provider fails/times out, the server safely falls back to deterministic rule-based suggestions so no citizen report is ever lost.

## Local Setup

### 1. Prerequisites
- Node.js 20+ (LTS)
- MongoDB (local `mongodb://127.0.0.1:27017/civicsense` or MongoDB Atlas URI)

### 2. Configure & Run Backend (`server/`)
```bash
cd server
cp .env.example .env
# Edit .env with your MONGO_URI and a strong JWT_SECRET
npm install
npm run seed   # Seeds 4 Departments, initial Admin, and initial Department Officers
npm run dev    # Starts API at http://localhost:5000
```

### 3. Configure & Run Frontend (`client/`)
```bash
cd client
cp .env.example .env
# VITE_API_BASE_URL=http://localhost:5000/api
npm install
npm run dev    # Starts React app at http://localhost:5173
```

### 4. Seeded Staff Accounts (Configurable in `server/.env`)
- **Admin / Supervisor**: `admin@civicsense.gov` / `Admin@123`
- **PWD Officer (Road Damage)**: `officer.pwd@civicsense.gov` / `Officer@123`
- **Municipal Officer (Garbage)**: `officer.sanitation@civicsense.gov` / `Officer@123`
- **Water Officer (Water Leakage)**: `officer.water@civicsense.gov` / `Officer@123`
- **Electricity Officer (Streetlight)**: `officer.electric@civicsense.gov` / `Officer@123`

> Citizens register directly through `/register` (`POST /api/auth/register`).

## Running Tests & Verification

```bash
# Backend integration tests (uses mongodb-memory-server — no external DB required)
cd server
npm test

# Frontend lint & production build
cd client
npm run lint
npm run build
```

## Viva Walkthrough Checklist
1. **Health & Security**: Show `GET /api/health`, `bcrypt` password hashing, and JWT `401`/`403` enforcement.
2. **Citizen Submission**: Register a new citizen, submit a report with a valid image, and show the AI draft suggestion + `Under Review` status.
3. **Human Review Gate**: Sign in as Admin, show the pending review queue, edit/approve & assign the report to a Department Officer, and inspect the Audit Log.
4. **Officer Resolution**: Sign in as the assigned Department Officer, add a progress update (`In Progress`), then mark `Resolved` with resolution notes.
5. **Citizen Tracking & Edit/Delete**: Sign back in as Citizen to view the complete status timeline, edit/delete a pending report, and verify audit history visibility across all three roles.
=======
# Final-Project
>>>>>>> f97071440465de2fd851653272610f18b1fbc13c
