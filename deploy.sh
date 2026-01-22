#!/bin/bash

# Simple Chatbot - Docker Deployment Script
# Pulls latest code, rebuilds, and restarts containers

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Print colored message
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if docker and docker-compose are installed
check_requirements() {
    print_status "Checking requirements..."

    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi

    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi

    print_success "Requirements check passed"
}

# Check if .env file exists
check_env() {
    if [ ! -f .env ]; then
        if [ -f .env.example ]; then
            print_warning ".env file not found. Creating from .env.example..."
            cp .env.example .env
            print_warning "Please edit .env and add your OPENROUTER_API_KEY"
            exit 1
        else
            print_error "Neither .env nor .env.example found!"
            exit 1
        fi
    fi

    # Check if API key is set
    if grep -q "your_api_key_here" .env; then
        print_error "OPENROUTER_API_KEY is not configured in .env file"
        print_status "Please edit .env and add your API key from https://openrouter.ai/keys"
        exit 1
    fi

    print_success "Environment configuration found"
}

# Pull latest code (if git repo)
pull_code() {
    if [ -d .git ]; then
        print_status "Pulling latest code from git..."
        git fetch origin
        git pull origin $(git branch --show-current) || {
            print_warning "Could not pull latest code. Continuing with current version..."
        }
        print_success "Code updated"
    else
        print_status "Not a git repository. Skipping code pull."
    fi
}

# Build and restart containers
deploy() {
    print_status "Stopping existing containers..."
    docker compose down --remove-orphans 2>/dev/null || docker-compose down --remove-orphans 2>/dev/null || true

    print_status "Building Docker image..."
    docker compose build --no-cache 2>/dev/null || docker-compose build --no-cache

    print_status "Starting containers in detached mode..."
    docker compose up -d 2>/dev/null || docker-compose up -d

    print_success "Deployment completed!"
}

# Show container status
show_status() {
    print_status "Container status:"
    docker compose ps 2>/dev/null || docker-compose ps

    echo ""
    print_status "Checking application health..."
    sleep 3

    # Try to check health endpoint
    if command -v curl &> /dev/null; then
        HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${PORT:-3000}/health 2>/dev/null || echo "000")
        if [ "$HTTP_CODE" = "200" ]; then
            print_success "Application is healthy and running!"
            print_status "Access the application at: http://localhost:${PORT:-3000}"
        else
            print_warning "Health check returned HTTP $HTTP_CODE. Application may still be starting..."
        fi
    else
        print_status "curl not found. Skipping health check."
    fi
}

# Show logs
show_logs() {
    print_status "Recent logs (last 20 lines):"
    docker compose logs --tail=20 2>/dev/null || docker-compose logs --tail=20
}

# Main script
main() {
    echo ""
    echo "========================================"
    echo "  Simple Chatbot - Docker Deployment"
    echo "  DeepSeek + Free Models"
    echo "========================================"
    echo ""

    # Change to script directory
    cd "$(dirname "$0")"

    check_requirements
    check_env
    pull_code
    deploy
    show_status

    echo ""
    print_success "Deployment complete!"
    echo ""
    print_status "Useful commands:"
    echo "  View logs:     docker compose logs -f"
    echo "  Restart:       docker compose restart"
    echo "  Stop:          docker compose down"
    echo "  Shell access:  docker compose exec chatbot sh"
    echo ""
}

# Run main function
main "$@"
