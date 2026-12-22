# DEPLOY.md
# Shopping List MVP Deployment Guide
### Docker Image + Persistent Cloudflare Worker URL

One-time manual setup + 12-months automated operation.

---

## Architecture

```text
Users -> Cloudflare Pages -> Browser
                                      ^
                                      |
                  https://shopping-list-frontend.pages.dev (or custom domain)

                      |
                      v
               Cloudflare Tunnel
                                      ^
                                      |
                      v          Docker Container (EC2, port 8000)
               https://api.jesper-renck.workers.dev   Supabase PostgreSQL
```

**Key points:**
- **Cloudflare Tunnel** creates a persistent `api.jesper-renck.workers.dev` URL that routes to the Docker container on EC2
- The **frontend** (`shopping-list-frontend.pages.dev`) fetches API data from `https://api.jesper-renck.workers.dev` (set via `NEXT_PUBLIC_API_URL` at build time)
- Both frontend and backend use the **same Cloudflare-backed URL structure**, ensuring consistent API calls
- The tunnel is **always-on** (named tunnel, not trycloudflare.com), surviving EC2 restarts and network changes
- Container uses `--restart unless-stopped` for auto-recovery

**Key Changes:**
- Uses pre-built Docker image instead of userdata (faster, more reliable)
- API URL is now a persistent Cloudflare Worker URL (not trycloudflare.com)
- Connection setup can be manual via Cloudflare dashboard if needed
- Designed for 12 months of automatic operation

---

## Prerequisites (One-Time Setup)

### 1. Cloudflare Setup (One-Time)

```bash
# Install Wrangler
npm install -g wrangler

# Login (once) — ties tunnel to your Cloudflare account
wrangler login
# Alternatively: cloudflared tunnel login
```

### 2. Generate TUNNEL_ID Locally (One-Time)

This step generates the Cloudflare Tunnel ID locally. The ID is then passed to the container as an ENV var.

```bash
# Create named tunnel in Cloudflare (returns TUNNEL_ID)
TUNNEL_ID=$(cloudflared tunnel create shopping-list-api | tail -1 | tr -d ' ')
echo "TUNNEL_ID=$TUNNEL_ID" > .tunnel-id

# Generate tunnel credentials (stored on EC2 disk for runtime auth)
# This writes to $HOME/.cloudflared/tunnel-token.txt — used by cloudflared at container start
TUNNEL_ID_SAVE=$(cat .tunnel-id)
cloudflared tunnel token $TUNNEL_ID_SAVE > $HOME/.cloudflared/tunnel-token.txt

# Clean up local file (the ID is now in the container's env)
rm .tunnel-id
echo "✓ TUNNEL_ID generated and saved to $HOME/.cloudflared/tunnel-token.txt"
```

---

## One-Time Manual Tasks

### Task 1: Configure Custom Domain in Cloudflare

1. In Cloudflare Dashboard: DNS > Add record
   - Type: CNAME
   - Name: `api` (or your subdomain)
   - Target: `cname.vercel-dns.com` (or use Cloudflare Tunnel DNS)

2. In Cloudflare Dashboard: Tunnels > Your tunnel > Configure > Add FQDN
   - Enter: `api.jesper-renck.workers.dev` (or yourdomain.com)
   - Service: `http://localhost:8000`

### Task 3: Run Container with Tunnel ID and ENV Vars

```bash
# Set variables (adjust as needed)
export IMAGE_NAME=shopping-list-api
export GHCR_USER=jesper2046  # your GitHub username
export TUNNEL_ID=${TUNNEL_ID:-shopping-list-api}  # Generated during prerequisites; override locally for testing

# Build local Docker image
cd /c/Users/jespe/hermesProjects/shopping-list-full-mvp
docker build -t $IMAGE_NAME:latest -f Dockerfile.backend .

# Tag and push to GitHub Container Registry (GHCR)
# Do NOT push passwords, DB credentials, or secret keys into the image or registry.
# These are passed as ENV when starting the container (see Step 4 below).
docker tag $IMAGE_NAME:latest ghcr.io/$GHCR_USER/$IMAGE_NAME:latest
docker push ghcr.io/$GHCR_USER/$IMAGE_NAME:latest
```

---

## EC2 Deployment (Automated Script)

### Script: deploy-ec2.sh

```bash
#!/bin/bash
# deploy-ec2.sh - Deploy backend Docker container to EC2
# Usage: ./deploy-ec2.sh <environment>
set -e

ENV=${1:-production}
REGION="eu-north-1"
INSTANCE_TYPE="t3.micro"
AMI_ID="ami-076670a611ed497eb"  # Amazon Linux 2023

# Generate TUNNEL_ID locally if not already set
if [ -z "${TUNNEL_ID:-}" ]; then
  echo "Generating TUNNEL_ID locally..."
  TUNNEL_ID=$(cloudflared tunnel create shopping-list-api | tail -1 | tr -d ' ')
  echo "TUNNEL_ID=$TUNNEL_ID" > /tmp/.tunnel-id
fi
echo "Using TUNNEL_ID: $TUNNEL_ID"

API_URL="https://api.jesper-renck.workers.dev"  # Your persistent URL

# Generate user_data for EC2 launch
USER_DATA=$(cat <<'USERDATA_EOF'
#!/bin/bash
set -e
yum update -y
yum install -y docker
systemctl start docker
systemctl enable docker

# Login to GitHub Container Registry (GHCR)
# GITHUB_TOKEN should be a fine-grained PAT or personal token with read:packages scope
echo "${GITHUB_TOKEN}" | docker login ghcr.io -u jesper2046 --password-stdin

# Pull latest image from GitHub Packages
docker pull ghcr.io/jesper2046/shopping-list-api:latest

# Run container with ENV vars passed at startup (no passwords baked in)
# Note: TUNNEL_ID is passed from the host EC2 setup; fallback to default if absent
TUNNEL_ID_FILE="${TUNNEL_ID_FILE:-/tmp/.tunnel-id}"
if [ -f "$TUNNEL_ID_FILE" ]; then
  TUNNEL_ID=$(cat "$TUNNEL_ID_FILE")
else
  TUNNEL_ID="shopping-list-api"
fi

docker run -d \
  --name shopping-list-backend \
  --restart unless-stopped \
  -p 8000:8000 \
  -e PORT=8000 \
  -e USE_SUPABASE=true \
  -e TUNNEL_ID="$TUNNEL_ID" \
  -e DB_HOST="db.YOUR_PROJECT_REF.supabase.co" \
  -e DB_PASSWORD="${DB_PASSWORD}" \
  -e DIRECT_DB_URL="postgresql://postgres@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require" \
  -e API_URL="https://api.jesper-renck.workers.dev" \
  ghcr.io/jesper2046/shopping-list-api:latest

# Log output
docker logs -f shopping-list-backend &
USERDATA_EOF
)

echo "Launching EC2 instance..."
aws ec2 run-instances \
  --image-id $AMI_ID \
  --instance-type $INSTANCE_TYPE \
  --region $REGION \
  --user-data "$USER_DATA" \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=shopping-list-backend}]" \
  --query 'Instances[0].InstanceId' \
  --output text
```

---

## Cloudflare Tunnel Alternative: Worker Route

If tunnel setup is complex, use **Cloudflare Workers with Routes**:

### Worker: api-proxy.js

```javascript
// File: infrastructure/workers/api-proxy.js
const BACKEND_HOST = "YOUR_EC2_PUBLIC_IP";  // Get from EC2 console
const BACKEND_PORT = 8000;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Only proxy API requests
    if (!url.pathname.startsWith('/api/')) {
      return new Response('Not found', { status: 404 });
    }
    
    const backendUrl = `http://${BACKEND_HOST}:${BACKEND_PORT}${url.pathname}${url.search}`;
    
    const response = await fetch(backendUrl, {
      method: request.method,
      headers: request.headers,
      body: request.method !== 'GET' && request.method !== 'HEAD' 
        ? request.body 
        : undefined,
    });
    
    // Add CORS headers
    const newHeaders = new Headers(response.headers);
    newHeaders.set('Access-Control-Allow-Origin', '*');
    
    return new Response(response.body, {
      status: response.status,
      headers: newHeaders,
    });
  }
};
```

### Deploy Worker

```bash
# Create wrangler.toml
cat > wrangler.toml << 'EOF'
name = "shopping-list-api-proxy"
main = "infrastructure/workers/api-proxy.js"
compatibility_date = "2024-01-01"
routes = [
  { pattern = "api.jesper-renck.workers.dev/*", zone_id = "YOUR_ZONE_ID" }
]

[vars]
BACKEND_HOST = "YOUR_EC2_PUBLIC_IP"
EOF

# Deploy
wrangler deploy
```

---

## Frontend Deployment (Auto)

The frontend uses `NEXT_PUBLIC_API_URL` at build time.

### Update frontend/src/api/client.ts for Production

```typescript
const API_BASE = import.meta.env.NEXT_PUBLIC_API_URL || '';
```

### Build and Deploy

```bash
cd /c/Users/jespe/hermesProjects/shopping-list-full-mvp/frontend

# Set API URL for build
export NEXT_PUBLIC_API_URL="https://api.jesper-renck.workers.dev"

# Build
npm install
npm run build

# Deploy to Cloudflare Pages
wrangler pages deploy dist \
  --project-name=shopping-list-frontend \
  --env=production
```

---

## 12-Month Operations

### Monitoring Script: monitor.sh

```bash
#!/bin/bash
# Monitor backend health and startup (run via cron)

# Check if container is running
CONTAINER_STATUS=$(docker inspect -f '{{.State.Running}}' shopping-list-backend 2>/dev/null || echo "unknown")

if [ "$CONTAINER_STATUS" != "true" ]; then
  echo "[$(date)] Container not running!" >> /var/log/shopping-list-health.log
  # Optionally restart: ssh ec2-user@$EC2_HOST "docker restart shopping-list-backend"
fi

# Check API health endpoint
API_URL="https://api.jesper-renck.workers.dev"
health=$(curl -s -o /dev/null -w "%{http_code}" $API_URL/api/health)
if [ "$health" != "200" ]; then
  echo "[$(date)] API unhealthy: $health" >> /var/log/shopping-list-health.log
  # Optionally restart container
  # ssh ec2-user@$EC2_HOST "docker restart shopping-list-backend"
fi

# Check for startup errors in container logs
STARTUP_ERRORS=$(docker logs shopping-list-backend 2>&1 | grep -i "error\|fail\|panic" | tail -5)
if [ -n "$STARTUP_ERRORS" ]; then
  echo "[$(date)] Startup warnings/errors: $STARTUP_ERRORS" >> /var/log/shopping-list-startup.log
fi
```

### Backup Script: backup.sh

```bash
#!/bin/bash
# One-time database backup (for 12-months)
mysqldump -h db.YOUR_PROJECT_REF.supabase.co \
  -u postgres \
  -pYOUR_DB_PASSWORD \
  postgres > backup-$(date +%Y%m%d).sql
```

---

## Quick Start (Run Once)

```bash
# 1. Prerequisites (one-time):
#    Install Cloudflare tools and generate TUNNEL_ID
wrangler login          # or: cloudflared tunnel login
./scripts/setup-tunnel.sh  # Generates TUNNEL_ID and tunnel token

# 2. Build and push Docker image
./scripts/build-and-push.sh

# 3. Launch EC2 (auto-deploys container with tunnel)
#    TUNNEL_ID is automatically passed from the host setup
./scripts/deploy-ec2.sh

# 4. Deploy frontend
export NEXT_PUBLIC_API_URL="https://api.jesper-renck.workers.dev"
./scripts/deploy-frontend.sh
```

---

## Cleanup (If Needed)

```bash
# Terminate EC2
aws ec2 terminate-instances --instance-ids $(aws ec2 describe-instances \
  --filters "Name=tag:Name,Values=shopping-list-backend" \
  --query 'Reservations[0].Instances[0].InstanceId' --output text)

# Delete tunnel
cloudflared tunnel delete shopping-list-api

# Delete Pages project
wrangler pages project delete shopping-list-frontend

# Delete Worker (if used)
wrangler destabil.dev delete shopping-list-api-proxy  # Note: destroy is permanent
```

---

## File: Dockerfile.backend

```dockerfile
# Dockerfile.backend
FROM node:20-alpine AS builder
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --only=production
COPY backend/ .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 8000
CMD ["node", "dist/index.js"]
```

---

## Key Files

| File | Purpose |
|------|---------|
| `Dockerfile.backend` | Multi-stage Docker build |
| `infrastructure/workers/api-proxy.js` | Cloudflare Worker for API routing |
| `wrangler.toml` | Worker/Pages configuration |
| `scripts/deploy-ec2.sh` | EC2 launch script |
| `scripts/build-and-push.sh` | Build Docker image |
| `scripts/deploy-frontend.sh` | Deploy to Cloudflare Pages |

---

## Notes

- **Docker image**: Pre-built, versioned, reproducible
- **Persistent URL**: Your `api.jesper-renck.workers.dev` (or custom domain)
- **Manual step**: One-time tunnel/config setup in Cloudflare dashboard
- **12-month ready**: Uses named tunnel, not trycloudflare.com
- **Auto-recovery**: Container uses `--restart unless-stopped`