#!/bin/bash
# scripts/setup-tunnel.sh - Generate TUNNEL_ID and tunnel token (one-time)
set -e

echo "=== Cloudflare Tunnel Setup ==="
echo ""

# Step 1: Login to Cloudflare (once)
if [ -z "${WARNGLER_LOGIN_DONE:-}" ]; then
  echo "Step 1: Logging in to Cloudflare..."
  wrangler login
  export WARNGLER_LOGIN_DONE=1
  echo ""
fi

# Step 2: Generate TUNNEL_ID locally
echo "Step 2: Generating TUNNEL_ID locally..."
TUNNEL_ID=$(cloudflared tunnel create shopping-list-api | tail -1 | tr -d ' ')
echo "TUNNEL_ID=$TUNNEL_ID" > .tunnel-id
echo "✓ TUNNEL_ID generated: $TUNNEL_ID"
echo ""

# Step 3: Generate tunnel credentials (stored on EC2 disk for runtime auth)
echo "Step 3: Generating tunnel credentials..."
TUNNEL_ID_SAVE=$(cat .tunnel-id)
cloudflared tunnel token $TUNNEL_ID_SAVE > $HOME/.cloudflared/tunnel-token.txt
echo "✓ Tunnel token saved to $HOME/.cloudflared/tunnel-token.txt"
echo ""

# Step 4: Clean up local tunnel-id file (the ID is now in the container's env / EC2 disk)
echo "Step 4: Cleaning up local file..."
rm .tunnel-id
echo "✓ Local .tunnel-id removed (ID persists in EC2 ~/.cloudflared/ or container env)"
echo ""

# Step 5: Display summary
echo "=== Setup Complete ==="
echo "TUNNEL_ID: $TUNNEL_ID"
echo "Token:  $HOME/.cloudflared/tunnel-token.txt"
echo ""
echo "Next steps:"
echo "  1. Run: ./scripts/deploy-ec2.sh  (TUNNEL_ID will be passed to container)"
echo "  2. Or test locally: docker run -e TUNNEL_ID=$TUNNEL_ID -p 8000:8000 shopping-list-api:latest"