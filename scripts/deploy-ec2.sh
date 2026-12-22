#!/bin/bash
# scripts/deploy-ec2.sh - Deploy backend Docker container to EC2
set -e

ENV=${1:-production}
REGION="eu-north-1"
INSTANCE_TYPE="t3.micro"
AMI_ID="ami-076670a611ed497eb"  # Amazon Linux 2023

# Required environment variables
if [ -z "$DB_PASSWORD" ]; then
  echo "ERROR: DB_PASSWORD environment variable not set"
  echo "Usage: DB_PASSWORD=your_password $0"
  exit 1
fi

if [ -z "$API_URL" ]; then
  echo "ERROR: API_URL environment variable not set"
  echo "Usage: API_URL=https://api.yourdomain.workers.dev $0"
  exit 1
fi

# Optional: Your Supabase project ref
DB_PROJECT_REF=${DB_PROJECT_REF:-"YOUR_PROJECT_REF"}
DB_HOST="db.${DB_PROJECT_REF}.supabase.co"

echo "Launching EC2 instance in ${REGION}..."
echo "API URL: ${API_URL}"
echo "DB Host: ${DB_HOST}"

# User data script for EC2
USER_DATA=$(cat <<'USERDATA_EOF'
#!/bin/bash
set -e

# Update and install Docker
yum update -y
amazon-linux-extras enable docker 2>/dev/null || yum install -y docker
yum install -y docker
systemctl start docker
systemctl enable docker

# Wait for Docker to be ready
sleep 5

# Build and run the application container
cd /tmp

# Create Dockerfile
cat > Dockerfile << 'DOCKERFILE_EOF'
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
DOCKERFILE_EOF

# Download source code
rm -rf shopping-list-full-mvp
git clone https://github.com/jesper2046/shopping-list-full-mvp.git .

# Build Docker image
docker build -t shopping-list-api:latest -f Dockerfile.backend .

# Run container
cat > .env << ENV_EOF
PORT=8000
USE_SUPABASE=true
DIRECT_DB_URL=postgresql://postgres:DB_PASSWORD_PLACEHOLDER@DB_HOST_PLACEHOLDER:5432/postgres?sslmode=require
API_URL=API_URL_PLACEHOLDER
ENV_EOF

# Replace placeholders
sed -i "s|DB_PASSWORD_PLACEHOLDER|${DB_PASSWORD}|g" .env
sed -i "s|DB_HOST_PLACEHOLDER|${DB_HOST}|g" .env
sed -i "s|API_URL_PLACEHOLDER|${API_URL}|g" .env

# Run with environment file
docker run -d \
  --name shopping-list-backend \
  --restart unless-stopped \
  -p 8000:8000 \
  --env-file .env \
  shopping-list-api:latest

echo "Container started successfully"
USERDATA_EOF
)

# Launch EC2 instance
INSTANCE_ID=$(aws ec2 run-instances \
  --image-id $AMI_ID \
  --instance-type $INSTANCE_TYPE \
  --region $REGION \
  --user-data "$USER_DATA" \
  --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=shopping-list-backend},{Key=Environment,Value=${ENV}}]" \
  --query 'Instances[0].InstanceId' \
  --output text)

echo "Instance launched: $INSTANCE_ID"

# Wait for instance to be running
echo "Waiting for instance to be running..."
aws ec2 wait instance-running --instance-ids $INSTANCE_ID --region $REGION

# Get public IP
PUBLIC_IP=$(aws ec2 describe-instances \
  --instance-ids $INSTANCE_ID \
  --region $REGION \
  --query 'Reservations[0].Instances[0].PublicIpAddress' \
  --output text)

echo "Instance public IP: $PUBLIC_IP"
echo ""
echo "Instance ID: $INSTANCE_ID"
echo "Public IP: $PUBLIC_IP"
echo ""
echo "Next steps:"
echo "1. Verify backend: curl http://${PUBLIC_IP}:8000/api/health"
echo "2. Verify tunnel: curl ${API_URL}/api/health"
echo "3. Update wrangler.toml with BACKEND_HOST=${PUBLIC_IP}"
echo "4. Run deploy-frontend.sh"