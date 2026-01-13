# Simple Chatbot Web Application

A clean, minimal chatbot web application similar to ChatGPT, powered by OpenRouter API. Built with Node.js/Express backend and vanilla HTML/CSS/JavaScript frontend.

## Features

- **Clean Chat Interface**: ChatGPT-like design with message bubbles
- **Streaming Responses**: Real-time streaming AI responses
- **Responsive Design**: Works on both mobile and desktop
- **Session-based History**: Messages persist during session (clears on refresh)
- **Multiple Model Support**: Choose from available OpenRouter models
- **Custom System Prompts**: Define custom instructions for AI behavior
- **Simple Setup**: Easy to deploy locally or on a VPS

## Screenshot

![Chatbot Interface](screenshot.png)

## Prerequisites

- Node.js 14 or higher
- npm (comes with Node.js)
- OpenRouter API key (free account available)

## Quick Start

### 1. Clone or Download

```bash
git clone <repository-url>
cd simple-chatbot
```

### 2. Run Setup Script

```bash
./setup.sh
```

The setup script will:
- Install Node.js dependencies
- Create a `.env` file from `.env.example`
- Provide instructions for setting up your API key

### 3. Configure API Key

1. Get your OpenRouter API key from https://openrouter.ai/keys
2. Edit the `.env` file:
   ```bash
   nano .env
   ```
3. Replace `your_api_key_here` with your actual API key:
   ```
   OPENROUTER_API_KEY=sk-or-v1-...
   ```

### 4. Start the Server

```bash
npm start
```

The server will start on port 3000 (or the port specified in `.env`).

### 5. Open in Browser

Visit http://localhost:3000 in your browser.

## Project Structure

```
simple-chatbot/
├── server.js              # Backend server (Express.js)
├── package.json           # Dependencies and scripts
├── .env.example          # Environment variables template
├── .env                  # Your environment variables (created by setup.sh)
├── setup.sh              # Setup script
├── chatbot.service       # Systemd service file for production
├── README.md             # This file
└── public/               # Frontend files
    ├── index.html        # Main HTML file
    ├── style.css         # CSS styles
    └── script.js         # Frontend JavaScript
```

## Configuration

### Environment Variables

Create a `.env` file (or copy `.env.example`):

```env
# OpenRouter API Key (required)
OPENROUTER_API_KEY=your_api_key_here

# Server Port (optional, default: 3000)
PORT=3000

# Default AI Model (optional)
DEFAULT_MODEL=google/gemini-2.0-flash-001
```

### Available Models

The application supports any model available on OpenRouter. Some recommended free/cheap models:

- `google/gemini-2.0-flash-001` (default) - Fast and capable
- `google/gemini-2.0-flash-lite-001` - Lighter version
- `meta-llama/llama-3.2-3b-instruct` - Small Llama model
- `meta-llama/llama-3.2-1b-instruct` - Even smaller Llama model
- `huggingfaceh4/zephyr-7b-beta` - Good quality for size

### Using System Prompts

The application supports custom system prompts to define the AI's behavior and personality:

**Accessing System Prompt Settings:**
1. Click the "Settings" button in the top-right corner of the interface
2. A settings panel will expand below the header
3. Enter your custom system prompt in the textarea

**System Prompt Examples:**
- Default: `"You are a helpful AI assistant. Provide clear, concise, and accurate responses."`
- Creative writer: `"You are a creative writing assistant. Help users brainstorm ideas, write stories, and improve their writing skills."`
- Technical expert: `"You are a technical expert in software development. Provide detailed, accurate technical answers with code examples when appropriate."`
- Language tutor: `"You are a language tutor. Help users learn new languages, correct their grammar, and practice conversation."`

**Features:**
- **Session Persistence**: System prompts are saved during your browsing session
- **Character Count**: Shows current length with warning indicators
- **Reset to Default**: One-click reset to the default system prompt
- **Empty Prompt Handling**: Leave empty to use the default system prompt

The system prompt is sent as a `system` role message to the OpenRouter API, preceding the user's message.

## Production Deployment

### Option 1: PM2 (Recommended for VPS)

```bash
# Install PM2 globally
npm install -g pm2

# Start the application
pm2 start server.js --name chatbot

# Configure PM2 to start on boot
pm2 save
pm2 startup

# Monitor your application
pm2 status
pm2 logs chatbot
```

### Option 2: Systemd Service (Linux VPS)

1. Create a user for the chatbot service:
   ```bash
   sudo useradd -r -s /bin/false chatbot
   ```

2. Copy the application to `/opt/chatbot`:
   ```bash
   sudo mkdir -p /opt/chatbot
   sudo cp -r . /opt/chatbot/
   sudo chown -R chatbot:chatbot /opt/chatbot
   ```

3. Edit the `.env` file in `/opt/chatbot/.env` with your API key.

4. Copy the systemd service file:
   ```bash
   sudo cp chatbot.service /etc/systemd/system/
   ```

5. Edit the service file:
   ```bash
   sudo nano /etc/systemd/system/chatbot.service
   ```
   Update the `Environment="OPENROUTER_API_KEY=..."` line with your actual API key.

6. Enable and start the service:
   ```bash
   sudo systemctl daemon-reload
   sudo systemctl enable chatbot.service
   sudo systemctl start chatbot.service
   ```

7. Check the service status:
   ```bash
   sudo systemctl status chatbot.service
   sudo journalctl -u chatbot.service -f
   ```

### Option 3: Reverse Proxy with Nginx

If you want to use a domain name and HTTPS:

1. Install Nginx:
   ```bash
   sudo apt update
   sudo apt install nginx
   ```

2. Create an Nginx configuration:
   ```bash
   sudo nano /etc/nginx/sites-available/chatbot
   ```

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
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

3. Enable the site and restart Nginx:
   ```bash
   sudo ln -s /etc/nginx/sites-available/chatbot /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

4. Set up SSL with Let's Encrypt (optional but recommended):
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

## API Endpoints

### POST `/api/chat`
Send a message to the AI and receive a streaming response.

**Request Body:**
```json
{
  "message": "Your question here",
  "model": "optional-model-id",
  "systemPrompt": "optional-system-prompt"
}
```

**Note:** The `systemPrompt` parameter is optional. If provided, it will be sent as a `system` role message preceding the user's message. If empty or not provided, no system prompt will be used.

**Response:** Server-Sent Events (SSE) stream with `data: {"content": "text"}` chunks.

### GET `/api/models`
Get list of available models from OpenRouter.

### GET `/health`
Health check endpoint.

## Troubleshooting

### Common Issues

1. **API Key Error**: Make sure your OpenRouter API key is correctly set in `.env`
2. **Port Already in Use**: Change the `PORT` in `.env` or stop the conflicting service
3. **Node.js Version**: Ensure you have Node.js 14 or higher
4. **CORS Errors**: The backend already includes CORS middleware

### Logs

- **Development**: Logs appear in the console where you run `npm start`
- **PM2**: Use `pm2 logs chatbot`
- **Systemd**: Use `sudo journalctl -u chatbot.service -f`

### Performance Issues

1. **High Memory Usage**: Consider using lighter models
2. **Slow Responses**: OpenRouter API speed depends on model and load
3. **Streaming Issues**: Check network connectivity and browser compatibility

## Security Considerations

1. **API Key Protection**: Never commit `.env` files to version control
2. **Environment Variables**: Store sensitive data in environment variables
3. **Reverse Proxy**: Use Nginx/Apache as reverse proxy for added security
4. **Firewall**: Configure firewall to allow only necessary ports
5. **Regular Updates**: Keep Node.js and dependencies updated

## Contributing

Feel free to fork and modify this project. Some ideas for improvements:

- Add user authentication
- Implement conversation history storage
- Add file upload support
- Implement multiple chat rooms
- Add voice input/output

## License

MIT

## Credits

- Built with [OpenRouter API](https://openrouter.ai)
- UI inspired by ChatGPT
- Icons from [Font Awesome](https://fontawesome.com)
- Fonts from [Google Fonts](https://fonts.google.com)

## Support

For issues and questions:
1. Check the troubleshooting section above
2. Ensure your API key is valid and has credits
3. Check OpenRouter status at https://openrouter.ai/status
4. Create an issue in the repository