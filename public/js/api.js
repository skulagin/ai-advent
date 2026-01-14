/**
 * API Module
 *
 * Handles all communication with the backend API
 * Includes chat streaming, model fetching, and error handling
 */

/**
 * API endpoints
 */
const API = {
  CHAT: '/api/chat',
  MODELS: '/api/models',
  MODELS_POPULAR: '/api/models/popular',
  MODELS_FREE: '/api/models/free',
  HEALTH: '/health'
};

/**
 * Send message to chat API with streaming response
 *
 * @param {Array} messages - Array of message objects with role and content
 * @param {string|null} systemPrompt - Custom system prompt
 * @param {string|null} model - Model ID
 * @param {Function} onChunk - Callback for each chunk
 * @param {AbortSignal} signal - Abort signal for cancellation
 * @returns {Promise<string>} Complete response text
 */
export async function sendChatMessage(messages, systemPrompt = null, model = null, onChunk = null, signal = null) {
  // Validate input
  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    throw new Error('Messages array is required and must not be empty');
  }

  // Validate each message has role and content
  for (const msg of messages) {
    if (!msg.role || !msg.content) {
      throw new Error('Each message must have role and content properties');
    }
  }

  // Build request body
  const requestBody = {
    messages: messages
  };

  if (systemPrompt && systemPrompt.trim() !== '') {
    requestBody.systemPrompt = systemPrompt.trim();
  }

  if (model && model.trim() !== '') {
    requestBody.model = model.trim();
  }

  // Make request
  const response = await fetch(API.CHAT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
    signal: signal
  });

  // Handle errors
  if (!response.ok) {
    let errorMessage = `HTTP error! status: ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData.error) {
        errorMessage = errorData.error;
      }
    } catch (e) {
      // Use default error message
    }
    throw new Error(errorMessage);
  }

  // Process streaming response
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let completeText = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.substring(6);

          // Check for stream end
          if (data === '[DONE]') {
            return completeText;
          }

          try {
            const parsed = JSON.parse(data);
            if (parsed.content) {
              completeText += parsed.content;

              // Call chunk callback if provided
              if (onChunk && typeof onChunk === 'function') {
                onChunk(parsed.content, completeText);
              }
            }

            // Handle errors in stream
            if (parsed.error) {
              throw new Error(parsed.error);
            }
          } catch (e) {
            if (e.message !== data) { // Don't log JSON parse errors for [DONE]
              console.error('Error parsing stream data:', e);
            }
          }
        }
      }
    }

    return completeText;
  } finally {
    try {
      reader.releaseLock();
    } catch (e) {
      // Reader already released
    }
  }
}

/**
 * Fetch available models from API
 *
 * @returns {Promise<Array>} Array of model objects
 */
export async function fetchModels() {
  try {
    const response = await fetch(API.MODELS);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching models:', error);
    throw error;
  }
}

/**
 * Fetch popular models from API
 *
 * @returns {Promise<Array>} Array of popular model objects
 */
export async function fetchPopularModels() {
  try {
    const response = await fetch(API.MODELS_POPULAR);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching popular models:', error);
    // Return empty array as fallback
    return [];
  }
}

/**
 * Fetch free models from API
 *
 * @returns {Promise<Array>} Array of free model objects
 */
export async function fetchFreeModels() {
  try {
    const response = await fetch(API.MODELS_FREE);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching free models:', error);
    return [];
  }
}

/**
 * Check API health status
 *
 * @returns {Promise<Object>} Health status object
 */
export async function checkHealth() {
  try {
    const response = await fetch(API.HEALTH);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error checking health:', error);
    throw error;
  }
}

/**
 * Format model for display in select dropdown
 *
 * @param {Object} model - Model object
 * @returns {Object} Formatted model with display text
 */
export function formatModelForDisplay(model) {
  if (!model) return null;

  const pricing = model.pricing?.prompt === 'Free' || model.pricing?.prompt === 'free'
    ? 'Free'
    : `${model.pricing?.prompt || '?'} per 1M`;

  return {
    id: model.id,
    name: model.name || model.id,
    displayText: `${model.name || model.id} (${pricing})`,
    pricing: model.pricing,
    provider: model.provider,
    category: model.category
  };
}

/**
 * Group models by category
 *
 * @param {Array} models - Array of model objects
 * @returns {Object} Models grouped by category
 */
export function groupModelsByCategory(models) {
  const grouped = {
    free: [],
    budget: [],
    standard: [],
    premium: [],
    flagship: []
  };

  models.forEach(model => {
    const category = model.category || 'standard';
    if (grouped[category]) {
      grouped[category].push(model);
    }
  });

  return grouped;
}

/**
 * Group models by provider
 *
 * @param {Array} models - Array of model objects
 * @returns {Object} Models grouped by provider
 */
export function groupModelsByProvider(models) {
  const grouped = {};

  models.forEach(model => {
    const provider = model.provider || 'other';
    if (!grouped[provider]) {
      grouped[provider] = [];
    }
    grouped[provider].push(model);
  });

  return grouped;
}

export { API };
