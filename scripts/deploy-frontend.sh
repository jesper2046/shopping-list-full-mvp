#!/bin/bash
# scripts/deploy-frontend.sh - Build and deploy frontend to Cloudflare Pages
set -e

ENV=${1:-production}
PROJECT_NAME="shopping-list-frontend"

# Required environment variable
if [ -z "$API_URL" ]; then
  echo "ERROR: API_URL environment variable not set"
  echo "Usage: API_URL=https://api.yourdomain.workers.dev $0"
  exit 1
fi

echo "Deploying frontend to Cloudflare Pages..."
echo "API URL: ${API_URL}"

cd /c/Users/jespe/hermesProjects/shopping-list-full-mvp

# Install dependencies (skip if node_modules exists)
if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  cd frontend
  npm install
  cd ..
fi

# Build with API URL
echo "Building frontend..."
cd frontend
NEXT_PUBLIC_API_URL="${API_URL}" npm run build
cd ..

# Deploy to Cloudflare Pages
echo "Deploying to Cloudflare Pages..."
wrangler pages deploy frontend/dist \
  --project-name="${PROJECT_NAME}" \
  --env="${ENV}" \
  --branch="${ENV}" \
  --metadata="{\"api_url\": \"${API_URL}\"}"

echo ""
echo "Frontend deployed successfully!"
echo ""
echo "URL: https://${PROJECT_NAME}.pages.dev"
echo "API: ${API_URL}"