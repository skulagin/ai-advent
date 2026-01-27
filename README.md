# Simple Chatbot Web Application

A modern chatbot web application powered by OpenRouter API, featuring token/cost tracking, advanced model controls, and a curated selection of elite 2026 AI models.

## Features

### Token & Cost Tracking
Real-time display of tokens used and estimated USD cost for each AI response. Toggle visibility in the Settings sidebar. Supports both API-reported usage and intelligent estimation fallback.

### Long-term Memory
Persistent conversation history using SQLite with cookie-based user identification:
- **Cross-session persistence**: Conversations survive browser restarts and device changes
- **Automatic compression**: Older messages are summarized to save tokens while preserving context
- **Configurable threshold**: Set when compression kicks in (default: 10 messages)
- **User controls**: Toggle memory on/off, clear persistent history
- **Privacy**: Each user gets a unique UUID stored in an httpOnly cookie

### Advanced Model Control
Collapsible settings sidebar with full control over:
- **System Prompt** - Customize AI behavior and personality
- **Temperature** (0-2) - Control randomness/creativity
- **Top-P** (0-1) - Nucleus sampling threshold
- **Top-K** (0-100) - Limit token vocabulary
- **Max Tokens** - Response length control

All settings persist across sessions via localStorage.

### Optimized Model Selection
Curated list of 10 elite models sorted by intelligence/efficiency:

| Rank | Model | Provider | Cost | Context |
|------|-------|----------|------|---------|
| 1 | Claude Opus 4 | Anthropic | $15.00/1M | 200K |
| 2 | GPT-4o | OpenAI | $2.50/1M | 128K |
| 3 | Gemini 2.5 Pro | Google | $1.25/1M | 1M |
| 4 | Claude Sonnet 4 | Anthropic | $3.00/1M | 200K |
| 5 | DeepSeek R1 | DeepSeek | $0.55/1M | 64K |
| 6 | DeepSeek Chat | DeepSeek | $0.14/1M | 64K |
| 7 | Llama 3.3 70B | Meta | **Free** | 128K |
| 8 | DeepSeek R1 (Free) | DeepSeek | **Free** | 64K |
| 9 | Mistral 7B Instruct | Mistral | **Free** | 32K |
| 10 | Gemini 2.0 Flash | Google | **Free** | 1M |

### Docker Support
Containerized deployment with:
- Health checks and auto-restart
- Non-root security user
- Volume-mounted logs and SQLite database
- Persistent data across container restarts
- Easy VPS hosting

### MCP Integrations (Model Context Protocol)
Connect external tool servers to give the AI real-world capabilities:
- **Tool discovery**: Automatically detects available tools from any MCP-compatible server
- **Tool execution**: The AI can call tools (file operations, time queries, etc.) during conversations
- **UI integration**: Settings sidebar shows connection status, tool list, and a refresh button
- **Flexible transport**: Configurable StdioClientTransport for local MCP servers
- **Toggle control**: Enable/disable MCP tools per session from the sidebar

Supports any MCP server — filesystem, time, database, web search, and more.

### Additional Features
- Light/Dark theme toggle
- Markdown rendering with syntax highlighting
- Code block copy buttons
- Mobile-responsive design
- Chat export (JSON, MD, TXT)
- Persistent settings via localStorage

## Installation

### Prerequisites
- Docker & Docker Compose
- OpenRouter API key ([get one here](https://openrouter.ai/keys))

### Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd code-agent-app
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   nano .env
   ```

   Add your OpenRouter API key:
   ```env
   OPENROUTER_API_KEY=sk-or-v1-your-key-here
   ```

3. **Start the application**
   ```bash
   docker compose up -d
   ```

4. **Access the app**
   ```
   http://localhost:3000
   ```

### Docker Commands

```bash
# View logs
docker compose logs -f

# Restart
docker compose restart

# Stop
docker compose down

# Rebuild after code changes
docker compose build --no-cache && docker compose up -d
```

## Deployment

### VPS Deployment

Configure your server IP in the deployment scripts (`setup-server.sh`, `update-deploy.sh`).

**Initial Setup:**
```bash
./setup-server.sh
```

This script will:
- Install Docker on the VPS (if needed)
- Create `/opt/simple-chatbot` directory
- Transfer application files
- Build and start Docker containers

**Push Updates:**
```bash
./update-deploy.sh
```

This script will:
- Sync local files to the VPS
- Rebuild the Docker image
- Restart the container
- Verify health status

**Manual Deployment:**
```bash
# Transfer files
rsync -avz --exclude='.git' --exclude='node_modules' --exclude='.env' \
  ./ root@YOUR_VPS_IP:/opt/simple-chatbot/

# SSH and rebuild
ssh root@YOUR_VPS_IP "cd /opt/simple-chatbot && docker compose build --no-cache && docker compose up -d"
```

### Local Docker Deployment

```bash
./deploy.sh
```

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENROUTER_API_KEY` | Your OpenRouter API key (required) | - |
| `PORT` | Server port | `3000` |
| `DEFAULT_MODEL` | Default AI model | `google/gemini-2.0-flash-001` |
| `MCP_SERVER_COMMAND` | MCP server executable (e.g. `npx`, `uvx`) | `mcp-server` |
| `MCP_SERVER_ARGS` | Comma-separated args for the MCP server | - |
| `NODE_ENV` | Environment | `production` |

## Project Structure

```
code-agent-app/
├── server.js                 # Express server entry point
├── Dockerfile                # Docker image definition
├── docker-compose.yml        # Docker Compose config
├── deploy.sh                 # Local deployment script
├── setup-server.sh           # Initial VPS setup
├── update-deploy.sh          # VPS update script
│
├── config/
│   └── models.js             # 10 curated model definitions
│
├── data/
│   └── chatbot.db            # SQLite database (auto-created)
│
├── src/
│   ├── routes/
│   │   ├── chat.js           # POST /api/chat (streaming + memory + MCP tools)
│   │   ├── models.js         # GET /api/models
│   │   ├── mcp.js            # GET /api/mcp/tools
│   │   ├── memory.js         # Memory settings & history endpoints
│   │   └── health.js         # GET /health
│   ├── middleware/
│   │   ├── logger.js         # Request logging
│   │   └── errorHandler.js   # Error handling
│   └── utils/
│       ├── db.js             # SQLite database operations
│       ├── mcpClient.js      # MCP client & tool execution
│       ├── tokenEstimator.js # Token counting & cost calculation
│       └── systemPromptFormatter.js
│
└── public/
    ├── index.html            # Main HTML with settings sidebar
    ├── css/
    │   ├── themes.css        # Light/dark themes
    │   ├── main.css          # Base styles
    │   ├── components.css    # Sidebar, toggles, token display
    │   └── responsive.css    # Mobile styles
    └── js/
        ├── app.js            # Main controller + context compression
        ├── api.js            # Backend communication + usage callback
        ├── ui.js             # DOM manipulation + token display
        ├── markdown.js       # Markdown rendering
        ├── storage.js        # localStorage (theme, params, compression settings)
        └── utils.js          # Helper functions
```

## API Documentation

### POST `/api/chat`

Send a message with streaming response and token tracking.

**Request:**
```json
{
  "messages": [{ "role": "user", "content": "Hello!" }],
  "model": "meta-llama/llama-3.3-70b-instruct:free",
  "systemPrompt": "You are a helpful assistant",
  "temperature": 0.7,
  "top_p": 1.0,
  "top_k": 0,
  "max_tokens": 4096,
  "useMcpTools": true
}
```

**Response (SSE):**
```
data: {"content": "Hello! "}
data: {"content": "How can I help?"}
data: {"usage": {"promptTokens": 15, "completionTokens": 8, "totalTokens": 23, "totalCost": 0}}
data: [DONE]
```

### GET `/api/models/popular`

Returns the 10 curated models sorted by intelligence/efficiency.

### GET `/api/memory/settings`

Returns memory settings for the current user (identified by cookie).

**Response:**
```json
{
  "success": true,
  "data": {
    "userId": "uuid",
    "isMemoryEnabled": true,
    "compressionThreshold": 10,
    "contextSummary": "Previous conversation summary..."
  }
}
```

### PATCH `/api/memory/settings`

Update memory settings.

**Request:**
```json
{
  "isMemoryEnabled": true,
  "compressionThreshold": 15
}
```

### GET `/api/memory/history`

Returns conversation history (context summary + recent messages).

### DELETE `/api/memory/history`

Clears all messages and summaries for the current user.

### GET `/api/mcp/tools`

Returns the list of available tools from the connected MCP server.

**Response:**
```json
{
  "data": [
    { "name": "read_file", "description": "Read a file's contents", "inputSchema": { ... } }
  ],
  "total": 14
}
```

### GET `/health`

Health check endpoint for Docker/monitoring.

## Security

- XSS protection via DOMPurify
- Input validation on all endpoints
- API key stored server-side only
- Non-root Docker user
- No hardcoded secrets in codebase

## Credits

- [OpenRouter API](https://openrouter.ai) - Multi-model AI gateway
- [Model Context Protocol](https://modelcontextprotocol.io) - Tool integration standard
- [Express.js](https://expressjs.com) - Backend framework
- [marked.js](https://marked.js.org) - Markdown parser
- [DOMPurify](https://github.com/cure53/DOMPurify) - XSS sanitizer
- [highlight.js](https://highlightjs.org) - Syntax highlighting

## License

MIT License
