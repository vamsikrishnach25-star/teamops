# TeamOps

An internal workflow and reporting dashboard built with the MERN stack, featuring role-based access control (RBAC) across 4 user roles and real-time analytics powered by MongoDB aggregation pipelines.

## Overview

TeamOps simulates an internal tool used by engineering teams to manage projects, track tasks through a Kanban-style workflow, and view analytics on team workload and completion rates — with strict role-based permissions enforced at both the API and UI layer.

## Features

- **Authentication** — JWT-based login/registration with bcrypt password hashing
- **Role-Based Access Control** — 4 distinct roles (`admin`, `manager`, `contributor`, `viewer`) with layered authorization:
  - Route-level restrictions (middleware gates entire endpoints by role)
  - Resource-level ownership checks (e.g. only project members/creators can view a project)
  - Field-level restrictions (e.g. contributors can only update task *status*, not title/priority)
- **Workflow Dashboard** — Kanban board with live status updates across 4 task states
- **Reports Dashboard** — analytics on task status breakdown and team workload, computed via MongoDB aggregation pipelines joining Tasks and Users collections
- **Admin Dashboard** — user management with inline role editing, with safeguards preventing self-demotion/self-deletion

## Tech Stack

**Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcrypt
**Frontend:** React (Vite), React Router, Tailwind CSS, Recharts, Axios

## API Endpoints (19 total)

| Resource | Endpoints |
|---|---|
| Auth | `POST /register`, `POST /login`, `GET /me` |
| Projects | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| Tasks | `POST /`, `GET /`, `GET /:id`, `PUT /:id`, `DELETE /:id` |
| Reports | `GET /overview`, `GET /task-summary`, `GET /workload` |
| Users | `GET /`, `PUT /:id/role`, `DELETE /:id` |

## Project Structure

## Running Locally

**Backend:**
```bash
cd backend
npm install
# create a .env file with MONGO_URI, JWT_SECRET, JWT_EXPIRES_IN, PORT
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## Roles & Permissions

| Action | Admin | Manager | Contributor | Viewer |
|---|---|---|---|---|
| Create/delete projects | ✅ | Create only | ❌ | ❌ |
| Create/edit tasks (full) | ✅ | ✅ | ❌ | ❌ |
| Update own task status | ✅ | ✅ | ✅ | ❌ |
| View reports/analytics | ✅ | ✅ | ❌ | ❌ |
| Manage users/roles | ✅ | ❌ | ❌ | ❌ |