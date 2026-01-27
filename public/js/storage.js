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
  CONVERSATION_HISTORY: 'chatbot-conversation-history',
  ADVANCED_PARAMS: 'chatbot-advanced-params',
  SHOW_TOKEN_USAGE: 'chatbot-show-token-usage',
  CONTEXT_COMPRESSION: 'chatbot-context-compression',
  LONG_TERM_MEMORY: 'chatbot-long-term-memory',
  USE_MCP_TOOLS: 'chatbot-use-mcp-tools'
};

/**
 * Default values for long-term memory settings (local cache)
 */
export const DEFAULT_MEMORY_SETTINGS = {
  isMemoryEnabled: true,
  compressionThreshold: 10
};

/**
 * Default values for context compression settings
 */
export const DEFAULT_COMPRESSION_SETTINGS = {
  enabled: false,
  threshold: 10
};

/**
 * Default values for advanced parameters
 */
export const DEFAULT_ADVANCED_PARAMS = {
  temperature: 0.7,
  topP: 1.0,
  topK: 0,
  maxTokens: 4096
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
 * Get system prompt from localStorage (persisted across sessions)
 *
 * @returns {string|null} Stored system prompt or null
 */
export function getSystemPrompt() {
  return getLocal(STORAGE_KEYS.SYSTEM_PROMPT);
}

/**
 * Set system prompt in localStorage (persisted across sessions)
 *
 * @param {string} prompt - System prompt text
 * @returns {boolean} Success status
 */
export function setSystemPrompt(prompt) {
  return setLocal(STORAGE_KEYS.SYSTEM_PROMPT, prompt);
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
 * Get advanced parameters from localStorage
 *
 * @returns {Object} Advanced parameters object
 */
export function getAdvancedParams() {
  try {
    const paramsJson = getLocal(STORAGE_KEYS.ADVANCED_PARAMS);
    if (!paramsJson) {
      return { ...DEFAULT_ADVANCED_PARAMS };
    }
    const parsed = JSON.parse(paramsJson);
    // Merge with defaults to ensure all keys exist
    return { ...DEFAULT_ADVANCED_PARAMS, ...parsed };
  } catch (error) {
    console.error('Error parsing advanced params:', error);
    return { ...DEFAULT_ADVANCED_PARAMS };
  }
}

/**
 * Set advanced parameters in localStorage
 *
 * @param {Object} params - Advanced parameters object
 * @returns {boolean} Success status
 */
export function setAdvancedParams(params) {
  try {
    const paramsJson = JSON.stringify(params);
    return setLocal(STORAGE_KEYS.ADVANCED_PARAMS, paramsJson);
  } catch (error) {
    console.error('Error storing advanced params:', error);
    return false;
  }
}

/**
 * Update a single advanced parameter
 *
 * @param {string} key - Parameter key (temperature, topP, topK, maxTokens)
 * @param {number} value - Parameter value
 * @returns {boolean} Success status
 */
export function updateAdvancedParam(key, value) {
  const params = getAdvancedParams();
  params[key] = value;
  return setAdvancedParams(params);
}

/**
 * Reset advanced parameters to defaults
 *
 * @returns {boolean} Success status
 */
export function resetAdvancedParams() {
  return setAdvancedParams(DEFAULT_ADVANCED_PARAMS);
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

/**
 * Get show token usage preference from localStorage
 *
 * @returns {boolean} Whether to show token usage
 */
export function getShowTokenUsage() {
  const value = getLocal(STORAGE_KEYS.SHOW_TOKEN_USAGE, 'false');
  return value === 'true';
}

/**
 * Set show token usage preference in localStorage
 *
 * @param {boolean} show - Whether to show token usage
 * @returns {boolean} Success status
 */
export function setShowTokenUsage(show) {
  return setLocal(STORAGE_KEYS.SHOW_TOKEN_USAGE, show ? 'true' : 'false');
}

/**
 * Get context compression settings from localStorage
 *
 * @returns {Object} Compression settings object
 */
export function getCompressionSettings() {
  try {
    const settingsJson = getLocal(STORAGE_KEYS.CONTEXT_COMPRESSION);
    if (!settingsJson) {
      return { ...DEFAULT_COMPRESSION_SETTINGS };
    }
    const parsed = JSON.parse(settingsJson);
    return { ...DEFAULT_COMPRESSION_SETTINGS, ...parsed };
  } catch (error) {
    console.error('Error parsing compression settings:', error);
    return { ...DEFAULT_COMPRESSION_SETTINGS };
  }
}

/**
 * Set context compression settings in localStorage
 *
 * @param {Object} settings - Compression settings object
 * @returns {boolean} Success status
 */
export function setCompressionSettings(settings) {
  try {
    const settingsJson = JSON.stringify(settings);
    return setLocal(STORAGE_KEYS.CONTEXT_COMPRESSION, settingsJson);
  } catch (error) {
    console.error('Error storing compression settings:', error);
    return false;
  }
}

/**
 * Update a single compression setting
 *
 * @param {string} key - Setting key (enabled, threshold)
 * @param {any} value - Setting value
 * @returns {boolean} Success status
 */
export function updateCompressionSetting(key, value) {
  const settings = getCompressionSettings();
  settings[key] = value;
  return setCompressionSettings(settings);
}

/**
 * Get long-term memory settings from localStorage (local cache)
 *
 * @returns {Object} Memory settings object
 */
export function getLongTermMemorySettings() {
  try {
    const settingsJson = getLocal(STORAGE_KEYS.LONG_TERM_MEMORY);
    if (!settingsJson) {
      return { ...DEFAULT_MEMORY_SETTINGS };
    }
    const parsed = JSON.parse(settingsJson);
    return { ...DEFAULT_MEMORY_SETTINGS, ...parsed };
  } catch (error) {
    console.error('Error parsing long-term memory settings:', error);
    return { ...DEFAULT_MEMORY_SETTINGS };
  }
}

/**
 * Set long-term memory settings in localStorage (local cache)
 *
 * @param {Object} settings - Memory settings object
 * @returns {boolean} Success status
 */
export function setLongTermMemorySettings(settings) {
  try {
    const settingsJson = JSON.stringify(settings);
    return setLocal(STORAGE_KEYS.LONG_TERM_MEMORY, settingsJson);
  } catch (error) {
    console.error('Error storing long-term memory settings:', error);
    return false;
  }
}

/**
 * Update a single long-term memory setting
 *
 * @param {string} key - Setting key
 * @param {any} value - Setting value
 * @returns {boolean} Success status
 */
export function updateLongTermMemorySetting(key, value) {
  const settings = getLongTermMemorySettings();
  settings[key] = value;
  return setLongTermMemorySettings(settings);
}

/**
 * Get MCP tools toggle state from localStorage
 *
 * @returns {boolean} Whether MCP tools are enabled
 */
export function getUseMcpTools() {
  const value = getLocal(STORAGE_KEYS.USE_MCP_TOOLS, 'false');
  return value === 'true';
}

/**
 * Set MCP tools toggle state in localStorage
 *
 * @param {boolean} enabled - Whether to enable MCP tools
 * @returns {boolean} Success status
 */
export function setUseMcpTools(enabled) {
  return setLocal(STORAGE_KEYS.USE_MCP_TOOLS, enabled ? 'true' : 'false');
}
