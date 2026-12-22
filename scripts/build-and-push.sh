#!/bin/bash
# scripts/build-and-push.sh - Build and push Docker image
set -e

ENV=${1:-production}
IMAGE_NAME="shopping-list-api"

# Registry options (uncomment your preferred one)

## Option 1: Google Artifact Registry
# REGISTRY=$(gcloud config get-value project 2>/dev/null || echo "your-project-id")
# REPO="us-docker.pkg.dev"
# IMAGE_URI="${REGISTRY}/${REPO}/shopping-list/${IMAGE_NAME}:${ENV}-$(date +%Y%m%d)"

## Option 2: GitHub Container Registry  
# IMAGE_URI="ghcr.io/jesper2046/${IMAGE_NAME}:${ENV}-$(date +%Y%m%d)"

## Option 3: Keep local (EC2 will pull from local registry)
# IMAGE_URI="${IMAGE_NAME}:latest"

echo "Building Docker image: ${IMAGE_NAME}"

# Build the image
docker build -t ${IMAGE_NAME}:latest -f Dockerfile.backend .

echo "Image built successfully: ${IMAGE_NAME}:latest"
echo ""
echo "Next steps:"
echo "1. For EC2 deployment, ensure image is accessible locally: docker images"
echo "2. If using remote registry, ensure EC2 can pull (set up credentials)"