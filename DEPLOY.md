# DEPLOY.md
# Shopping List MVP Deployment Guide
### Fully Automated: Cloudflare CLI + AWS CLI + Supabase CLI

Zero manual steps. Everything via CLI: Cloudflare (wrangler/cloudflared), AWS (CloudFormation), Supabase (supabase CLI).

---

## Architecture
```
Users -> Cloudflare
  |
  ├── Frontend (Pages) -> https://shopping-list-frontend.pages.dev
  |
  └── API Tunnel -> AWS EC2 (Express) -> Supabase PostgreSQL
        |
        └── Custom hostname: https://api.jesper-renck.workers.dev
```

---

## Prerequisites (one-time)
```bash
# AWS
aws configure                    # AWS credentials + region (eu-north-1)

# Cloudflare
npm install -g wrangler cloudflared
wrangler login                   # or: export CLOUDFLARE_API_TOKEN=xxx; export CLOUDFLARE_ACCOUNT_ID=xxx
cloudflared tunnel login         # authorizes cloudflared for your account

# Supabase
npm install -g supabase
supabase login                   # or: export SUPABASE_ACCESS_TOKEN=xxx

# Repo
git clone https://github.com/jesper2046/shopping-list-full-mvp.git
cd shopping-list-full-mvp
```

---

## 1. Supabase Database (CLI)
```bash
# Create project (or use existing)
supabase projects create shopping-list-mvp --region eu-central-1 --org-id <org-id> --plan free
# -> outputs PROJECT_REF, DB_PASSWORD

# Get connection details
supabase status --project-ref <PROJECT_REF>
# -> DB_HOST=db.<PROJECT_REF>.supabase.co, DB_PORT=5432, DB_NAME=postgres, DB_USER=postgres

# Run migrations
supabase db push --project-ref <PROJECT_REF> --file infrastructure/migrations/
```

---

## 2. AWS EC2 Backend (CloudFormation)
```bash
# Parameters from Supabase
export DB_HOST=db.<PROJECT_REF>.supabase.co
export DB_PASSWORD=<DB_PASSWORD>

# Deploy stack (idempotent)
aws cloudformation deploy   --stack-name shopping-list-mvp   --template-file infrastructure/cloudformation_ec2_only.yaml   --capabilities CAPABILITY_NAMED_IAM   --region eu-north-1   --parameter-overrides     DB_HOST=$DB_HOST     DB_USERNAME=postgres     DB_PASSWORD=$DB_PASSWORD     DB_NAME=postgres     InstanceType=t3.micro

# Get tunnel URL from outputs
aws cloudformation describe-stacks   --stack-name shopping-list-mvp   --region eu-north-1   --query "Stacks[0].Outputs[?OutputKey=='TunnelCustomURL'].OutputValue"   --output text
# -> https://api.jesper-renck.workers.dev
```

**What CloudFormation does (via user-data):**
- Spins up t3.micro EC2 (Amazon Linux 2023)
- Installs Node.js 20, clones repo, builds backend
- Creates `.env` with `USE_SUPABASE=true` + DB credentials
- Starts backend on port 8000
- Creates Cloudflare tunnel `shopping-list-api`
- **Creates DNS route**: `api.jesper-renck.workers.dev` -> tunnel
- Starts tunnel forwarding to localhost:8000

---

## 3. Cloudflare Pages Frontend
```bash
# Build
cd frontend
npm install
npm run build

# Deploy with backend URL as env var
wrangler pages deploy dist   --project-name=shopping-list-frontend   --env NEXT_PUBLIC_API_URL=https://api.jesper-renck.workers.dev
```

**What this does:**
- Uploads `frontend/dist` to Cloudflare Pages
- Sets `NEXT_PUBLIC_API_URL=https://api.jesper-renck.workers.dev` at build time
- Frontend available at: `https://shopping-list-frontend.pages.dev`

---

## 4. Verify
```bash
# Backend health
curl https://api.jesper-renck.workers.dev/api/health
# -> {"status":"ok","timestamp":"..."}

# Frontend
curl https://shopping-list-frontend.pages.dev
# -> HTML with <title>The List</title>

# Full API
curl -X POST https://api.jesper-renck.workers.dev/api/auth/register   -H "Content-Type: application/json"   -d '{"username":"test","email":"test@test.com","password":"Test123!","fullName":"Test"}'
```

---

## Full One-Liner (after prerequisites)
```bash
#!/bin/bash
set -e

# 1. Supabase
supabase projects create shopping-list-mvp --region eu-central-1 --plan free
supabase db push --project-ref <PROJECT_REF> --file infrastructure/migrations/

# 2. AWS Backend
aws cloudformation deploy   --stack-name shopping-list-mvp   --template-file infrastructure/cloudformation_ec2_only.yaml   --capabilities CAPABILITY_NAMED_IAM   --region eu-north-1   --parameter-overrides     DB_HOST=db.<PROJECT_REF>.supabase.co     DB_PASSWORD=<DB_PASSWORD>     DB_NAME=postgres     DB_USERNAME=postgres

# 2b. Get tunnel URL
API_URL=$(aws cloudformation describe-stacks   --stack-name shopping-list-mvp   --region eu-north-1   --query "Stacks[0].Outputs[?OutputKey=='TunnelCustomURL'].OutputValue"   --output text)

# 3. Frontend
cd frontend
npm install
npm run build
wrangler pages deploy dist   --project-name=shopping-list-frontend   --env NEXT_PUBLIC_API_URL=$API_URL

echo "Deployed:"
echo "  Frontend: https://shopping-list-frontend.pages.dev"
echo "  API:      $API_URL"
```

---

## Cleanup
```bash
# AWS
aws cloudformation delete-stack --stack-name shopping-list-mvp --region eu-north-1

# Cloudflare Pages (optional)
wrangler pages project delete shopping-list-frontend

# Supabase
supabase projects delete <PROJECT_REF>
```

---

## Key Files
| File | Purpose |
|------|---------|
| `infrastructure/cloudformation_ec2_only.yaml` | EC2 + Cloudflare Tunnel + DNS route |
| `infrastructure/migrations/` | SQL migrations (auto-applied via supabase CLI) |
| `frontend/vite.config.ts` | Vite + PWA config |
| `backend/src/index.ts` | Express API (uses `USE_SUPABASE` flag) |
| `backend/.env` | Created by EC2 user-data with Supabase credentials |

---

## Notes
- **No manual dashboard steps** -- everything via CLI
- **Custom hostname** `api.jesper-renck.workers.dev` created automatically via `cloudflared tunnel route dns`
- **Frontend env var** `NEXT_PUBLIC_API_URL` injected at build time via `wrangler pages deploy --env`
- **Backend** uses `USE_SUPABASE=true` + `DIRECT_DB_URL` from EC2 user-data
- **Tunnel** uses named tunnel `shopping-list-api` with custom hostname `api.jesper-renck.workers.dev`
