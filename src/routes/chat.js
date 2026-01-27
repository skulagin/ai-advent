/**
 * Chat Route
 *
 * Handles chat completions with streaming responses from OpenRouter API
 * Supports advanced parameters: temperature, top_p, top_k, max_tokens
 * Includes token usage tracking, cost estimation, and long-term memory
 */

const express = require('express');
const router = express.Router();
const { buildRequestBody, validateSystemPrompt } = require('../utils/systemPromptFormatter');
const { asyncHandler, validationError } = require('../middleware/errorHandler');
const { estimateTokens, estimateMessagesTokens, calculateCost } = require('../utils/tokenEstimator');
const { getModelById } = require('../../config/models');
const {
  getMemorySettings,
  saveMessage,
  getRecentMessages,
  getMessageCount,
  getAllActiveMessages,
  archiveMessages,
  deleteArchivedMessages,
  saveContextSummary,
  getContextSummary
} = require('../utils/db');
const {
  createClient: createMcpClient,
  convertToolsToOpenAIFormat,
  executeTool
} = require('../utils/mcpClient');

/**
 * Generate a summary of messages using the AI model
 *
 * @param {Array} messages - Messages to summarize
 * @param {string} existingSummary - Existing context summary to include
 * @returns {Promise<string>} Summary text
 */
async function generateSummary(messages, existingSummary = null) {
  // Build context for summarization
  let contextForSummary = '';
  if (existingSummary) {
    contextForSummary = `Previous Summary: ${existingSummary}\n\n`;
  }
  contextForSummary += messages.map(msg =>
    `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`
  ).join('\n\n');

  const summaryRequest = {
    model: process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001',
    messages: [
      {
        role: 'system',
        content: 'You are a helpful assistant that creates conversation summaries for context continuity. Include: 1) User preferences and requirements mentioned, 2) Key topics discussed, 3) Important decisions or conclusions, 4) Any ongoing tasks or requests. Write in third person (e.g., "The user prefers...", "The conversation covered...").'
      },
      {
        role: 'user',
        content: `Summarize this conversation for future context. Focus on information that would help continue the conversation later:\n\n${contextForSummary}`
      }
    ],
    max_tokens: 500,
    temperature: 0.3
  };

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3000',
        'X-Title': 'Simple Chatbot - Memory Compression'
      },
      body: JSON.stringify(summaryRequest)
    });

    if (!response.ok) {
      console.error('[Chat] Summary generation failed:', response.status);
      return null;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error) {
    console.error('[Chat] Error generating summary:', error);
    return null;
  }
}

/**
 * Compress conversation by summarizing and archiving old messages
 *
 * @param {string} userId - User identifier
 * @param {number} threshold - Message count threshold for compression
 */
async function compressConversation(userId, threshold) {
  try {
    const messageCount = getMessageCount(userId);

    if (messageCount < threshold) {
      return;
    }

    console.log(`[Chat] Compressing conversation for user ${userId.substring(0, 8)}... (${messageCount} messages)`);

    const allMessages = getAllActiveMessages(userId);
    const existingSummary = getContextSummary(userId);

    // Keep the last 2 messages, summarize the rest
    const messagesToSummarize = allMessages.slice(0, -2);
    const messagesToKeep = allMessages.slice(-2);

    if (messagesToSummarize.length < 2) {
      return; // Not enough to summarize
    }

    // Generate summary
    const summary = await generateSummary(messagesToSummarize, existingSummary);

    if (summary) {
      // Save the new summary
      saveContextSummary(userId, summary);

      // Archive the old messages
      const idsToArchive = messagesToSummarize.map(m => m.id);
      archiveMessages(idsToArchive);

      // Delete archived messages to save space
      const deleted = deleteArchivedMessages(userId);

      console.log(`[Chat] Compressed: ${messagesToSummarize.length} messages summarized, ${deleted} archived messages deleted`);
    }
  } catch (error) {
    console.error('[Chat] Error compressing conversation:', error);
  }
}

/**
 * POST /api/chat
 *
 * Send a message to OpenRouter API and stream the response back to the client
 *
 * Request body:
 * - messages (array, required): Array of message objects with role and content
 * - model (string, optional): AI model to use
 * - systemPrompt (string, optional): Custom system prompt
 * - temperature (number, optional): Temperature for generation (0-2)
 * - top_p (number, optional): Top-P nucleus sampling (0-1)
 * - top_k (number, optional): Top-K sampling (0-100)
 * - max_tokens (number, optional): Maximum tokens to generate
 *
 * Response: Server-Sent Events (SSE) stream with usage data at the end
 */
router.post('/', asyncHandler(async (req, res) => {
  const { messages, model, systemPrompt, temperature, top_p, top_k, max_tokens, useMcpTools } = req.body;
  const userId = req.userId;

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

  // Validate advanced parameters
  if (temperature !== undefined && (typeof temperature !== 'number' || temperature < 0 || temperature > 2)) {
    throw validationError('temperature', 'Temperature must be a number between 0 and 2');
  }

  if (top_p !== undefined && (typeof top_p !== 'number' || top_p < 0 || top_p > 1)) {
    throw validationError('top_p', 'Top-P must be a number between 0 and 1');
  }

  if (top_k !== undefined && (typeof top_k !== 'number' || top_k < 0 || top_k > 100)) {
    throw validationError('top_k', 'Top-K must be a number between 0 and 100');
  }

  if (max_tokens !== undefined && (typeof max_tokens !== 'number' || max_tokens < 1 || max_tokens > 128000)) {
    throw validationError('max_tokens', 'Max tokens must be a number between 1 and 128000');
  }

  // Use provided model or default from environment
  const aiModel = model || process.env.DEFAULT_MODEL || 'deepseek/deepseek-r1:free';

  // Get model metadata for pricing
  const modelMetadata = getModelById(aiModel);

  // Get memory settings for this user
  const memorySettings = getMemorySettings(userId);
  const isMemoryEnabled = memorySettings.isMemoryEnabled;

  // Log request (sanitize for security)
  const lastMessage = messages[messages.length - 1];
  const messageSample = lastMessage.content.substring(0, 50);
  console.log(`[Chat] Model: ${aiModel}, Messages: ${messages.length}, Memory: ${isMemoryEnabled ? 'ON' : 'OFF'}, Last message: "${messageSample}${lastMessage.content.length > 50 ? '...' : ''}"`);
  if (systemPrompt) {
    console.log(`[Chat] Using custom system prompt (${systemPrompt.length} chars)`);
  }

  // Build enhanced system prompt with context summary if memory is enabled
  let enhancedSystemPrompt = systemPrompt || '';
  let messagesForApi = messages;

  if (isMemoryEnabled) {
    const contextSummary = getContextSummary(userId);
    if (contextSummary) {
      const summaryPrefix = `IMPORTANT - Previous Conversation Context (you MUST use this information to maintain continuity):
${contextSummary}

Use the above context to provide relevant and continuous responses. Remember any preferences, topics, or decisions mentioned.

`;
      enhancedSystemPrompt = summaryPrefix + enhancedSystemPrompt;
      console.log(`[Chat] Injected context summary (${contextSummary.length} chars)`);
    }

    // Load recent messages from database and merge with incoming messages
    const storedMessages = getRecentMessages(userId, 10);
    if (storedMessages.length > 0) {
      // Get the last message content from frontend to avoid duplicates
      const lastFrontendMessage = messages[messages.length - 1];

      // Check if stored messages already contain the latest frontend message
      const lastStoredMessage = storedMessages[storedMessages.length - 1];
      const isDuplicate = lastStoredMessage &&
                          lastStoredMessage.role === lastFrontendMessage.role &&
                          lastStoredMessage.content === lastFrontendMessage.content;

      if (!isDuplicate && storedMessages.length > 0) {
        // Merge: stored messages + new messages from frontend
        // But only add frontend messages that aren't already in stored
        const storedContents = new Set(storedMessages.map(m => m.role + ':' + m.content));
        const newMessages = messages.filter(m => !storedContents.has(m.role + ':' + m.content));

        messagesForApi = [
          ...storedMessages.map(m => ({ role: m.role, content: m.content })),
          ...newMessages
        ];
        console.log(`[Chat] Merged ${storedMessages.length} stored + ${newMessages.length} new messages`);
      }
    }
  }

  // Build base request body for OpenRouter
  const requestBody = buildRequestBody(messagesForApi, enhancedSystemPrompt || null, aiModel);

  // Add advanced parameters if provided
  if (temperature !== undefined) {
    requestBody.temperature = temperature;
    console.log(`[Chat] Temperature: ${temperature}`);
  }

  if (top_p !== undefined) {
    requestBody.top_p = top_p;
    console.log(`[Chat] Top-P: ${top_p}`);
  }

  if (top_k !== undefined && top_k > 0) {
    requestBody.top_k = top_k;
    console.log(`[Chat] Top-K: ${top_k}`);
  }

  if (max_tokens !== undefined) {
    requestBody.max_tokens = max_tokens;
    console.log(`[Chat] Max tokens: ${max_tokens}`);
  }

  // Prepare headers for OpenRouter API
  const headers = {
    'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': req.headers.origin || req.headers.referer || 'http://localhost:3000',
    'X-Title': 'Simple Chatbot',
  };

  // MCP tool-calling loop: resolve tool calls before streaming the final response
  if (useMcpTools) {
    let mcpClient;
    try {
      mcpClient = await createMcpClient();
      const { tools: mcpTools } = await mcpClient.listTools();
      const openaiTools = convertToolsToOpenAIFormat(mcpTools);

      // Inject tool awareness into the system prompt so the model knows what's available
      const toolNames = mcpTools.map(t => `- ${t.name}: ${t.description || ''}`).join('\n');
      const toolSystemMsg = `\n\nYou have the following tools available via MCP. You can call them when needed and you should list them if the user asks what tools you have:\n${toolNames}`;
      const systemIdx = requestBody.messages.findIndex(m => m.role === 'system');
      if (systemIdx !== -1) {
        requestBody.messages[systemIdx] = {
          ...requestBody.messages[systemIdx],
          content: requestBody.messages[systemIdx].content + toolSystemMsg
        };
      } else {
        requestBody.messages.unshift({ role: 'system', content: toolSystemMsg.trim() });
      }

      // Non-streaming loop to resolve tool calls
      const MAX_TOOL_ROUNDS = 5;
      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const toolRequestBody = { ...requestBody, stream: false, tools: openaiTools };

        const toolResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers,
          body: JSON.stringify(toolRequestBody),
        });

        if (!toolResponse.ok) {
          console.error(`[Chat/MCP] Tool round ${round + 1} API error: ${toolResponse.status}`);
          break;
        }

        const toolData = await toolResponse.json();
        const choice = toolData.choices?.[0];

        if (!choice) break;

        // Append the assistant message (may contain tool_calls)
        requestBody.messages.push(choice.message);

        if (choice.finish_reason !== 'tool_calls' || !choice.message.tool_calls?.length) {
          // Model produced a final answer — remove it from messages so the
          // streaming request generates a fresh response with the full context
          requestBody.messages.pop();
          break;
        }

        // Execute each tool call via MCP
        console.log(`[Chat/MCP] Round ${round + 1}: executing ${choice.message.tool_calls.length} tool call(s)`);
        for (const toolCall of choice.message.tool_calls) {
          const fnName = toolCall.function.name;
          let fnArgs;
          try {
            fnArgs = JSON.parse(toolCall.function.arguments);
          } catch {
            fnArgs = {};
          }

          console.log(`[Chat/MCP] Calling tool: ${fnName}`);
          let toolResult;
          try {
            toolResult = await executeTool(mcpClient, fnName, fnArgs);
          } catch (err) {
            toolResult = `Error: ${err.message}`;
            console.error(`[Chat/MCP] Tool error (${fnName}):`, err.message);
          }

          requestBody.messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: toolResult
          });
        }
      }
    } catch (mcpError) {
      console.error('[Chat/MCP] MCP tool loop failed:', mcpError.message);
      // Continue without tools — the model will respond normally
    } finally {
      if (mcpClient) {
        try { await mcpClient.close(); } catch { /* ignore */ }
      }
    }

    // Remove tools from the final streaming request so the model just responds
    delete requestBody.tools;
    requestBody.stream = true;
  }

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
  let usageData = null;

  // Estimate prompt tokens for fallback
  const estimatedPromptTokens = estimateMessagesTokens(messages, systemPrompt);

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
            // Calculate usage data before sending DONE
            let finalUsage;

            if (usageData) {
              // Use actual usage data from API
              finalUsage = calculateCost(
                usageData.prompt_tokens || estimatedPromptTokens,
                usageData.completion_tokens || estimateTokens(totalContent),
                modelMetadata?.pricing || { prompt: 'Free', completion: 'Free' }
              );
            } else {
              // Fallback to estimation
              const estimatedCompletionTokens = estimateTokens(totalContent);
              finalUsage = calculateCost(
                estimatedPromptTokens,
                estimatedCompletionTokens,
                modelMetadata?.pricing || { prompt: 'Free', completion: 'Free' }
              );
              finalUsage.estimated = true;
            }

            // Send usage data before DONE
            res.write(`data: ${JSON.stringify({ usage: finalUsage })}\n\n`);
            res.write('data: [DONE]\n\n');

            console.log(`[Chat] Stream completed. Tokens: ${finalUsage.totalTokens} (prompt: ${finalUsage.promptTokens}, completion: ${finalUsage.completionTokens}), Cost: ${finalUsage.formatted}`);
            break;
          }

          try {
            const parsed = JSON.parse(data);

            // Check for usage data in the response
            if (parsed.usage) {
              usageData = parsed.usage;
            }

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

    // Save messages and handle compression if memory is enabled
    if (isMemoryEnabled && totalContent) {
      try {
        // Save the user's last message
        const userMessage = messages[messages.length - 1];
        if (userMessage && userMessage.role === 'user') {
          saveMessage(userId, 'user', userMessage.content);
        }

        // Save the assistant's response
        saveMessage(userId, 'assistant', totalContent);

        // Check if we need to compress (runs in background)
        const threshold = memorySettings.compressionThreshold || 10;
        setImmediate(() => {
          compressConversation(userId, threshold);
        });
      } catch (saveError) {
        console.error('[Chat] Error saving messages:', saveError);
      }
    }
  }
}));

module.exports = router;
