/**
 * Simple Chatbot Server
 * Backend for OpenRouter AI chat interface
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors()); // Enable CORS for frontend access
app.use(express.json()); // Parse JSON request bodies
app.use(express.static(path.join(__dirname, 'public'))); // Serve static files

// Validate environment variables
if (!process.env.OPENROUTER_API_KEY) {
  console.error('ERROR: OPENROUTER_API_KEY environment variable is not set');
  console.error('Please copy .env.example to .env and add your API key');
  process.exit(1);
}

/**
 * POST /api/chat
 * Send a message to OpenRouter API and stream the response back
 */
app.post('/api/chat', async (req, res) => {
  try {
    const { message, model, systemPrompt } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required and must be a string' });
    }

    // Use provided model or default from environment
    const aiModel = model || process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001';

    console.log(`Sending message to ${aiModel}: ${message.substring(0, 50)}...`);

    // Set up headers for OpenRouter API
    const headers = {
      'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': req.headers.origin || 'http://localhost:3000',
      'X-Title': 'Simple Chatbot',
    };

    // Prepare the request body for OpenRouter
    const messages = [];

    // Add system prompt if provided
    if (systemPrompt && typeof systemPrompt === 'string' && systemPrompt.trim() !== '') {
      messages.push({
        role: 'system',
        content: systemPrompt
      });
      console.log(`Using custom system prompt: ${systemPrompt.substring(0, 50)}...`);
    }

    // Add user message
    messages.push({
      role: 'user',
      content: message
    });

    const requestBody = {
      model: aiModel,
      messages: messages,
      stream: true, // Enable streaming response
    };

    // Make request to OpenRouter API
    const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(requestBody),
    });

    if (!openRouterResponse.ok) {
      const errorText = await openRouterResponse.text();
      console.error('OpenRouter API error:', openRouterResponse.status, errorText);
      return res.status(openRouterResponse.status).json({
        error: `OpenRouter API error: ${openRouterResponse.status}`
      });
    }

    // Set up streaming response
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Get the readable stream from OpenRouter response
    const reader = openRouterResponse.body.getReader();
    const decoder = new TextDecoder();

    // Stream chunks to client
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);

        // Parse SSE format and extract data
        const lines = chunk.split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.substring(6);
            if (data === '[DONE]') {
              res.write('data: [DONE]\n\n');
              break;
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices?.[0]?.delta?.content || '';
              if (content) {
                // Send content as Server-Sent Event
                res.write(`data: ${JSON.stringify({ content })}\n\n`);
              }
            } catch (e) {
              console.error('Error parsing JSON:', e);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    res.end();

  } catch (error) {
    console.error('Error in /api/chat:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/models
 * Get available models from OpenRouter (optional endpoint)
 */
app.get('/api/models', async (req, res) => {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      }
    });

    if (!response.ok) {
      return res.status(response.status).json({ error: 'Failed to fetch models' });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error fetching models:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

/**
 * Serve frontend for all other routes
 */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(port, () => {
  console.log(`Simple Chatbot Server running on port ${port}`);
  console.log(`OpenRouter API Key: ${process.env.OPENROUTER_API_KEY ? 'Set' : 'NOT SET!'}`);
  console.log(`Default model: ${process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001'}`);
  console.log(`Frontend: http://localhost:${port}`);
});