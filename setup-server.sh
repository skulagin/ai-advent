#!/bin/bash

# Initial Server Setup Script for Simple Chatbot
# Run this once to set up a fresh server with Docker deployment

set -e

SERVER="root@159.223.9.117"
APP_DIR="/opt/simple-chatbot"

echo "========================================="
echo "Simple Chatbot - Initial Server Setup"
echo "========================================="
echo ""
echo "Target: $SERVER:$APP_DIR"
echo ""

# Check if we can connect to the server
echo "Step 1: Testing SSH connection..."
if ! ssh -o ConnectTimeout=10 $SERVER "echo 'Connection successful'" 2>/dev/null; then
    echo "ERROR: Cannot connect to $SERVER"
    echo "Please ensure:"
    echo "  - SSH key is set up for $SERVER"
    echo "  - Server is accessible"
    exit 1
fi

echo ""
echo "Step 2: Installing Docker on server (if not present)..."
ssh $SERVER 'if ! command -v docker &>/dev/null; then
    echo "Installing Docker..."
    apt-get update
    apt-get install -y apt-transport-https ca-certificates curl gnupg lsb-release
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    systemctl enable docker
    systemctl start docker
    rm get-docker.sh
    echo "Docker installed successfully"
else
    echo "Docker is already installed"
fi'

echo ""
echo "Step 3: Installing Docker Compose (if not present)..."
ssh $SERVER 'if ! docker compose version &>/dev/null; then
    echo "Installing Docker Compose plugin..."
    apt-get update
    apt-get install -y docker-compose-plugin
    echo "Docker Compose installed successfully"
else
    echo "Docker Compose is already installed"
fi'

echo ""
echo "Step 4: Creating application directory..."
ssh $SERVER "mkdir -p $APP_DIR"

echo ""
echo "Step 5: Transferring application files..."
rsync -avz --exclude='.git' --exclude='node_modules' --exclude='.env' \
    ./ \
    $SERVER:$APP_DIR/

echo ""
echo "Step 6: Setting up environment file..."
ssh $SERVER "if [ ! -f $APP_DIR/.env ]; then
    cp $APP_DIR/.env.example $APP_DIR/.env
    echo 'Created .env from .env.example'
    echo ''
    echo '========================================='
    echo 'IMPORTANT: Configure your API key!'
    echo '========================================='
    echo 'Run the following command to edit .env:'
    echo \"ssh $SERVER 'nano $APP_DIR/.env'\"
    echo ''
    echo 'Set OPENROUTER_API_KEY to your key from:'
    echo 'https://openrouter.ai/keys'
    echo ''
else
    echo '.env file already exists'
fi"

echo ""
echo "Step 7: Building and starting Docker containers..."
ssh $SERVER "cd $APP_DIR && docker compose build && docker compose up -d"

echo ""
echo "Step 8: Verifying deployment..."
sleep 5
ssh $SERVER "cd $APP_DIR && docker compose ps"

echo ""
echo "Checking application health..."
HEALTH_STATUS=$(ssh $SERVER "curl -s http://localhost:3000/health 2>/dev/null || echo 'Health check failed'")
echo "Health: $HEALTH_STATUS"

echo ""
echo "========================================="
echo "Initial Setup Complete!"
echo "========================================="
echo ""
echo "Application URL: http://159.223.9.117:3000"
echo ""
echo "If health check failed, check:"
echo "  1. API key is configured in .env"
echo "  2. Logs: ssh $SERVER 'cd $APP_DIR && docker compose logs'"
echo ""
echo "For updates, use: ./update-deploy.sh"
echo ""
