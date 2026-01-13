#!/bin/bash

# Simple Chatbot Setup Script
# This script helps set up the chatbot application on Linux/macOS

set -e

echo "========================================="
echo "Simple Chatbot Setup Script"
echo "========================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed."
    echo "Please install Node.js (version 14 or higher) from https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2)
NODE_MAJOR=$(echo $NODE_VERSION | cut -d'.' -f1)
if [ $NODE_MAJOR -lt 14 ]; then
    echo "WARNING: Node.js version $NODE_VERSION detected. Version 14 or higher is recommended."
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo "✓ Node.js $NODE_VERSION detected"

# Install dependencies
echo ""
echo "Installing dependencies..."
npm install
echo "✓ Dependencies installed"

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo ""
    echo "Creating .env file from .env.example..."
    cp .env.example .env
    echo "✓ Created .env file"
    echo ""
    echo "IMPORTANT: You need to add your OpenRouter API key to the .env file"
    echo "Get your API key from: https://openrouter.ai/keys"
    echo ""
    echo "Edit .env file and add your API key:"
    echo "  OPENROUTER_API_KEY=your_api_key_here"
    echo ""
else
    echo ""
    echo "✓ .env file already exists"
fi

# Make sure public directory exists
if [ ! -d "public" ]; then
    echo ""
    echo "Creating public directory..."
    mkdir -p public
    echo "✓ Created public directory"
fi

echo ""
echo "========================================="
echo "Setup completed successfully!"
echo "========================================="
echo ""
echo "Next steps:"
echo "1. Edit the .env file and add your OpenRouter API key"
echo "2. Start the server:"
echo "   npm start"
echo ""
echo "The application will be available at: http://localhost:3000"
echo ""
echo "For production deployment:"
echo "1. Set up a reverse proxy (nginx/apache)"
echo "2. Use process manager like pm2:"
echo "   npm install -g pm2"
echo "   pm2 start server.js --name chatbot"
echo "   pm2 save"
echo "   pm2 startup"
echo ""
echo "For systemd service setup, see: README.md"