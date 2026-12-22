content = r'''AWSTemplateFormatVersion: '2010-09-09'
Description: >-
  Shopping List MVP - EC2 backend only (Cloudflare Tunnel + Supabase)
  No S3 or RDS resources - EC2 with backend app, Cloudflare Tunnel for exposure.

Parameters:
  InstanceType:
    Type: String
    Default: t3.micro
    AllowedValues:
      - t3.micro
      - t2.micro
    Description: "EC2 instance type (Free Tier eligible: t3.micro)"
  KeyName:
    Type: String
    Default: ""
    Description: "Name of an existing EC2 KeyPair to enable SSH access (leave empty to disable SSH)"
  EC2SSHLocation:
    Type: String
    MinLength: 9
    MaxLength: 18
    Default: 0.0.0.0/0
    AllowedPattern: '(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})/(\\d{1,2})'
    Description: "IP address range allowed to SSH into the EC2 instance"
  VPCId:
    Type: AWS::EC2::VPC::Id
    Default: ""
    Description: "VPC to deploy into (leave empty to use default VPC)"
  SubnetId1:
    Type: AWS::EC2::Subnet::Id
    Default: ""
    Description: "First subnet for EC2 (leave empty to use first default subnet)"
  SubnetId2:
    Type: AWS::EC2::Subnet::Id
    Default: ""
    Description: "Second subnet (reserved, leave empty)"
  SubnetId3:
    Type: AWS::EC2::Subnet::Id
    Default: ""
    Description: "Third subnet (reserved, leave empty)"
  # Cloudflare Tunnel credentials (pre-create tunnel locally: cloudflared tunnel create shopping-list-api)
  TunnelId:
    Type: String
    Default: ""
    Description: "Cloudflare Tunnel ID (from 'cloudflared tunnel create shopping-list-api')"
  TunnelCredentials:
    Type: String
    Default: ""
    Description: "Base64-encoded tunnel credentials.json (cat ~/.cloudflared/<TUNNEL_ID>.json | base64 -w0)"
  CustomHostname:
    Type: String
    Default: "api.jesper-renck.workers.dev"
    Description: "Custom hostname for the tunnel (requires Cloudflare zone ownership)"
  DB_HOST:
    Type: String
    Description: "Supabase database host (db.<PROJECT_REF>.supabase.co)"
  DB_USERNAME:
    Type: String
    Default: "postgres"
    Description: "Supabase database username"
  DB_PASSWORD:
    Type: String
    NoEcho: true
    Description: "Supabase database password"
  DB_NAME:
    Type: String
    Default: "postgres"
    Description: "Supabase database name"

Conditions:
  # Disable SSH if KeyName is empty
  EnableSSH: !Not [!Equals [!Ref KeyName, ""]]
  # Use default VPC if not provided
  UseDefaultVPC: !Equals [!Ref VPCId, ""]
  # Use default subnets if not provided
  UseDefaultSubnets: !Equals [!Ref SubnetId1, ""]
  # Has tunnel credentials
  HasTunnelCreds: !Not [!Equals [!Ref TunnelCredentials, ""]]
  # Has tunnel ID
  HasTunnelId: !Not [!Equals [!Ref TunnelId, ""]]

Resources:

  # ====================
  # Default VPC/Subnet Lookups (used when parameters not provided)
  # ====================
  DefaultVPC:
    Type: AWS::EC2::VPC
    Condition: UseDefaultVPC
    Properties:
      CidrBlock: 10.0.0.0/16
      EnableDnsHostnames: true
      EnableDnsSupport: true
      Tags:
        - Key: Name
          Value: shopping-list-default-vpc

  DefaultSubnet1:
    Type: AWS::EC2::Subnet
    Condition: UseDefaultSubnets
    Properties:
      VpcId: !Ref DefaultVPC
      CidrBlock: 10.0.1.0/24
      AvailabilityZone: !Select [0, !GetAZs ""]
      MapPublicIpOnLaunch: true
      Tags:
        - Key: Name
          Value: shopping-list-subnet-1

  DefaultSubnet2:
    Type: AWS::EC2::Subnet
    Condition: UseDefaultSubnets
    Properties:
      VpcId: !Ref DefaultVPC
      CidrBlock: 10.0.2.0/24
      AvailabilityZone: !Select [1, !GetAZs ""]
      MapPublicIpOnLaunch: true
      Tags:
        - Key: Name
          Value: shopping-list-subnet-2

  DefaultSubnet3:
    Type: AWS::EC2::Subnet
    Condition: UseDefaultSubnets
    Properties:
      VpcId: !Ref DefaultVPC
      CidrBlock: 10.0.3.0/24
      AvailabilityZone: !Select [2, !GetAZs ""]
      MapPublicIpOnLaunch: true
      Tags:
        - Key: Name
          Value: shopping-list-subnet-3

  # ====================
  # EC2 Security Group
  # ====================
  # Note: Cloudflare Tunnel uses outbound-only connection, so we don't need
  # to open port 8000 to the world. Only SSH access is allowed.
  EC2SecurityGroup:
    Type: AWS::EC2::SecurityGroup
    Properties:
      GroupDescription: "Allow SSH and allow Cloudflare Tunnel connectivity"
      VpcId: !If [UseDefaultVPC, !Ref DefaultVPC, !Ref VPCId]
      SecurityGroupIngress:
        - IpProtocol: tcp
          FromPort: 22
          ToPort: 22
          CidrIp: !Ref EC2SSHLocation
          Description: "SSH access"
        - IpProtocol: tcp
          FromPort: 443
          ToPort: 443
          CidrIp: 0.0.0.0/0
          Description: "Outbound HTTPS / Cloudflare connectivity"
          # Note: This is actually egress, but placed here for organization
      SecurityGroupEgress:
        - IpProtocol: tcp
          FromPort: 443
          ToPort: 443
          CidrIp: 0.0.0.0/0
          Description: "Inbound HTTPS from Cloudflare"
        - IpProtocol: tcp
          FromPort: 80
          ToPort: 80
          CidrIp: 0.0.0.0/0
          Description: "Inbound HTTP from Cloudflare challenges"
        - IpProtocol: -1
          CidrIp: 0.0.0.0/0
          Description: "All other outbound (tunnel connection)"

  # ====================
  # EC2 Instance
  # ====================
  BackendEC2:
    Type: AWS::EC2::Instance
    DependsOn: EC2SecurityGroup
    Properties:
      InstanceType: !Ref InstanceType
      ImageId: ami-076670a611ed497eb  # Amazon Linux 2023
      IamInstanceProfile: !Ref EC2InstanceProfile
      SubnetId: !If [UseDefaultSubnets, !Ref DefaultSubnet1, !Ref SubnetId1]
      SecurityGroupIds:
        - !Ref EC2SecurityGroup
      UserData:
        Fn::Base64: !Sub |
          #!/bin/bash
          set -e

          # CloudFormation passes parameters as env vars
          DB_HOST="${DB_HOST}"
          DB_USERNAME="${DB_USERNAME}"
          DB_PASSWORD="${DB_PASSWORD}"
          DB_NAME="${DB_NAME}"
          TUNNEL_ID="${TunnelId}"
          TUNNEL_CREDS_B64="${TunnelCredentials}"
          CUSTOM_HOSTNAME="${CustomHostname}"

          # Construct DIRECT_DB_URL for Supabase (required for USE_SUPABASE=true)
          DIRECT_DB_URL="postgresql://${DB_USERNAME}:${DB_PASSWORD}@${DB_HOST}:5432/${DB_NAME}?sslmode=require"

          echo "=== EC2: Installing system dependencies ==="
          yum update -y
          yum install -y git gcc gcc-c++ make curl postgresql15

          echo "=== EC2: Installing Node.js 20 LTS ==="
          curl -fsSL https://rpm.nodesource.com/setup_20.x | bash -
          yum install -y nodejs

          echo "=== EC2: Cloning repository ==="
          mkdir -p /home/ec2-user/shopping-list-full-mvp
          cd /home/ec2-user/shopping-list-full-mvp
          git clone https://github.com/jesper2046/shopping-list-full-mvp.git .
          echo "Repo cloned successfully"

          echo "=== EC2: Installing npm dependencies ==="
          cd /home/ec2-user/shopping-list-full-mvp/backend
          npm install --production

          echo "=== EC2: Compiling TypeScript ==="
          npx tsc

          echo "=== EC2: Waiting for Supabase database to be ready ==="
          # Supabase project creation is async; wait until DB accepts connections
          for i in {1..30}; do
            if PGPASSWORD="${DB_PASSWORD}" psql -h "${DB_HOST}" -U "${DB_USERNAME}" -d "${DB_NAME}" -c "SELECT 1" >/dev/null 2>&1; then
              echo "✅ Database is ready"
              break
            fi
            echo "Waiting for database... (attempt $i/30)"
            sleep 10
          done

          echo "=== EC2: Running database migrations ==="
          # Run migrations via backend (uses Umzug)
          cd /home/ec2-user/shopping-list-full-mvp/backend
          sudo -u ec2-user DIRECT_DB_URL="${DIRECT_DB_URL}" USE_SUPABASE=true node -e "
            const { Pool } = require('pg');
            const pool = new Pool({ connectionString: process.env.DIRECT_DB_URL });
            const fs = require('fs');
            const path = require('path');
            const migrationsDir = path.join(__dirname, '..', '..', 'infrastructure', 'migrations');
            const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
            for (const file of files) {
              const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
              await pool.query(sql);
              console.log('Applied migration:', file);
            }
            await pool.end();
            console.log('All migrations applied');
          "

          echo "=== EC2: Configuring .env ==="
          cat > /home/ec2-user/shopping-list-full-mvp/backend/.env <<ENVEOF
# Backend server
PORT=8000

# Supabase PostgreSQL (USE_SUPABASE=true requires DIRECT_DB_URL)
USE_SUPABASE=true
DIRECT_DB_URL=${DIRECT_DB_URL}

# Fallback individual params (not used when DIRECT_DB_URL is set)
DB_HOST=${DB_HOST}
DB_PORT=5432
DB_USER=${DB_USERNAME}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=${DB_NAME}
ENVEOF
          chown -R ec2-user:ec2-user /home/ec2-user/shopping-list-full-mvp/backend/.env

          echo "=== EC2: Creating systemd service for backend ==="
          cat > /etc/systemd/system/shopping-list-backend.service <<SVC_EOF
[Unit]
Description=Shopping List Backend
After=network.target

[Service]
Type=simple
User=ec2-user
WorkingDirectory=/home/ec2-user/shopping-list-full-mvp/backend
EnvironmentFile=/home/ec2-user/shopping-list-full-mvp/backend/.env
ExecStart=/usr/bin/node dist/index.js
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
SVC_EOF

          systemctl daemon-reload
          systemctl enable shopping-list-backend
          systemctl start shopping-list-backend

          echo "=== EC2: Waiting for backend to start ==="
          for i in {1..20}; do
            if curl -s http://127.0.0.1:8000/api/health > /dev/null 2>&1; then
              echo "✅ Backend is running and /api/health is accessible"
              break
            fi
            echo "Waiting for backend... (attempt $i/20)"
            sleep 3
          done

          echo "=== EC2: Installing cloudflared (amd64) ==="
          if ! command -v cloudflared &> /dev/null; then
            curl -L https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -o /usr/local/bin/cloudflared
            chmod +x /usr/local/bin/cloudflared
          fi

          echo "=== EC2: Setting up Cloudflare Tunnel ==="
          mkdir -p /etc/cloudflared /home/ec2-user/.cloudflared

          if [ -n "${TUNNEL_CREDS_B64}" ] && [ -n "${TUNNEL_ID}" ]; then
            echo "Using pre-created tunnel credentials"
            echo "${TUNNEL_CREDS_B64}" | base64 -d > /etc/cloudflared/${TUNNEL_ID}.json
            echo "${TUNNEL_CREDS_B64}" | base64 -d > /home/ec2-user/.cloudflared/${TUNNEL_ID}.json
            chown -R ec2-user:ec2-user /home/ec2-user/.cloudflared
            
            # Create tunnel config
            cat > /etc/cloudflared/config.yml <<CONFIG_EOF
tunnel: ${TUNNEL_ID}
credentials-file: /etc/cloudflared/${TUNNEL_ID}.json

ingress:
  - hostname: ${CUSTOM_HOSTNAME}
    service: http://localhost:8000
  - service: http_status:404
CONFIG_EOF
            
            echo "=== EC2: Creating systemd service for cloudflared ==="
            cat > /etc/systemd/system/cloudflared.service <<TUNNEL_SVC_EOF
[Unit]
Description=Cloudflare Tunnel for Shopping List API
After=network.target shopping-list-backend.service
Requires=shopping-list-backend.service

[Service]
Type=simple
User=ec2-user
ExecStart=/usr/local/bin/cloudflared tunnel run --config /etc/cloudflared/config.yml ${TUNNEL_ID}
Restart=always
RestartSec=5
StandardOutput=journal
StandardError=journal

[Install]
WantedBy=multi-user.target
TUNNEL_SVC_EOF

            systemctl daemon-reload
            systemctl enable cloudflared
            systemctl start cloudflared

            echo "=== EC2: Waiting for tunnel to be ready ==="
            for i in {1..20}; do
              if curl -s "https://${CUSTOM_HOSTNAME}/api/health" > /dev/null 2>&1; then
                echo "✅ Cloudflare Tunnel is active at https://${CUSTOM_HOSTNAME}"
                break
              fi
              echo "Waiting for tunnel... (attempt $i/20)"
              sleep 5
            done
          else
            echo "⚠️  No tunnel credentials provided — skipping Cloudflare Tunnel setup"
            echo "   To enable: create tunnel locally (cloudflared tunnel create shopping-list-api)"
            echo "   Then pass TunnelId and base64-encoded TunnelCredentials as stack parameters"
          fi

          echo "=== EC2 Deployment Complete ==="
          echo "Backend:  http://127.0.0.1:8000 (local, managed by systemd)"
          if [ -n "${TUNNEL_ID}" ]; then
            echo "Tunnel URL (stable):  https://${CUSTOM_HOSTNAME} (managed by systemd)"
          fi
          echo ""
          echo "Services:"
          echo "  systemctl status shopping-list-backend"
          echo "  systemctl status cloudflared"
          echo ""
          echo "Logs:"
          echo "  journalctl -u shopping-list-backend -f"
          echo "  journalctl -u cloudflared -f"

  # ====================
  # IAM Role for EC2
  # ====================
  EC2InstanceRole:
    Type: AWS::IAM::Role
    Properties:
      AssumeRolePolicyDocument:
        Version: '2012-10-17'
        Statement:
          - Effect: Allow
            Principal:
              Service: ec2.amazonaws.com
            Action: sts:AssumeRole
      ManagedPolicyArns:
        - arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore
        - arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess
      Policies:
        - PolicyName: EC2DescribeImages
          PolicyDocument:
            Version: '2012-10-17'
            Statement:
              - Effect: Allow
                Action:
                  - ec2:DescribeImages
                Resource: '*'

  EC2InstanceProfile:
    Type: AWS::IAM::InstanceProfile
    Properties:
      Roles:
        - !Ref EC2InstanceRole

Outputs:
  EC2PublicIP:
    Description: "Public IP of the backend EC2 instance"
    Value: !GetAtt BackendEC2.PublicIp

  TunnelURL:
    Description: "Cloudflare Tunnel default URL (trycloudflare.com)"
    Value: !Sub "https://shopping-list-api.trycloudflare.com"

  TunnelCustomURL:
    Description: "Stable custom URL (requires tunnel credentials + CustomHostname parameter)"
    Value: !Sub "https://${CustomHostname}"

  BackendServiceStatus:
    Description: "Command to check backend service status"
    Value: "systemctl status shopping-list-backend"

  TunnelServiceStatus:
    Description: "Command to check tunnel service status"
    Value: "systemctl status cloudflared"
'''

with open(r'C:\Users\jespe\hermesProjects\shopping-list-full-mvp\infrastructure\cloudformation_ec2_only.yaml', 'w', encoding='utf-8') as f:
    f.write(content)
print("File written successfully")