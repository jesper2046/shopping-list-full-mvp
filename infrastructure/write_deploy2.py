content = """# DEPLOY.md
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

# Supabase CLI (for migrations only)
npm install -g supabase
supabase login                   # or: export SUPABASE_ACCESS_TOKEN=xxx

# Repo
git clone https://github.com/jesper2046/shopping-list-full-mvp.git
cd shopping-list-full-mvp
```

---

## 1. Supabase Database (Existing Project)
```bash
# Use existing Supabase project - get connection details from Supabase Dashboard
# Settings -> Database -> Connection parameters
# Or via CLI if you have project ref:
# supabase status --project-ref <PROJECT_REF>

# Required parameters for CloudFormation:
export DB_HOST=db.<YOUR_PROJECT_REF>.supabase.co    # e.g., db.abcdefghijklmnop.supabase.co
export DB_PASSWORD=<YOUR_DB_PASSWORD>               # From Supabase Dashboard
export DB_NAME=postgres                             # Default database name
export DB_USERNAME=postgres                         # Default username

# Run migrations against existing DB (one-time, or let EC2 user-data do it on first boot)
supabase db push --project-ref <PROJECT_REF> --file infrastructure/migrations/
```

---

## 2. Create Cloudflare Tunnel (one-time, local)
```bash
# Create named tunnel (run locally where cloudflared is authenticated)
cloudflared tunnel create shopping-list-api
# -> outputs TUNNEL_ID (e.g., "abc123-def456-...")

# Get base64-encoded credentials for CloudFormation
TUNNEL_CREDS_B64=$(cat ~/.cloudflared/<TUNNEL_ID>.json | base64 -w0)
echo $TUNNEL_CREDS_B64
# Save this output - you'll pass it as TunnelCredentials parameter
```

---

## 3. AWS EC2 Backend (CloudFormation)
```bash
# Parameters from your existing Supabase project
export DB_HOST=db.<YOUR_PROJECT_REF>.supabase.co
export DB_PASSWORD=<YOUR_DB_PASSWORD>
export TUNNEL_ID=<TUNNEL_ID_FROM_STEP_2>
export TUNNEL_CREDS_B64=<BASE64_FROM_STEP_2>

# Deploy stack (idempotent) - VPC/Subnet params optional (uses default VPC if omitted)
aws cloudformation deploy \\
  --stack-name shopping-list-mvp \\
  --template-file infrastructure/cloudformation_ec2_only.yaml \\
  --capabilities CAPABILITY_NAMED_IAM \\
  --region eu-north-1 \\
  --parameter-overrides \\
    DB_HOST=$DB_HOST \\
    DB_USERNAME=postgres \\
    DB_PASSWORD=$DB_PASSWORD \\
    DB_NAME=postgres \\
    InstanceType=t3.micro \\
    TunnelId=$TUNNEL_ID \\
    TunnelCredentials=$TUNNEL_CREDS_B64 \\
    CustomHostname=api.jesper-renck.workers.dev

# Get tunnel URL from outputs
aws cloudformation describe-stacks \\
  --stack-name shopping-list-mvp \\
  --region eu-north-1 \\
  --query "Stacks[0].Outputs[?OutputKey=='TunnelCustomURL'].OutputValue" \\
  --output text
# -> https://api.jesper-renck.workers.dev
```

**What CloudFormation does (via user-data):**
- Spins up t3.micro EC2 (Amazon Linux 2023) in default VPC (or your specified VPC/Subnet)
- Installs Node.js 20, clones repo, builds backend
- Waits for existing Supabase DB to be ready (polls until `SELECT 1` succeeds)
- Runs database migrations automatically
- Creates `.env` with `USE_SUPABASE=true` + `DIRECT_DB_URL` (constructed from DB params)
- Starts backend on port 8000 via **systemd** (auto-restart on crash/reboot)
- If tunnel credentials provided: writes credentials, creates config.yml, starts **cloudflared via systemd**
- Custom hostname `api.jesper-renck.workers.dev` configured in tunnel ingress (no manual DNS step)

---

## 4. Cloudflare Pages Frontend
```bash
# Build
cd frontend
npm install
npm run build

# Deploy with backend URL as env var
API_URL=https://api.jesper-renck.workers.dev
wrangler pages deploy dist \\
  --project-name=shopping-list-frontend \\
  --env NEXT_PUBLIC_API_URL=$API_URL
```

**What this does:**
- Uploads `frontend/dist` to Cloudflare Pages
- Sets `NEXT_PUBLIC_API_URL=https://api.jesper-renck.workers.dev` at build time
- Frontend available at: `https://shopping-list-frontend.pages.dev`

---

## 5. Verify
```bash
# Backend health
curl https://api.jesper-renck.workers.dev/api/health
# -> {"status":"ok","timestamp":"..."}

# Frontend
curl https://shopping-list-frontend.pages.dev
# -> HTML with <title>The List</title>

# Full API
curl -X POST https://api.jesper-renck.workers.dev/api/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{"username":"test","email":"test@test.com","password":"Test123!","fullName":"Test"}'

# Check service status on EC2 (via SSM or SSH)
aws ssm send-command \\
  --instance-ids <INSTANCE_ID> \\
  --document-name AWS-RunShellScript \\
  --parameters commands='systemctl status shopping-list-backend cloudflared' \\
  --region eu-north-1
```

---

## Full One-Liner (after prerequisites + tunnel created)
```bash
#!/bin/bash
set -e

# 1. Use existing Supabase - just run migrations
supabase db push --project-ref <YOUR_PROJECT_REF> --file infrastructure/migrations/

# 2. Cloudflare Tunnel (one-time, run locally)
cloudflared tunnel create shopping-list-api
TUNNEL_ID=$(cloudflared tunnel list --output json | jq -r '.[] | select(.name=="shopping-list-api") | .id')
TUNNEL_CREDS_B64=$(cat ~/.cloudflared/${TUNNEL_ID}.json | base64 -w0)

# 3. AWS Backend (uses existing Supabase credentials)
aws cloudformation deploy \\
  --stack-name shopping-list-mvp \\
  --template-file infrastructure/cloudformation_ec2_only.yaml \\
  --capabilities CAPABILITY_NAMED_IAM \\
  --region eu-north-1 \\
  --parameter-overrides \\
    DB_HOST=db.<YOUR_PROJECT_REF>.supabase.co \\
    DB_PASSWORD=<YOUR_DB_PASSWORD> \\
    DB_NAME=postgres \\
    DB_USERNAME=postgres \\
    TunnelId=$TUNNEL_ID \\
    TunnelCredentials=$TUNNEL_CREDS_B64 \\
    CustomHostname=api.jesper-renck.workers.dev

# 3b. Get tunnel URL
API_URL=$(aws cloudformation describe-stacks \\
  --stack-name shopping-list-mvp \\
  --region eu-north-1 \\
  --query "Stacks[0].Outputs[?OutputKey=='TunnelCustomURL'].OutputValue" \\
  --output text)

# 4. Frontend
cd frontend
npm install
npm run build
wrangler pages deploy dist \\
  --project-name=shopping-list-frontend \\
  --env NEXT_PUBLIC_API_URL=$API_URL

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

# Cloudflare Tunnel (optional)
cloudflared tunnel delete shopping-list-api

# Supabase: DO NOT DELETE - using existing project
# supabase projects delete <PROJECT_REF>
```

---

## Key Files
| File | Purpose |
|------|---------|
| `infrastructure/cloudformation_ec2_only.yaml` | EC2 + Cloudflare Tunnel (systemd) + Custom Hostname |
| `infrastructure/migrations/` | SQL migrations (auto-applied by EC2 user-data on first boot) |
| `frontend/vite.config.ts` | Vite + PWA config |
| `backend/src/index.ts` | Express API (uses `USE_SUPABASE` flag + `DIRECT_DB_URL`) |
| `backend/.env` | Created by EC2 user-data with Supabase credentials |

---

## Notes
- **No manual dashboard steps** — everything via CLI
- **Supabase assumed existing** — provide `DB_HOST`, `DB_PASSWORD` from your project; no `supabase projects create` needed
- **Custom hostname** `api.jesper-renck.workers.dev` configured in tunnel `config.yml` ingress (no `cloudflared tunnel route dns` needed)
- **Frontend env var** `NEXT_PUBLIC_API_URL` injected at build time via `wrangler pages deploy --env`
- **Backend** uses `USE_SUPABASE=true` + `DIRECT_DB_URL` (constructed from DB params in user-data)
- **Tunnel** uses pre-created named tunnel `shopping-list-api` with credentials passed via CloudFormation params
- **Process management**: Both backend and cloudflared run as systemd services (auto-restart, logging via journald)
- **VPC/Subnet**: Optional parameters — defaults to creating a new VPC with 3 subnets if not provided
- **Supabase wait**: User-data polls DB until ready (handles cold starts / connection pooling)
"""

with open(r'C:\Users\jespe\hermesProjects\shopping-list-full-mvp\DEPLOY.md', 'w', encoding='utf-8') as f:
    f.write(content)
print("DEPLOY.md updated for existing Supabase")