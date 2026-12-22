#!/bin/sh
# Entrypoint for shopping-list-api container
# Handles cloudflared tunnel startup based on environment variables

set -e

echo "Starting shopping-list-api..."

# Set path for migrations (needed because __dirname resolves to . when running node dist/index.js)
export MIGRATIONS_DIR="/app/infrastructure/migrations"

# Start cloudflared tunnel if TUNNEL_ID is provided (named tunnel)
if [ -n "${TUNNEL_ID:-}" ]; then
    echo "Starting cloudflared named tunnel: ${TUNNEL_ID}"
    cloudflared tunnel run --tunnel-id "${TUNNEL_ID}" > /tmp/cloudflared-url.txt 2>&1 &
    TUNNEL_PID=$!
    echo "cloudflared started with PID: ${TUNNEL_PID}"

# Start cloudflared quick tunnel (trycloudflare.com) for local testing
elif [ "${NODE_ENV:-production}" = "development" ] || [ "${USE_QUICK_TUNNEL:-}" = "true" ]; then
    echo "Starting cloudflared quick tunnel (trycloudflare.com)..."
    cloudflared tunnel --url http://localhost:8000 > /tmp/cloudflared-url.txt 2>&1 &
    TUNNEL_PID=$!
    echo "cloudflared quick tunnel started with PID: ${TUNNEL_PID}"
    
    # Wait for tunnel URL to be available
    echo "Waiting for tunnel URL..."
    for i in $(seq 1 30); do
        if grep -q "trycloudflare.com" /tmp/cloudflared-url.txt 2>/dev/null; then
            TUNNEL_URL=$(grep -o 'https://[a-zA-Z0-9-]*\.trycloudflare\.com' /tmp/cloudflared-url.txt | head -1)
            echo "Tunnel URL: ${TUNNEL_URL}"
            break
        fi
        sleep 1
    done
fi

# Start the Node.js application
echo "Starting Node.js application on port ${PORT:-8000}..."
# Force IPv4 DNS resolution for database connections (Supabase IPv6 issues on some networks)
export NODE_OPTIONS="--dns-result-order=ipv4first ${NODE_OPTIONS:-}"
exec node dist/index.js