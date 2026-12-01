# CampusFind — Campus Lost & Found Portal

A full-stack MERN application enabling university students and campus security staff to report, auto-match, and securely verify ownership of misplaced items using **Proof of Evidence** (identification marks, HMAC-hashed serial/IMEI numbers, and privately stored purchase invoices accessed via short-lived signed URLs).

## Architecture Overview

- **Frontend (`client/`)**: React + Vite + Tailwind CSS
- **Backend (`server/`)**: Node.js + Express + Mongoose + Zod + Multer
- **Database**: MongoDB
- **Security & Privacy**:
  - University email domain enforcement (`ALLOWED_EMAIL_DOMAIN`)
  - Private `ownerEvidence` and `finderVerification` fields (`select: false`, stripped from public feed responses)
  - SHA-256 HMAC hashing for serial/IMEI matching without exposing raw identifiers
  - 5-minute HMAC-signed URLs for private invoice/ownership proof files

## Local Setup

### 1. Configure Secrets (`server/dark.env`)
Copy `server/.env.example` to `server/dark.env` (gitignored) and set strong secrets and your `MONGODB_URI`:

```bash
cd server
cp .env.example dark.env
npm install
npm run dev
```

### 2. Start Frontend (`client/`)
```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173`.

### 3. Demo Accounts (Development Seed)
- **Student:** `student@college.edu` / `Student@123`
- **Campus Security Desk:** `security@college.edu` / `Security@123`

## API Endpoints (`/api/v1`)
- `POST /auth/register`, `POST /auth/verify-email`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`
- `GET /items`, `POST /items`, `GET /items/:id`, `PATCH /items/:id`, `POST /items/:id/evidence`, `GET /items/:id/matches`, `DELETE /items/:id`
- `POST /items/:itemId/claims`, `GET /items/:itemId/claims`, `GET /claims/me`, `PATCH /claims/:claimId/decision`, `POST /claims/:claimId/confirm-handover`, `POST /claims/:claimId/escalate`
- `GET /evidence/signed-url`, `GET /evidence/download`
- `GET /admin/custody-items`, `PATCH /admin/items/:id/custody`, `GET /admin/claims/escalated`
- `GET /notifications`, `PATCH /notifications/:id/read`
