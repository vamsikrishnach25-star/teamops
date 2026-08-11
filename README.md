# TeamOps

[![Backend Tests](https://github.com/vamsikrishnach25-star/teamops/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/vamsikrishnach25-star/teamops/actions/workflows/backend-tests.yml)

An internal workflow and reporting dashboard built with the MERN stack, featuring role-based access control (RBAC) across 4 user roles and real-time analytics powered by MongoDB aggregation pipelines.

**Live demo:** [teamops-two.vercel.app](https://teamops-two.vercel.app) (frontend on Vercel) — API on [Render](https://teamops-1lkm.onrender.com/api/health)

> The backend is on Render's free tier, which spins down after inactivity. The first request after a period of idle time can take 30-50 seconds to wake up — that's expected, not a bug.

## Overview

TeamOps simulates an internal tool used by engineering teams to manage projects, track tasks through a Kanban-style workflow, and view analytics on team workload and completion rates — with strict role-based permissions enforced at both the API and UI layer.

## Screenshots

| Login | Workflow Board | Reports |
|---|---|---|
| ![Login](docs/screenshots/LoginPage.png) | ![Workflow board](docs/screenshots/Workflow.png) | ![Reports dashboard](docs/screenshots/Reports.png) |

**Role-based views** — same app, same login flow, different permissions depending on who's signed in:

| Admin | Manager | Contributor | Viewer |
|---|---|---|---|
| ![Admin dashboard](docs/screenshots/Admin_DashBoard.png) | ![Manager dashboard](docs/screenshots/Manager_DashBoard.png) | ![Contributor dashboard](docs/screenshots/Contributer_DashBoard.png) | ![Viewer dashboard](docs/screenshots/Viewer_DashBoard.png) |

Admins additionally get the user management view:

![User management](docs/screenshots/Users.png)

## Features

- **Authentication** — JWT-based login/registration with bcrypt password hashing
- **Role-Based Access Control** — 4 distinct roles (`admin`, `manager`, `contributor`, `viewer`) with layered authorization:
  - Route-level restrictions (middleware gates entire endpoints by role)
  - Resource-level ownership checks (e.g. only project members/creators can view a project)
  - Field-level restrictions (e.g. contributors can only update task *status*, not title/priority)
- **Workflow Dashboard** — Kanban board with live status updates across 4 task states, in-app project/task creation, and client-side search + filtering (by project, priority, title)
- **Reports Dashboard** — analytics on task status breakdown and team workload, computed via MongoDB aggregation pipelines joining Tasks and Users collections
- **Admin Dashboard** — user management with inline role editing, with safeguards preventing self-demotion/self-deletion
- **Toast notifications** — consistent success/error feedback across the app instead of one-off inline banners
- **Hardened API** — Helmet security headers, rate-limited auth endpoints, and a centralized error handler that turns Mongoose/validation errors into clean JSON responses instead of stack traces
- **Test suite** — Jest + Supertest coverage of every route's RBAC rules (route, resource, and field level), run against mocked models so `npm test` needs no database or network access

## Tech Stack

**Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcrypt, Helmet, express-rate-limit
**Frontend:** React (Vite), React Router, Tailwind CSS, Recharts, Axios
**Testing:** Jest, Supertest

## API Endpoints (19 total)

| Resource | Endpoints |
|---|---|
| Auth | `POST /register`, `POST /login`, `GET /me` |
| Projects | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| Tasks | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| Reports | `GET /overview`, `GET /task-summary`, `GET /workload` |
| Users | `GET /`, `PUT /:id/role`, `DELETE /:id` |

## Project Structure

```
TeamOps/
├── backend/
│   ├── app.js              # Express app: middleware, routes, error handlers
│   ├── server.js            # Mongo connection + HTTP listener
│   ├── controllers/         # Route handlers (auth, projects, tasks, reports, users)
│   ├── middleware/           # JWT auth/authorize + centralized error handling
│   ├── models/               # Mongoose schemas (User, Project, Task)
│   ├── routes/                # Express routers, wired to RBAC middleware
│   └── tests/                  # Jest + Supertest suite (mocked models)
└── frontend/
    └── src/
        ├── api/               # Axios wrappers per resource
        ├── components/        # Layout, Modal, ProtectedRoute, create-project/task modals
        ├── context/            # Auth + Toast providers
        └── pages/               # Login, Workflow, Reports, Admin
```

## Running Locally

**Backend:**
```bash
cd backend
npm install
cp .env.example .env   # then fill in MONGO_URI and JWT_SECRET
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

**Tests:**
```bash
cd backend
npm test
```

## Roles & Permissions

| Action | Admin | Manager | Contributor | Viewer |
|---|---|---|---|---|
| Create/delete projects | ✅ | Create only | ❌ | ❌ |
| Create/edit tasks (full) | ✅ | ✅ | ❌ | ❌ |
| Update own task status | ✅ | ✅ | ✅ | ❌ |
| View reports/analytics | ✅ | ✅ | ❌ | ❌ |
| Manage users/roles | ✅ | ❌ | ❌ | ❌ |

## Security Notes

- Never commit a real `.env` — `backend/.env.example` documents the required variables.
- Auth endpoints (`/api/auth/*`) are rate-limited to slow down brute-force attempts.
- All responses go through a centralized error handler, so malformed IDs, validation failures, and duplicate-key errors return clean JSON instead of a raw stack trace.
