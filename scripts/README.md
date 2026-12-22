# Quick Start Deployment

## 1. Manual Setup (One-Time)

### Cloudflare Custom Domain
1. Create tunnel: `cloudflared tunnel create shopping-list-api`
2. Add DNS record: `api.jesper-renck.workers.dev` pointing to your tunnel
3. Configure ingress: `api.jesper-renck.workers.dev` -> `http://localhost:8000`

### Environment Variables
```bash
export DB_PASSWORD="your_supabase_password"
export DB_PROJECT_REF="your_project_ref"
export API_URL="https://api.jesper-renck.workers.dev"
export NEXT_PUBLIC_API_URL="https://api.jesper-renck.workers.dev"
```

## 2. Deploy Backend (EC2)

```bash
cd /c/Users/jespe/hermesProjects/shopping-list-full-mvp
./scripts/deploy-ec2.sh
```

Gets:
- EC2 instance ID
- Public IP address

## 3. Configure Worker

```bash
cd /c/Users/jespe/hermesProjects/shopping-list-full-mvp
wrangler secret put BACKEND_HOST  # Set to EC2 public IP
wrangler secret put DB_PASSWORD   # Set to your password
wrangler deploy
```

## 4. Deploy Frontend

```bash
./scripts/deploy-frontend.sh
```

## 5. Verify

```bash
# Test API
curl https://api.jesper-renck.workers.dev/api/health

# Test Frontend
open https://shopping-list-frontend.pages.dev
```

## Scripts

| Script | Purpose |
|--------|---------|
| `./scripts/build-and-push.sh` | Build Docker image |
| `./scripts/deploy-ec2.sh` | Launch EC2 with container |
| `./scripts/deploy-frontend.sh` | Deploy to Cloudflare Pages |

## Environment

Set these before running scripts:
```bash
export DB_PASSWORD="your_password"
export DB_PROJECT_REF="project_ref"
export API_URL="https://api.yourdomain.workers.dev"
export NEXT_PUBLIC_API_URL="https://api.yourdomain.workers.dev"
```