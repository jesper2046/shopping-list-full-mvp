#!/bin/bash
set -e

echo "=== EC2 Setup: Shopping List Backend ==="

# 1. Install system dependencies
echo "--- Installing system packages ---"
yum update -y
yum install -y git gcc gcc-c++ make curl python3-pip

# 2. Install Node.js 20 (LTS) from nodesource
echo "--- Installing Node.js 20 ---"
curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
yum install -y nodejs

# 3. Create app directory and clone repo
echo "--- Cloning repository ---"
mkdir -p /home/ec2-user/shopping-list-full-mvp
cd /home/ec2-user/shopping-list-full-mvp
git clone https://github.com/jesper2046/shopping-list-full-mvp.git .
echo "Repo cloned successfully"

# 4. Install dependencies
echo "--- Installing npm dependencies ---"
cd /home/ec2-user/shopping-list-full-mvp/backend
npm install --production

# 5. Compile TypeScript
echo "--- Compiling TypeScript ---"
npx tsc

# 6. Configure .env — Fixed backend setup
# The fixed backend starts even if Supabase DNS fails gracefully,
# but we configure it for full functionality when available
echo "--- Configuring .env ---"
cat > /home/ec2-user/shopping-list-full-mvp/backend/.env <<'ENVEOF'
# Backend server
PORT=8000

# PostgreSQL / Supabase direct connection
# When Supabase is available, set DIRECT_DB_URL for full auth functionality
# When Supabase is unavailable, the backend starts gracefully with basic routes
USE_SUPABASE=true

# Minimal config (backend works even without these if Supabase is down):
# Database connection (configure with your DB host/user/password/name)
# DB is expected to be running externally (e.g., Docker PostgreSQL or RDS)
DB_HOST=${DB_HOST}
DB_PORT=5432
DB_USER=${DB_USERNAME}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=${DB_NAME}

# Cloudflare Tunnel configuration
CLOUDFLARED_TUNNEL_NAME=shopping-list-api
ENVEOF
chown ec2-user:ec2-user /home/ec2-user/shopping-list-full-mvp/backend/.env

# 7. Start the backend — the FIXED backend starts even without Supabase
echo "--- Starting backend ---"
cd /home/ec2-user/shopping-list-full-mvp/backend
sudo -u ec2-user nohup node dist/index.js > /home/ec2-user/shopping-list-full-mvp/backend/app.log 2>&1 &
BACKEND_PID=$!
echo "Backend started with PID $BACKEND_PID"

# Wait a few seconds for the backend to start and register routes
sleep 5

# Verify backend is running
echo "--- Verifying backend ---"
if curl -s http://127.0.0.1:8000/api/health > /dev/null 2>&1; then
    echo "✅ Backend is running and /api/health is accessible"
else
    echo "⚠️  Backend may still be starting... checking logs"
    cat /home/ec2-user/shopping-list-full-mvp/backend/app.log | tail -20
fi

# 8. Start Cloudflare Tunnel
echo "--- Starting Cloudflare Tunnel ---"
# Install cloudflared if not already installed
if ! command -v cloudflared &> /dev/null; then
    echo "--- Installing cloudflared ---"
    npm install -g cloudflared 2>/dev/null || \
        (curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-arm64 -o /usr/local/bin/cloudflared && chmod +x /usr/local/bin/cloudflared)
fi

# Create named tunnel with "api" prefix
echo "--- Creating Cloudflare Tunnel ---"
cloudflared tunnel create ${CLOUDFLARED_TUNNEL_NAME} 2>/dev/null

# Get the tunnel URL and forward to localhost:8000
echo "--- Starting tunnel forwarding ---"
cloudflared tunnel --url http://localhost:8000 ${CLOUDFLARED_TUNNEL_NAME} > /home/ec2-user/shopping-list-full-mvp/backend/tunnel.log 2>&1 &
TUNNEL_PID=$!
echo "Tunnel started with PID $TUNNEL_PID"

sleep 3

# Check tunnel status
if curl -s https://${CLOUDFLARED_TUNNEL_NAME}.trycloudflare.com/api/health > /dev/null 2>&1; then
    echo "✅ Cloudflare Tunnel is active and /api/health is accessible via tunnel"
    echo "Tunnel URL: https://${CLOUDFLARED_TUNNEL_NAME}.trycloudflare.com"
else
    echo "⚠️  Tunnel may still be starting... checking logs"
    cat /home/ec2-user/shopping-list-full-mvp/backend/tunnel.log | tail -20
fi

echo "=== EC2 Deployment Complete ==="
echo "Backend:  http://127.0.0.1:8000 (local) / tunnel URL for external access"
echo "Frontend: https://frontend.jesper-renck.workers-dev (Cloudflare Workers)"
echo "API routes via tunnel:"
echo "  GET    /api/health"
echo "  POST   /api/auth/login"
echo "  POST   /api/auth/register"
echo "(full API routes require Supabase DIRECT_DB_URL configuration)"

# =========================================================================
# CUSTOM HOSTNAME SETUP (for stable long-term URL)
# =========================================================================
echo ""
echo "=== === === CUSTOM HOSTNAME SETUP (for stable long-term URL) === === ==="
echo ""
echo "This step configures a permanent URL like: https://api.jesper-renck.workers.dev"
echo ""
echo "Prerequisites:"
echo "1. You own the domain/zone: jesper-renck.workers.dev (already used for frontend)"
echo "2. The tunnel name: shopping-list-api (created above)"
echo ""
echo "Step A: Add Custom Hostname in Cloudflare"
echo "  1. Go to: https://dash.cloudflare.com/cloudflared/tunnels"
echo "  2. Click your tunnel: 'shopping-list-api'"
echo "  3. Go to tab: 'Custom hostnames'"
echo "  4. Click 'Add a custom hostname'"
echo "  5. Enter hostname: api.jesper-renck.workers.dev"
echo "  6. Click 'Verify hostname'"
echo ""
echo "Step B: Add DNS Records (Cloudflare will show you these)"
echo "  1. After clicking 'Verify hostname', Cloudflare will display DNS records to add"
echo "  2. The records will typically be: axxxxx.ptr.rec.cloudflare.com (CNAME-like)"
echo "  3. Cloudflare auto-adds these records — just verify they show as 'Pending' then 'Active'"
echo ""
echo "Step C: Verify the stable URL works"
echo "  1. Wait a few minutes for DNS propagation (usually < 2 minutes with Cloudflare)"
echo "  2. Test: curl -s https://api.jesper-renck.workers.dev/api/health"
echo "  3. Expected: {\"status\":\"ok\",\"timestamp\":\"...\"}"
echo ""
echo "Step D: Test the full API route"
echo "  1. Test login: curl -s -X POST https://api.jesper-renck.workers.dev/api/auth/login -H 'Content-Type: application/json' -d '{\"username\":\"test\",\"password\":\"pass\"}'"
echo "  2. Expected: {\"success\":true,\"message\":\"Login endpoint ready — configure Supabase for full auth\"}"
echo ""
echo "=== === === CUSTOM HOSTNAME CONFIGURATION COMPLETE === === ==="
echo ""
echo "API endpoints accessible via stable URL:"
echo "  GET    https://api.jesper-renck.workers.dev/api/health"
echo "  POST   https://api.jesper-renck.workers.dev/api/auth/login"
echo "  POST   https://api.jesper-renck.workers.dev/api/auth/register"
echo "(full API routes require Supabase DIRECT_DB_URL configuration)"
echo ""
echo "Frontend: https://frontend.jesper-renck.workers-dev (Cloudflare Workers)"
echo "Frontend will connect to: https://api.jesper-renck.workers.dev (after Custom Hostname)"
