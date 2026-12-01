# LeadZam CRM - RBAC Assignment

A full-stack CRM with organisation isolation, dynamic permission templates and lead-level access control.

## Stack
- React + Vite
- Node.js + Express
- MongoDB + Mongoose
- JWT cookie authentication

MongoDB was used instead of PostgreSQL because it fits the existing project and is already configured in the repository.

## Setup

### 1. Backend
```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and set `JWT_KEY` to a long, random secret. In PowerShell, run `Copy-Item .env.example .env` from the `backend` folder; in Bash, run `cp .env.example .env`. Ensure MongoDB is running and `MONGO_URI` points to it, then run:
```bash
npm run seed
npm run dev
```

The seed command adds the demo organisation and accounts without deleting existing application data. Demo accounts use `Password123!`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/setup` to create a new organisation.

## Demo Login

| Role | Email | Password |
|---|---|---|
| Owner | owner@leadzam.com | Password123! |
| Senior Caller | senior@leadzam.com | Password123! |
| Junior Caller | junior@leadzam.com | Password123! |

## Security
- JWT authentication is verified on protected APIs.
- Every lead query is filtered by `organisation`.
- Lead actions resolve the user's permission template on every API request.
- Template updates immediately affect all assigned users.
- Assigned-only visibility is enforced by the backend.
- Organisation owners can only manage resources in their organisation.
- Organisation-scoped accounts with the `user` role are read-only: they can view leads when their template allows it, but cannot create, edit, delete, export, or manage team access.
- Owners can also add roster-only employees with no login account; these entries can be assigned leads, and duplicate email addresses are allowed for roster records.

## Design notes
- Reusable permission templates follow an RBAC approach: users receive permissions through an organisation-owned template rather than hardcoded job titles.
- Tenant ownership is checked on backend queries and writes; lead visibility further scopes records to either the assignee or the whole organisation.
- Templates are loaded on each request so permission changes take effect without requiring users to sign in again.
