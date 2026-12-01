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
cp .env.example .env
npm install
npm run seed
npm run dev
```

Start MongoDB locally before running the seed.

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
