#!/bin/bash
# scripts/build-and-push.sh - Build and push Docker image to GitHub Container Registry
set -e

ENV=${1:-production}
IMAGE_NAME="shopping-list-api"
REGISTRY="ghcr.io"
USERNAME="jesper2046"
FULL_IMAGE="${REGISTRY}/${USERNAME}/${IMAGE_NAME}:latest"

echo "Building Docker image: ${FULL_IMAGE}"

# Build the image
docker build -t ${FULL_IMAGE} -f Dockerfile.backend .

# Login to GitHub Container Registry (requires GITHUB_TOKEN env var)
if [ -z "$GITHUB_TOKEN" ]; then
  echo "ERROR: GITHUB_TOKEN environment variable not set"
  echo "Generate a Personal Access Token with 'write:packages' scope"
  echo "Usage: GITHUB_TOKEN=ghp_xxx $0"
  exit 1
fi

echo "Logging in to GitHub Container Registry..."
echo "${GITHUB_TOKEN}" | docker login ${REGISTRY} -u ${USERNAME} --password-stdin

# Push the image
echo "Pushing image..."
docker push ${FULL_IMAGE}

echo ""
echo "Image pushed successfully: ${FULL_IMAGE}"
echo ""
echo "To use on EC2: docker pull ${FULL_IMAGE}"