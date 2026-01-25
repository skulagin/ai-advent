# Simple Chatbot - Dockerfile
# Node.js Express application with OpenRouter API

# Use official Node.js LTS image
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Install build dependencies for better-sqlite3
RUN apk add --no-cache python3 make g++

# Create non-root user for security
RUN addgroup -g 1001 -S chatbot && \
    adduser -S -D -H -u 1001 -h /app -s /sbin/nologin -G chatbot chatbot

# Copy package files for dependency installation
COPY package*.json ./

# Install dependencies
# Using fresh npm install to avoid npm ci bugs
RUN rm -f package-lock.json && \
    npm install express cors dotenv morgan better-sqlite3 cookie-parser uuid --save && \
    npm cache clean --force

# Create data directory for SQLite database
RUN mkdir -p /app/data

# Copy application source
COPY . .

# Remove development files
RUN rm -rf .git .env .env.* *.md

# Set ownership to non-root user (including data directory)
RUN chown -R chatbot:chatbot /app /app/data

# Switch to non-root user
USER chatbot

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000

# Start application
CMD ["node", "server.js"]
