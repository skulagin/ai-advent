/**
 * System Prompt Formatter
 *
 * Formats system prompts for different AI providers through OpenRouter API.
 *
 * IMPORTANT: OpenRouter uses an OpenAI-compatible API format as the standard.
 * All providers accept system messages in the messages array, which OpenRouter
 * translates internally for each provider (Anthropic, Google, etc.).
 *
 * This module provides the OpenAI-compatible format (recommended) and documents
 * provider-specific formats for reference.
 */

const { detectProvider, PROVIDERS } = require('../../config/models');

/**
 * Format system prompt for OpenRouter API
 *
 * This is the RECOMMENDED approach for all providers. OpenRouter accepts
 * the OpenAI-compatible format and handles provider-specific translation.
 *
 * @param {string} systemPrompt - The system prompt text
 * @param {string} modelId - The model identifier (optional, for future use)
 * @returns {Object|null} System message object or null if no prompt
 */
function formatSystemPrompt(systemPrompt, modelId = null) {
  // Return null if no system prompt provided
  if (!systemPrompt || typeof systemPrompt !== 'string' || systemPrompt.trim() === '') {
    return null;
  }

  const trimmedPrompt = systemPrompt.trim();
  const provider = modelId ? detectProvider(modelId) : PROVIDERS.OTHER;

  // Log provider detection for debugging
  if (process.env.NODE_ENV !== 'production' && modelId) {
    console.log(`Formatting system prompt for provider: ${provider} (model: ${modelId})`);
  }

  // OpenAI-compatible format (works for all providers through OpenRouter)
  return {
    role: 'system',
    content: trimmedPrompt
  };
}

/**
 * Build complete request body for OpenRouter API
 *
 * Constructs the full request body with system prompt and user message
 * in the OpenAI-compatible format.
 *
 * @param {string} userMessage - The user's message
 * @param {string} systemPrompt - The system prompt (optional)
 * @param {string} model - The model identifier
 * @param {Array} conversationHistory - Previous messages (optional, future use)
 * @returns {Object} Complete request body for OpenRouter
 */
function buildRequestBody(userMessage, systemPrompt = null, model = null, conversationHistory = []) {
  const messages = [];

  // Add system prompt if provided
  const systemMessage = formatSystemPrompt(systemPrompt, model);
  if (systemMessage) {
    messages.push(systemMessage);
  }

  // Add conversation history if provided (for future multi-turn conversations)
  if (Array.isArray(conversationHistory) && conversationHistory.length > 0) {
    messages.push(...conversationHistory);
  }

  // Add current user message
  messages.push({
    role: 'user',
    content: userMessage
  });

  // Build request body
  const requestBody = {
    model: model || process.env.DEFAULT_MODEL || 'google/gemini-2.0-flash-001',
    messages: messages,
    stream: true
  };

  return requestBody;
}

/**
 * PROVIDER-SPECIFIC FORMATS (for reference only)
 *
 * These are the native formats that each provider uses. OpenRouter handles
 * the translation from OpenAI format to these formats automatically.
 * This documentation is preserved for reference and future enhancements.
 *
 * === ANTHROPIC (Claude) ===
 * Native Anthropic API uses a separate "system" parameter:
 * {
 *   model: "claude-3.5-sonnet",
 *   system: "You are a helpful assistant",
 *   messages: [
 *     { role: "user", content: "Hello" }
 *   ]
 * }
 *
 * === GOOGLE (Gemini) ===
 * Native Gemini API uses "systemInstruction":
 * {
 *   model: "gemini-pro",
 *   systemInstruction: {
 *     parts: [{ text: "You are a helpful assistant" }]
 *   },
 *   contents: [
 *     { role: "user", parts: [{ text: "Hello" }] }
 *   ]
 * }
 *
 * === OPENAI (GPT) ===
 * OpenAI uses system role in messages array (our standard):
 * {
 *   model: "gpt-4",
 *   messages: [
 *     { role: "system", content: "You are a helpful assistant" },
 *     { role: "user", content: "Hello" }
 *   ]
 * }
 *
 * === META (Llama), MISTRAL, COHERE, OTHERS ===
 * Most other providers follow OpenAI format with system role in messages.
 */

/**
 * Build provider-specific request (EXPERIMENTAL - NOT CURRENTLY USED)
 *
 * This function demonstrates how to build provider-specific requests
 * if OpenRouter adds support for native provider formats in the future.
 *
 * @param {string} userMessage - The user's message
 * @param {string} systemPrompt - The system prompt
 * @param {string} model - The model identifier
 * @param {string} provider - The provider constant
 * @returns {Object} Provider-specific request body
 */
function buildProviderSpecificRequest(userMessage, systemPrompt, model, provider) {
  const requestBody = { model, stream: true };

  switch (provider) {
    case PROVIDERS.ANTHROPIC:
      // Anthropic native format
      if (systemPrompt) {
        requestBody.system = systemPrompt.trim();
      }
      requestBody.messages = [{ role: 'user', content: userMessage }];
      break;

    case PROVIDERS.GOOGLE:
      // Google Gemini native format
      if (systemPrompt) {
        requestBody.systemInstruction = {
          parts: [{ text: systemPrompt.trim() }]
        };
      }
      requestBody.contents = [
        { role: 'user', parts: [{ text: userMessage }] }
      ];
      break;

    case PROVIDERS.OPENAI:
    case PROVIDERS.META:
    case PROVIDERS.MISTRAL:
    case PROVIDERS.COHERE:
    case PROVIDERS.MICROSOFT:
    case PROVIDERS.HUGGINGFACE:
    case PROVIDERS.OTHER:
    default:
      // OpenAI-compatible format (standard)
      requestBody.messages = [];
      if (systemPrompt) {
        requestBody.messages.push({ role: 'system', content: systemPrompt.trim() });
      }
      requestBody.messages.push({ role: 'user', content: userMessage });
  }

  return requestBody;
}

/**
 * Validate system prompt
 *
 * @param {string} systemPrompt - The system prompt to validate
 * @param {number} maxLength - Maximum allowed length (default: 10000)
 * @returns {Object} Validation result { valid: boolean, error: string|null }
 */
function validateSystemPrompt(systemPrompt, maxLength = 10000) {
  if (!systemPrompt) {
    return { valid: true, error: null }; // Empty is valid
  }

  if (typeof systemPrompt !== 'string') {
    return { valid: false, error: 'System prompt must be a string' };
  }

  if (systemPrompt.length > maxLength) {
    return {
      valid: false,
      error: `System prompt exceeds maximum length of ${maxLength} characters`
    };
  }

  return { valid: true, error: null };
}

// Export functions
module.exports = {
  formatSystemPrompt,
  buildRequestBody,
  buildProviderSpecificRequest,
  validateSystemPrompt
};
