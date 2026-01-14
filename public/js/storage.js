/**
 * Storage Module
 *
 * Handles localStorage and sessionStorage operations
 * Provides a safe wrapper with error handling
 */

/**
 * Storage keys
 */
export const STORAGE_KEYS = {
  THEME: 'chatbot-theme',
  SYSTEM_PROMPT: 'chatbotSystemPrompt',
  MODEL_PREFERENCE: 'chatbot-model-preference',
  CONVERSATION_HISTORY: 'chatbot-conversation-history'
};

/**
 * Get item from localStorage
 *
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if key doesn't exist
 * @returns {any} Stored value or default
 */
export function getLocal(key, defaultValue = null) {
  try {
    const value = localStorage.getItem(key);
    return value !== null ? value : defaultValue;
  } catch (error) {
    console.error(`Error reading from localStorage (${key}):`, error);
    return defaultValue;
  }
}

/**
 * Set item in localStorage
 *
 * @param {string} key - Storage key
 * @param {any} value - Value to store
 * @returns {boolean} Success status
 */
export function setLocal(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Error writing to localStorage (${key}):`, error);
    return false;
  }
}

/**
 * Remove item from localStorage
 *
 * @param {string} key - Storage key
 * @returns {boolean} Success status
 */
export function removeLocal(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Error removing from localStorage (${key}):`, error);
    return false;
  }
}

/**
 * Get item from sessionStorage
 *
 * @param {string} key - Storage key
 * @param {any} defaultValue - Default value if key doesn't exist
 * @returns {any} Stored value or default
 */
export function getSession(key, defaultValue = null) {
  try {
    const value = sessionStorage.getItem(key);
    return value !== null ? value : defaultValue;
  } catch (error) {
    console.error(`Error reading from sessionStorage (${key}):`, error);
    return defaultValue;
  }
}

/**
 * Set item in sessionStorage
 *
 * @param {string} key - Storage key
 * @param {any} value - Value to store
 * @returns {boolean} Success status
 */
export function setSession(key, value) {
  try {
    sessionStorage.setItem(key, value);
    return true;
  } catch (error) {
    console.error(`Error writing to sessionStorage (${key}):`, error);
    return false;
  }
}

/**
 * Remove item from sessionStorage
 *
 * @param {string} key - Storage key
 * @returns {boolean} Success status
 */
export function removeSession(key) {
  try {
    sessionStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error(`Error removing from sessionStorage (${key}):`, error);
    return false;
  }
}

/**
 * Clear all storage (both local and session)
 */
export function clearAll() {
  try {
    localStorage.clear();
    sessionStorage.clear();
    return true;
  } catch (error) {
    console.error('Error clearing storage:', error);
    return false;
  }
}

/**
 * Get theme from localStorage
 *
 * @returns {string} 'light' or 'dark'
 */
export function getTheme() {
  return getLocal(STORAGE_KEYS.THEME, 'light');
}

/**
 * Set theme in localStorage
 *
 * @param {string} theme - 'light' or 'dark'
 * @returns {boolean} Success status
 */
export function setTheme(theme) {
  return setLocal(STORAGE_KEYS.THEME, theme);
}

/**
 * Get system prompt from sessionStorage
 *
 * @returns {string|null} Stored system prompt or null
 */
export function getSystemPrompt() {
  return getSession(STORAGE_KEYS.SYSTEM_PROMPT);
}

/**
 * Set system prompt in sessionStorage
 *
 * @param {string} prompt - System prompt text
 * @returns {boolean} Success status
 */
export function setSystemPrompt(prompt) {
  return setSession(STORAGE_KEYS.SYSTEM_PROMPT, prompt);
}

/**
 * Get model preference from localStorage
 *
 * @returns {string|null} Stored model ID or null
 */
export function getModelPreference() {
  return getLocal(STORAGE_KEYS.MODEL_PREFERENCE);
}

/**
 * Set model preference in localStorage
 *
 * @param {string} modelId - Model identifier
 * @returns {boolean} Success status
 */
export function setModelPreference(modelId) {
  return setLocal(STORAGE_KEYS.MODEL_PREFERENCE, modelId);
}

/**
 * Get conversation history from sessionStorage
 *
 * @returns {Array} Array of message objects with role and content
 */
export function getConversationHistory() {
  try {
    const historyJson = getSession(STORAGE_KEYS.CONVERSATION_HISTORY);
    if (!historyJson) {
      return [];
    }
    return JSON.parse(historyJson);
  } catch (error) {
    console.error('Error parsing conversation history:', error);
    return [];
  }
}

/**
 * Set conversation history in sessionStorage
 *
 * @param {Array} messages - Array of message objects with role and content
 * @returns {boolean} Success status
 */
export function setConversationHistory(messages) {
  try {
    const historyJson = JSON.stringify(messages);
    return setSession(STORAGE_KEYS.CONVERSATION_HISTORY, historyJson);
  } catch (error) {
    console.error('Error storing conversation history:', error);
    return false;
  }
}

/**
 * Add message to conversation history
 *
 * @param {string} role - Message role ('user' or 'assistant')
 * @param {string} content - Message content
 * @returns {boolean} Success status
 */
export function addToConversationHistory(role, content) {
  try {
    const history = getConversationHistory();
    history.push({ role, content });
    return setConversationHistory(history);
  } catch (error) {
    console.error('Error adding to conversation history:', error);
    return false;
  }
}

/**
 * Clear conversation history from sessionStorage
 *
 * @returns {boolean} Success status
 */
export function clearConversationHistory() {
  return removeSession(STORAGE_KEYS.CONVERSATION_HISTORY);
}
