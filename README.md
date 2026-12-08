# Alwaris Logistics ERP - Backend

## Setup

1. Copy `.env.example` → `.env` and fill values.
2. Install dependencies:

```bash
npm install
```

3. Start server:

```bash
npm run dev
```

Health check: `GET /health`

## Authentication

- `POST /api/v1/auth/login`
- `GET|POST|PATCH|DELETE /api/v1/users` (Admin-managed users with roles: `Admin` and `Operator`)
- JWT Bearer token required for protected routes.

## Seed (Admin)

This backend expects at least one `Admin` user to exist.

Run:

```bash
npm run seed:admin
```

Defaults:

- `ADMIN_EMAIL`: `admin@companyname.com`
- `ADMIN_PASSWORD`: `Admin@12345`
- `ADMIN_NAME`: `System Admin`

## Employee login accounts

Admins create employees with an email and password (at least 8 characters, at most
72 UTF-8 bytes). Creation also creates a linked Operator account. Existing
employees can receive a login by setting a password in Edit Employee; for linked
accounts, leaving it blank preserves the password and entering a new one resets it.
An email already used by another login is rejected; accounts are never linked by
email automatically. Employee email/name/active changes synchronize to the linked
account, and deleting an employee disables and soft-deletes that account.
Employee creation, editing and deletion are admin-only; Operators retain read access.

These writes use MongoDB transactions and require a replica set or sharded cluster
(MongoDB Atlas supports this). A standalone MongoDB server must be configured as a
replica set before using these operations. Deploy the backend and frontend together.
Existing employee records need no migration; without a linked user they show
"Not created" until an admin sets their login password.
