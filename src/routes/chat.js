/**
 * Chat Route
 *
 * Handles chat completions with streaming responses from OpenRouter API
 */

const express = require('express');
const router = express.Router();
const { buildRequestBody, validateSystemPrompt } = require('../utils/systemPromptFormatter');
const { asyncHandler, validationError } = require('../middleware/errorHandler');

/**
 * POST /api/chat
 *
 * Send a message to OpenRouter API and stream the response back to the client
 *
 * Request body:
 * - messages (array, required): Array of message objects with role and content
 * - model (string, optional): AI model to use
 * - systemPrompt (string, optional): Custom system prompt
 *
 * Response: Server-Sent Events (SSE) stream
 */
router.post('/', asyncHandler(async (req, res) => {
  const { messages, model, systemPrompt } = req.body;

  // Validate required fields
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw validationError('messages', 'Messages array is required and must not be empty');
  }

  // Validate each message has role and content
  for (let i = 0; i < messages.length; i++) {
    const msg = messages[i];
    if (!msg.role || !msg.content) {
      throw validationError('messages', `Message at index ${i} must have role and content properties`);
    }
    if (typeof msg.role !== 'string' || typeof msg.content !== 'string') {
      throw validationError('messages', `Message at index ${i} role and content must be strings`);
    }
  }

  // Validate system prompt if provided
  if (systemPrompt) {
    const validation = validateSystemPrompt(systemPrompt);
    if (!validation.valid) {
      throw validationError('systemPrompt', validation.error);
    }
  }

  // Use provided model or default from environment
  const aiModel = model || process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001';

  // Log request (sanitize for security)
  const lastMessage = messages[messages.length - 1];
  const messageSample = lastMessage.content.substring(0, 50);
  console.log(`[Chat] Model: ${aiModel}, Messages: ${messages.length}, Last message: "${messageSample}${lastMessage.content.length > 50 ? '...' : ''}"`);
  if (systemPrompt) {
    console.log(`[Chat] Using custom system prompt (${systemPrompt.length} chars)`);
  }

  // Build request body for OpenRouter
  const requestBody = buildRequestBody(messages, systemPrompt, aiModel);

  // Prepare headers for OpenRouter API
  const headers = {
    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': req.headers.origin || req.headers.referer || 'http://localhost:3000',
    'X-Title': 'Simple Chatbot',
  };

  // Make request to OpenRouter API
  const openRouterResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: headers,
    body: JSON.stringify(requestBody),
  });

  // Handle API errors
  if (!openRouterResponse.ok) {
    const errorText = await openRouterResponse.text();
    console.error(`[Chat] OpenRouter API error: ${openRouterResponse.status}`, errorText);

    // Try to parse error message
    let errorMessage = `OpenRouter API error: ${openRouterResponse.status}`;
    try {
      const errorJson = JSON.parse(errorText);
      if (errorJson.error && errorJson.error.message) {
        errorMessage = errorJson.error.message;
      }
    } catch (e) {
      // Use default message if parsing fails
    }

    return res.status(openRouterResponse.status).json({
      error: errorMessage,
      status: openRouterResponse.status
    });
  }

  // Set up Server-Sent Events (SSE) streaming response
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

  // Get the readable stream from OpenRouter response
  const reader = openRouterResponse.body.getReader();
  const decoder = new TextDecoder();

  let totalChunks = 0;
  let totalContent = '';

  try {
    // Stream chunks to client
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });

      // Parse SSE format and extract data
      const lines = chunk.split('\n');
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.substring(6);

          // Check for stream end
          if (data === '[DONE]') {
            res.write('data: [DONE]\n\n');
            console.log(`[Chat] Stream completed. Total chunks: ${totalChunks}, Total content length: ${totalContent.length} chars`);
            break;
          }

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content || '';

            if (content) {
              totalChunks++;
              totalContent += content;

              // Send content as Server-Sent Event
              res.write(`data: ${JSON.stringify({ content })}\n\n`);
            }
          } catch (e) {
            console.error('[Chat] Error parsing JSON chunk:', e.message);
            // Continue processing other chunks
          }
        }
      }
    }
  } catch (error) {
    console.error('[Chat] Streaming error:', error);
    // Try to send error to client if connection is still open
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ error: 'Stream interrupted' })}\n\n`);
    }
  } finally {
    // Clean up
    try {
      reader.releaseLock();
    } catch (e) {
      // Reader already released
    }

    // End response
    if (!res.writableEnded) {
      res.end();
    }
  }
}));

module.exports = router;
