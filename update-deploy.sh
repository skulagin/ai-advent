#!/bin/bash

# Update deployment script for Simple Chatbot Application
# Supports both Docker and systemd deployment methods

set -e

SERVER="root@159.223.9.117"
APP_DIR="/opt/simple-chatbot"

echo "========================================="
echo "Updating Simple Chatbot on $SERVER"
echo "========================================="

# Detect deployment method on server
DEPLOYMENT_METHOD=$(ssh $SERVER "if [ -f $APP_DIR/docker-compose.yml ] && command -v docker &>/dev/null; then echo 'docker'; else echo 'systemd'; fi")

echo "Detected deployment method: $DEPLOYMENT_METHOD"

echo ""
echo "Step 1: Transferring updated files..."

# Transfer all application files
rsync -avz --exclude='.git' --exclude='node_modules' --exclude='.env' \
    ./ \
    $SERVER:$APP_DIR/

echo ""
echo "Step 2: Restarting application..."

if [ "$DEPLOYMENT_METHOD" = "docker" ]; then
    echo "Using Docker deployment..."
    ssh $SERVER "cd $APP_DIR && docker compose build --no-cache && docker compose up -d"

    echo ""
    echo "Step 3: Checking container status..."
    ssh $SERVER "cd $APP_DIR && docker compose ps"

    echo ""
    echo "Step 4: Checking health..."
    sleep 3
    ssh $SERVER "curl -s http://localhost:3000/health | jq . 2>/dev/null || curl -s http://localhost:3000/health"
else
    echo "Using systemd deployment..."
    ssh $SERVER "cd $APP_DIR && npm install --production"
    ssh $SERVER "systemctl restart chatbot.service"

    echo ""
    echo "Step 3: Checking service status..."
    ssh $SERVER "sleep 2 && systemctl status chatbot.service --no-pager | head -15"
fi

echo ""
echo "========================================="
echo "Update completed successfully!"
echo "========================================="
echo ""
echo "Features deployed:"
echo "- DeepSeek models + Free models focus"
echo "- Collapsible settings sidebar"
echo "- Advanced model parameters (Temperature, Top-P, Top-K, Max Tokens)"
echo "- Token usage & cost tracking with display toggle"
echo "- Model tier diversity (Top-Tier, Mid-Tier, Lightweight)"
echo "- Docker deployment support"
echo ""
echo "Application is running at: http://159.223.9.117:3000"
echo ""

if [ "$DEPLOYMENT_METHOD" = "docker" ]; then
    echo "Useful commands:"
    echo "  View logs:      ssh $SERVER 'cd $APP_DIR && docker compose logs -f'"
    echo "  Restart:        ssh $SERVER 'cd $APP_DIR && docker compose restart'"
    echo "  Stop:           ssh $SERVER 'cd $APP_DIR && docker compose down'"
    echo "  Check health:   curl http://159.223.9.117:3000/health"
else
    echo "Useful commands:"
    echo "  View logs:      ssh $SERVER 'journalctl -u chatbot.service -f'"
    echo "  Restart:        ssh $SERVER 'systemctl restart chatbot.service'"
    echo "  Check status:   ssh $SERVER 'systemctl status chatbot.service'"
fi
echo ""
