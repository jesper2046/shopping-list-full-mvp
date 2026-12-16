# DEPLOY.md

# Shopping List MVP Deployment Guide
### Cloudflare Tunnel + AWS EC2 + Supabase PostgreSQL

This guide describes how to deploy and rebuild the entire Shopping List MVP environment from scratch.

---

# Architecture

```text
Users
  │
  ▼
Cloudflare
  │
  ├── Frontend (React + PWA)
  │
  └── API Tunnel
         │
         ▼
      AWS EC2
      Express API
         │
         ▼
   Supabase PostgreSQL
```

## Components

| Component | Description |
|------------|-------------|
| Frontend | React + Vite application with PWA support |
| Backend | Express API running on AWS EC2 (t3.micro) |
| Database | Supabase PostgreSQL |
| Networking | Cloudflare Named Tunnel |
| Authentication | JWT |
| PWA | Installable Progressive Web App |

---

# Prerequisites

- Node.js 20+
- AWS CLI configured (`aws configure`)
- Supabase account and database
- Cloudflare account
- `cloudflared` installed
- Git access to repository

---

# Cloudflare Tunnel

Tunnel name:

```text
shopping-list-api
```

Hostname:

```text
api.jesper-renck.workers.dev
```

The EC2 instance establishes an outbound connection to Cloudflare using `cloudflared`, so no inbound ports are required for API access.

## Create Tunnel

```bash
cloudflared tunnel create shopping-list-api
```

## Create DNS Route

```bash
cloudflared tunnel route dns shopping-list-api api.jesper-renck.workers.dev
```

> The hostname must be associated with a Cloudflare-managed domain.

---

# Deploy Infrastructure

## Remove Existing Stack

```bash
aws cloudformation delete-stack \
  --stack-name shopping-list-mvp \
  --region eu-north-1

aws cloudformation wait stack-delete-complete \
  --stack-name shopping-list-mvp \
  --region eu-north-1
```

## Create Infrastructure

```bash
aws cloudformation create-stack \
  --stack-name shopping-list-mvp \
  --template-body file://infrastructure/cloudformation_ec_only.yaml \
  --capabilities CAPABILITY_NAMED_IAM \
  --region eu-north-1
```

Wait for completion:

```bash
aws cloudformation wait stack-create-complete \
  --stack-name shopping-list-mvp \
  --region eu-north-1
```

View outputs:

```bash
aws cloudformation describe-stacks \
  --stack-name shopping-list-mvp \
  --region eu-north-1 \
  --query "Stacks[0].Outputs" \
  --output table
```

---

# Backend Configuration

Configure the following environment variables:

```env
DB_HOST=
DB_USER=
DB_PASSWORD=
DB_NAME=
PORT=8000
```

## Important

The backend requires a successful database connection.

If Supabase is unavailable:

- API startup fails
- Authentication is unavailable
- No degraded mode is provided

---

# Frontend Build

```bash
cd frontend

npm install
npm run build
```

The build output is generated in:

```text
frontend/dist/
```

---

# Health Check

Verify the backend:

```bash
curl https://api.jesper-renck.workers.dev/api/health
```

Expected response:

```json
{
  "status": "ok",
  "timestamp": "..."
}
```

Requirements:

- EC2 running
- Cloudflare tunnel connected
- Supabase reachable
- `/api/health` endpoint available

---

# Progressive Web App (PWA)

The frontend is configured using `vite-plugin-pwa`.

## Included Features

- Web App Manifest
- Service Worker
- Install Prompt
- Offline app-shell caching
- Update notifications
- Mobile and maskable icons

## Offline Behavior

The service worker caches the application shell and static assets.

Offline synchronization is implemented, local changes can be queued and synchronized when connectivity returns.

---

# Database Migrations

Migrations are stored in:

```text
infrastructure/migrations/
```

Pending migrations are automatically applied during backend startup.

---

# Repository Files

| File | Purpose |
|--------|----------|
| `infrastructure/cloudformation_adapted.yaml` | Infrastructure as code |
| `frontend/src/App.tsx` | Main application |
| `frontend/vite.config.ts` | Vite and PWA configuration |
| `frontend/src/pwa.ts` | Service worker registration |
| `frontend/src/components/UpdatePrompt.tsx` | PWA update notification |
| `frontend/public/icons/` | PWA icons |
| `backend/package.json` | Backend dependencies |

---

# Remove Environment

```bash
aws cloudformation delete-stack \
  --stack-name shopping-list-mvp \
  --region eu-north-1

aws cloudformation wait stack-delete-complete \
  --stack-name shopping-list-mvp \
  --region eu-north-1
```
