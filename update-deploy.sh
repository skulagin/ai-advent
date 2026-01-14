#!/bin/bash

# Update deployment script for Simple Chatbot Application
# Deploys system prompt feature updates

set -e

SERVER="root@159.223.9.117"
APP_DIR="/opt/simple-chatbot"

echo "========================================="
echo "Updating Simple Chatbot on $SERVER"
echo "========================================="

echo "Step 1: Transferring updated frontend files..."
rsync -avz \
    public/ \
    $SERVER:$APP_DIR/public/

echo "Step 2: Transferring updated backend files..."
rsync -avz \
    server.js \
    $SERVER:$APP_DIR/

echo "Step 3: Transferring updated README..."
rsync -avz \
    README.md \
    $SERVER:$APP_DIR/

echo "Step 4: Restarting service..."
ssh $SERVER "cd $APP_DIR && systemctl restart chatbot.service"

echo "Step 5: Checking service status..."
ssh $SERVER "sleep 2 && systemctl status chatbot.service --no-pager | head -15"

echo ""
echo "========================================="
echo "Update completed successfully!"
echo "========================================="
echo ""
echo "New features deployed:"
echo "- System prompt settings panel (click 'Settings' button)"
echo "- Custom AI behavior/personality configuration"
echo "- Session-persistent system prompts"
echo "- Character count and validation"
echo ""
echo "Application is running at: http://159.223.9.117:3000"
echo ""
echo "To check logs: ssh $SERVER 'journalctl -u chatbot.service -f'"
echo ""