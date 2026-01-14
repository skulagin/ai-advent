# Simple Chatbot Web Application

A modern, feature-rich chatbot web application powered by OpenRouter API. Built with a modular Node.js/Express backend and vanilla JavaScript ES6 modules frontend, featuring multi-model support, markdown rendering, and light/dark themes.

## ✨ Features

### 🤖 **Multi-Model AI Support**
- **28 AI Models** from 8 providers (Anthropic, OpenAI, Google, Meta, Mistral, Cohere, Microsoft, HuggingFace)
- Model metadata with pricing, context windows, and capabilities
- Easy model switching via dropdown
- Provider-specific system prompt formatting

### 🎨 **Modern UI/UX**
- **Light/Dark Theme Toggle** with localStorage persistence
- Smooth animations and transitions
- ChatGPT-like interface with message bubbles
- Responsive design (mobile-first approach)
- Touch-friendly (44x44px minimum tap targets)

### 📝 **Markdown & Code**
- **Full Markdown Support** (GFM - GitHub Flavored Markdown)
- **Syntax Highlighting** for 180+ programming languages
- Copy buttons for code blocks and messages
- Language badges on code blocks
- XSS protection with DOMPurify sanitization

### 📱 **Mobile Optimized**
- Responsive design (320px - 1920px+)
- Touch device optimizations
- Fixed input with keyboard handling
- Portrait and landscape support
- Progressive Web App ready

### 🔧 **Developer Features**
- Modular ES6 architecture
- Streaming responses (Server-Sent Events)
- Request logging with morgan
- Global error handling
- Export chat history (JSON, Markdown, TXT)
- Custom system prompts
- Session-based history

## 🏗️ Architecture Overview

### Project Structure

```
code-agent-app/
├── server.js                     # Main entry point (109 lines)
├── package.json                  # Dependencies and scripts
├── .env.example                  # Environment variables template
├── .env                          # Your environment variables (gitignored)
├── setup.sh                      # Setup script
├── chatbot.service               # Systemd service file
├── update-deploy.sh              # VPS deployment script
│
├── config/                       # Configuration modules
│   └── models.js                 # 28 AI models with metadata
│
├── src/                          # Backend source
│   ├── routes/                   # API route handlers
│   │   ├── chat.js              # POST /api/chat - streaming chat
│   │   ├── models.js            # GET /api/models - model discovery
│   │   └── health.js            # GET /health - health check
│   │
│   ├── middleware/               # Express middleware
│   │   ├── logger.js            # Morgan request logging
│   │   └── errorHandler.js     # Global error handling
│   │
│   └── utils/                    # Utility modules
│       └── systemPromptFormatter.js  # System prompt formatting
│
└── public/                       # Frontend static files
    ├── index.html               # Main HTML (updated with modules)
    │
    ├── css/                     # Modular stylesheets
    │   ├── themes.css          # Light/dark theme variables
    │   ├── main.css            # Base styles & layout
    │   ├── components.css      # Component styles
    │   └── responsive.css      # Mobile optimizations
    │
    └── js/                      # ES6 modules
        ├── app.js              # Main controller & initialization
        ├── api.js              # Backend communication
        ├── ui.js               # DOM manipulation & rendering
        ├── markdown.js         # Markdown rendering & security
        ├── storage.js          # localStorage/sessionStorage
        └── utils.js            # 30+ utility functions
```

### Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Browser)                    │
├─────────────────────────────────────────────────────────────┤
│  app.js (controller) ──┬─→ ui.js (DOM)                      │
│                        ├─→ api.js (fetch)                    │
│                        ├─→ markdown.js (rendering)           │
│                        ├─→ storage.js (persistence)          │
│                        └─→ utils.js (helpers)                │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTP/SSE
┌────────────────────┴────────────────────────────────────────┐
│                    Backend (Express.js)                      │
├─────────────────────────────────────────────────────────────┤
│  server.js ──┬─→ middleware/ (logging, errors)              │
│              └─→ routes/ (chat, models, health)             │
│                     └─→ utils/ (formatters)                  │
│                     └─→ config/ (models)                     │
└────────────────────┬────────────────────────────────────────┘
                     │ HTTPS
┌────────────────────┴────────────────────────────────────────┐
│                     OpenRouter API                           │
│  (Anthropic, OpenAI, Google, Meta, Mistral, etc.)          │
└─────────────────────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 14 or higher
- npm (comes with Node.js)
- OpenRouter API key ([Get one free](https://openrouter.ai/keys))

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd code-agent-app
   ```

2. **Run setup script**
   ```bash
   ./setup.sh
   ```
   The script will install dependencies and create `.env` from template.

3. **Configure API Key**
   ```bash
   nano .env
   ```
   Add your OpenRouter API key:
   ```env
   OPENROUTER_API_KEY=sk-or-v1-...
   PORT=3000
   DEFAULT_MODEL=google/gemini-2.0-flash-001
   ```

4. **Start the server**
   ```bash
   npm start        # Production mode
   npm run dev      # Development mode (auto-reload)
   ```

5. **Open in browser**
   ```
   http://localhost:3000
   ```

## 🎯 Key Features in Detail

### Multi-Model Support

The application includes 28 pre-configured AI models across 8 providers:

**Anthropic Models:**
- Claude Opus 4.5 (flagship, 200K context)
- Claude 3.5 Sonnet (premium, vision)
- Claude 3 Opus (premium)
- Claude 3 Haiku (budget, fast)

**OpenAI Models:**
- GPT-4 Turbo (premium, 128K context)
- GPT-4 (premium)
- GPT-3.5 Turbo (budget)
- OpenAI o1 (reasoning)

**Google Models:**
- Gemini 2.5 Pro (premium, 1M context)
- Gemini 2.0 Flash (free, fast)
- Gemini 2.0 Flash Lite (free)
- Gemini Pro (standard)

**Meta Llama Models:**
- Llama 3.3 70B Instruct
- Llama 3.2 90B Vision
- Llama 3.2 11B Vision (free)
- Llama 3.2 3B/1B Instruct (free)

**And more from Mistral, Cohere, Microsoft, HuggingFace...**

Each model includes:
- Display name and pricing
- Context window size
- Capabilities (streaming, vision, function-calling)
- Provider information

### Theme System

**Light Mode (Default):**
- Clean white backgrounds
- Purple gradient accents (#667eea → #764ba2)
- High contrast for readability

**Dark Mode:**
- Dark blue backgrounds (#0f172a, #1e293b)
- Adjusted colors for low-light environments
- Reduced eye strain

**Features:**
- Toggle with moon/sun icon
- localStorage persistence
- System preference detection
- FOUC prevention (no flash)
- Smooth transitions

### Markdown Rendering

**Supported Elements:**
- Headers (H1-H6)
- Bold, italic, strikethrough
- Inline code and code blocks
- Lists (ordered and unordered)
- Links (external open in new tab)
- Blockquotes
- Tables
- Horizontal rules

**Code Features:**
- Syntax highlighting via highlight.js
- Language badges (e.g., "JAVASCRIPT", "PYTHON")
- One-click copy buttons
- 180+ languages supported

**Security:**
- XSS protection via DOMPurify
- Strict HTML tag allowlist
- Safe handling of external links
- No inline scripts allowed

### System Prompts

Customize AI behavior with system prompts:

1. Click **Settings** button in header
2. Enter custom system prompt (max 1000 chars)
3. Click **Save & Close**

**Examples:**
```
Creative Writer:
"You are a creative writing assistant. Help brainstorm stories,
develop characters, and improve writing skills."

Technical Expert:
"You are a senior software engineer. Provide detailed technical
answers with code examples and best practices."

Language Tutor:
"You are a language tutor. Help learn new languages, correct
grammar, and practice conversation."
```

System prompts are:
- Saved in sessionStorage (persists during session)
- Sent to API before each message
- Formatted correctly per provider

## 🔌 API Documentation

### POST `/api/chat`

Send a message and receive streaming response.

**Request:**
```json
{
  "message": "Explain quantum computing",
  "model": "anthropic/claude-3.5-sonnet",  // optional
  "systemPrompt": "You are a physics teacher"  // optional
}
```

**Response:** Server-Sent Events (text/event-stream)
```
data: {"content": "Quantum "}
data: {"content": "computing "}
data: {"content": "uses..."}
data: [DONE]
```

**Status Codes:**
- `200` - Success (streaming)
- `400` - Bad request (invalid input)
- `500` - Server error
- `502` - OpenRouter API error

### GET `/api/models`

Get all available models with metadata.

**Response:**
```json
{
  "data": [
    {
      "id": "anthropic/claude-3.5-sonnet",
      "name": "Claude 3.5 Sonnet",
      "provider": "anthropic",
      "category": "premium",
      "pricing": {
        "prompt": "$3.00",
        "completion": "$15.00"
      },
      "contextWindow": 200000,
      "capabilities": ["streaming", "vision", "function-calling"]
    }
  ],
  "source": "openrouter",
  "total": 28
}
```

### GET `/api/models/popular`

Get curated list of popular models (faster).

### GET `/api/models/free`

Get only free models.

### GET `/health`

Health check with server status.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2026-01-14T16:47:10.052Z",
  "uptime": 22.116,
  "environment": "development",
  "memory": {
    "used": 8,
    "total": 17,
    "unit": "MB"
  },
  "apiKey": "configured",
  "defaultModel": "google/gemini-2.0-flash-001"
}
```

## 🛠️ Development

### Running Locally

```bash
# Install dependencies
npm install

# Development mode (auto-reload with nodemon)
npm run dev

# Production mode
npm start
```

### Project Scripts

```json
{
  "start": "node server.js",
  "dev": "nodemon server.js"
}
```

### Environment Variables

```env
# Required
OPENROUTER_API_KEY=sk-or-v1-...

# Optional
PORT=3000
DEFAULT_MODEL=google/gemini-2.0-flash-001
NODE_ENV=development  # or 'production'
```

### Code Style

- **Backend:** CommonJS modules (Node.js)
- **Frontend:** ES6 modules (native browser)
- **Indentation:** 2 spaces
- **Comments:** JSDoc for all functions
- **Naming:** camelCase for functions, PascalCase for constants

### Adding New Models

Edit `/config/models.js`:

```javascript
{
  id: 'provider/model-name',
  name: 'Display Name',
  provider: PROVIDERS.PROVIDER_NAME,
  category: CATEGORIES.FREE,  // or BUDGET, STANDARD, PREMIUM, FLAGSHIP
  pricing: { prompt: 'Free', completion: 'Free' },
  contextWindow: 32768,
  capabilities: ['streaming', 'vision']
}
```

## 🚀 Production Deployment

### Option 1: PM2 (Recommended)

```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start server.js --name chatbot

# Save PM2 process list
pm2 save

# Configure auto-start on boot
pm2 startup

# Monitor
pm2 status
pm2 logs chatbot
pm2 monit
```

### Option 2: Systemd Service

```bash
# Copy service file
sudo cp chatbot.service /etc/systemd/system/

# Edit and add your API key
sudo nano /etc/systemd/system/chatbot.service

# Enable and start
sudo systemctl daemon-reload
sudo systemctl enable chatbot
sudo systemctl start chatbot

# Check status
sudo systemctl status chatbot
sudo journalctl -u chatbot -f
```

### Option 3: Docker (Coming Soon)

### Nginx Reverse Proxy

Example configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        # For SSE streaming
        proxy_buffering off;
        proxy_read_timeout 600s;
    }
}
```

**SSL with Let's Encrypt:**
```bash
sudo certbot --nginx -d your-domain.com
```

### VPS Deployment Script

Use the included deployment script:

```bash
./update-deploy.sh
```

This will:
- Sync files to VPS via rsync
- Install/update dependencies
- Restart systemd service
- Show deployment status

## 🧪 Testing

### Manual Testing Checklist

**Functionality:**
- [ ] Send message and receive streaming response
- [ ] Change AI model (select from dropdown)
- [ ] Set custom system prompt
- [ ] Clear chat history
- [ ] Toggle settings panel
- [ ] Copy code blocks
- [ ] Copy entire messages

**Theme System:**
- [ ] Toggle light/dark theme
- [ ] Verify theme persists on reload
- [ ] Check all components in both themes

**Markdown:**
- [ ] Test inline code: `code`
- [ ] Test code blocks with syntax highlighting
- [ ] Test bold, italic, links
- [ ] Test lists, tables, blockquotes
- [ ] Verify external links open in new tab
- [ ] Test XSS protection

**Mobile:**
- [ ] Test on iOS Safari
- [ ] Test on Android Chrome
- [ ] Verify tap targets are 44x44px+
- [ ] Test keyboard behavior
- [ ] Test portrait and landscape

**Performance:**
- [ ] Run Lighthouse audit (target: 90+)
- [ ] Test with slow 3G network
- [ ] Test with 50+ message conversation

## 🔒 Security

### Implemented Security Measures

1. **XSS Protection**
   - DOMPurify sanitization for all user/AI content
   - Strict HTML tag allowlist
   - Safe external link handling

2. **API Security**
   - Environment variable for API key (never exposed to frontend)
   - Input validation on all endpoints
   - Error handling without stack trace exposure

3. **CORS Configuration**
   - CORS enabled for frontend access
   - Configurable origins

4. **System Hardening**
   - Systemd service runs as non-root user
   - Security directives (NoNewPrivileges, ProtectSystem)
   - Minimal file permissions

### Security Best Practices

1. Never commit `.env` files
2. Use HTTPS in production (Let's Encrypt)
3. Keep dependencies updated (`npm audit`)
4. Use firewall (ufw) to restrict ports
5. Monitor logs for suspicious activity
6. Rate limiting (consider adding)

## 📊 Performance

### Optimizations

- **Frontend:**
  - ES6 modules (tree-shakeable)
  - Debouncing for inputs
  - Lazy markdown rendering
  - Efficient DOM updates

- **Backend:**
  - Streaming responses (no buffering)
  - Modular architecture
  - Request logging (conditional)
  - Graceful shutdown handling

- **Assets:**
  - CDN for external libraries
  - Minimal CSS (1082 lines total)
  - No frontend frameworks (smaller bundle)

### Benchmarks

- Initial page load: ~7.5 KB HTML
- JavaScript modules: ~15 KB total
- CSS stylesheets: ~20 KB total
- Memory usage: 8-17 MB
- Health endpoint: ~3ms response time

## 🐛 Troubleshooting

### Common Issues

**"API Key not configured"**
- Check `.env` file exists and has `OPENROUTER_API_KEY`
- Restart server after changing `.env`

**"Port already in use"**
- Change `PORT` in `.env` to different port
- Or kill process: `lsof -ti:3000 | xargs kill`

**"Module not found" errors**
- Run `npm install` to install dependencies
- Check Node.js version: `node --version` (need 14+)

**Theme not persisting**
- Check browser allows localStorage
- Check browser console for errors

**Markdown not rendering**
- Check browser console for CDN loading errors
- Ensure internet connection for CDN libraries

**Streaming not working**
- Check browser supports Server-Sent Events
- Check network tab for connection errors
- Verify CORS headers

### Debug Mode

Enable verbose logging:

```bash
NODE_ENV=development npm run dev
```

Check logs:
```bash
# PM2
pm2 logs chatbot --lines 100

# Systemd
sudo journalctl -u chatbot -n 100 -f

# Local
# Output is in terminal
```

## 📝 Changelog

### Version 2.0.0 (Current)

**Major Upgrade - Multi-Model Support & Modern UI**

**Backend:**
- Modular architecture (routes, middleware, utils)
- 28 AI models from 8 providers
- Provider detection and metadata
- Morgan request logging
- Global error handler
- System prompt formatter

**Frontend:**
- ES6 module architecture (6 modules)
- Light/dark theme system
- Markdown rendering with syntax highlighting
- Copy buttons for code and messages
- Export chat history
- Mobile optimizations

**UI/UX:**
- Modern responsive design
- Touch-friendly (44x44px tap targets)
- Smooth animations
- Better visual hierarchy

**Security:**
- XSS protection with DOMPurify
- Input validation
- Secure external links

**Stats:**
- 4,782 lines added/refactored
- 15 new files created
- 23 files modified

### Version 1.0.0

- Initial release
- Basic chat interface
- OpenRouter API integration
- System prompt support

## 🤝 Contributing

Contributions are welcome! Here are some areas for improvement:

### Ideas for Enhancement

- [ ] Conversation history with database
- [ ] User authentication (JWT)
- [ ] Image upload for vision models
- [ ] Voice input/output
- [ ] Multiple chat sessions
- [ ] Message editing
- [ ] Regenerate responses
- [ ] Token usage tracking
- [ ] Cost estimation
- [ ] Model comparison mode
- [ ] RAG (Retrieval Augmented Generation)
- [ ] Function calling support
- [ ] Streaming with markdown in real-time
- [ ] PWA with offline support

### Development Guidelines

1. Follow existing code style
2. Add JSDoc comments
3. Test on multiple browsers
4. Ensure mobile compatibility
5. Update README for new features
6. Keep dependencies minimal

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes.

## 🙏 Credits

**Built with:**
- [OpenRouter API](https://openrouter.ai) - Multi-model AI gateway
- [Express.js](https://expressjs.com) - Backend framework
- [marked.js](https://marked.js.org) - Markdown parser
- [DOMPurify](https://github.com/cure53/DOMPurify) - XSS sanitizer
- [highlight.js](https://highlightjs.org) - Syntax highlighting
- [Font Awesome](https://fontawesome.com) - Icons
- [Google Fonts (Inter)](https://fonts.google.com) - Typography

**Inspired by:**
- ChatGPT interface design
- Modern web application patterns

## 📧 Support

**For issues:**
1. Check troubleshooting section
2. Verify API key and credits
3. Check OpenRouter status: https://openrouter.ai/status
4. Create an issue on GitHub

**Resources:**
- [OpenRouter Documentation](https://openrouter.ai/docs)
- [OpenRouter Models](https://openrouter.ai/models)
- [OpenRouter API Keys](https://openrouter.ai/keys)

---

**Built with ❤️ using OpenRouter API**

*Last updated: 2026-01-14*
