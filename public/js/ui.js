/**
 * UI Module
 *
 * Handles all DOM manipulation and UI updates
 * Manages messages, settings sidebar, theme toggling, and input handling
 */

import { escapeHtml, formatTime, generateId, scrollToElement } from './utils.js';
import { getTheme, setTheme, getSystemPrompt, setSystemPrompt, getAdvancedParams, setAdvancedParams, DEFAULT_ADVANCED_PARAMS, getShowTokenUsage, setShowTokenUsage, getCompressionSettings, setCompressionSettings, DEFAULT_COMPRESSION_SETTINGS, getLongTermMemorySettings, setLongTermMemorySettings, DEFAULT_MEMORY_SETTINGS } from './storage.js';
import { renderAIMessage } from './markdown.js';

/**
 * UI State
 */
export const state = {
  isStreaming: false,
  isSidebarOpen: false,
  isAdvancedParamsOpen: true,
  currentTheme: getTheme()
};

/**
 * DOM Elements cache
 */
let elements = {};

/**
 * Initialize UI elements cache
 */
export function initElements() {
  elements = {
    // Chat elements
    chatMessages: document.getElementById('chat-messages'),
    messageInput: document.getElementById('message-input'),
    sendButton: document.getElementById('send-button'),
    clearChatButton: document.getElementById('clear-chat'),
    typingIndicator: document.getElementById('typing-indicator'),
    modelSelect: document.getElementById('model-select'),
    modelDisplay: document.getElementById('model-display'),

    // Sidebar elements
    settingsSidebar: document.getElementById('settings-sidebar'),
    sidebarToggle: document.getElementById('sidebar-toggle'),
    sidebarClose: document.getElementById('sidebar-close'),
    sidebarOverlay: document.getElementById('sidebar-overlay'),
    mainContent: document.querySelector('.main-content'),

    // System prompt
    systemPromptInput: document.getElementById('system-prompt-input'),
    systemPromptCharCount: document.getElementById('system-prompt-char-count'),

    // Advanced parameters
    advancedToggle: document.getElementById('advanced-toggle'),
    advancedParams: document.getElementById('advanced-params'),
    temperatureInput: document.getElementById('temperature'),
    temperatureValue: document.getElementById('temperature-value'),
    topPInput: document.getElementById('top-p'),
    topPValue: document.getElementById('top-p-value'),
    topKInput: document.getElementById('top-k'),
    topKValue: document.getElementById('top-k-value'),
    maxTokensInput: document.getElementById('max-tokens'),
    maxTokensValue: document.getElementById('max-tokens-value'),
    resetSettingsButton: document.getElementById('reset-settings'),

    // Display options
    showTokenUsageToggle: document.getElementById('show-token-usage'),

    // Long-term memory
    enableMemoryToggle: document.getElementById('enable-memory'),
    memoryThresholdInput: document.getElementById('memory-threshold'),
    memoryThresholdValue: document.getElementById('memory-threshold-value'),
    memoryThresholdGroup: document.getElementById('memory-threshold-group'),
    memoryMessageCount: document.getElementById('memory-message-count'),
    memoryHasSummary: document.getElementById('memory-has-summary'),
    clearMemoryButton: document.getElementById('clear-memory'),
    memoryStats: document.getElementById('memory-stats'),

    // MCP Tools
    useMcpToolsToggle: document.getElementById('use-mcp-tools'),
    mcpStatusDot: document.getElementById('mcp-status-dot'),
    mcpStatusText: document.getElementById('mcp-status-text'),
    mcpRefreshButton: document.getElementById('mcp-refresh'),
    mcpRefreshIcon: document.getElementById('mcp-refresh-icon'),
    mcpToolsList: document.getElementById('mcp-tools-list'),

    // Theme
    themeToggle: document.getElementById('theme-toggle'),
    themeIcon: document.getElementById('theme-icon')
  };

  return elements;
}

/**
 * Add user message to chat
 *
 * @param {string} text - Message text
 */
export function addUserMessage(text) {
  const messageId = generateId('user-message');
  const timeString = formatTime();

  const messageElement = document.createElement('div');
  messageElement.className = 'message user-message fade-in';
  messageElement.id = messageId;

  messageElement.innerHTML = `
    <div class="message-content">
      <div class="message-sender">
        <i class="fas fa-user"></i>
        You
      </div>
      <div class="message-text">${escapeHtml(text)}</div>
      <div class="message-time">${timeString}</div>
    </div>
  `;

  elements.chatMessages.appendChild(messageElement);
  scrollToBottom();

  return messageId;
}

/**
 * Add AI message placeholder for streaming
 *
 * @returns {string} Message ID
 */
export function addAIMessagePlaceholder() {
  const messageId = generateId('ai-message');
  const timeString = formatTime();

  const messageElement = document.createElement('div');
  messageElement.className = 'message ai-message fade-in';
  messageElement.id = messageId;

  messageElement.innerHTML = `
    <div class="message-content">
      <div class="message-sender">
        <i class="fas fa-robot"></i>
        AI Assistant
      </div>
      <div class="message-text" id="${messageId}-text"></div>
      <div class="message-time">${timeString}</div>
    </div>
  `;

  elements.chatMessages.appendChild(messageElement);
  scrollToBottom();

  return messageId;
}

/**
 * Update AI message content
 *
 * @param {string} messageId - Message ID
 * @param {string} text - Message text
 * @param {boolean} final - Is this the final update
 */
export function updateAIMessage(messageId, text, final = false) {
  // Use markdown module for rendering
  renderAIMessage(messageId, text, final);
  scrollToBottom();
}

/**
 * Add system message (notifications)
 *
 * @param {string} text - Message text
 * @param {string} type - Message type ('info', 'success', 'warning', 'error')
 */
export function addSystemMessage(text, type = 'info') {
  const messageElement = document.createElement('div');
  messageElement.className = 'message ai-message fade-in';
  messageElement.style.opacity = '0.8';

  const iconMap = {
    info: 'fa-info-circle',
    success: 'fa-check-circle',
    warning: 'fa-exclamation-triangle',
    error: 'fa-times-circle'
  };

  const icon = iconMap[type] || iconMap.info;

  messageElement.innerHTML = `
    <div class="message-content">
      <div class="message-sender">
        <i class="fas ${icon}"></i>
        System
      </div>
      <div class="message-text">${escapeHtml(text)}</div>
      <div class="message-time">Just now</div>
    </div>
  `;

  elements.chatMessages.appendChild(messageElement);
  scrollToBottom();
}

/**
 * Clear all messages except welcome message
 */
export function clearAllMessages() {
  const messages = elements.chatMessages.querySelectorAll('.message');
  messages.forEach((message, index) => {
    if (index > 0) { // Keep first message (welcome)
      message.remove();
    }
  });
}

/**
 * Scroll chat to bottom
 */
export function scrollToBottom() {
  elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

/**
 * Show typing indicator
 */
export function showTypingIndicator() {
  if (elements.typingIndicator) {
    elements.typingIndicator.style.display = 'flex';
  }
}

/**
 * Hide typing indicator
 */
export function hideTypingIndicator() {
  if (elements.typingIndicator) {
    elements.typingIndicator.style.display = 'none';
  }
}

/**
 * Set input disabled state
 *
 * @param {boolean} disabled - Disabled state
 */
export function setInputDisabled(disabled) {
  elements.messageInput.disabled = disabled;
  elements.sendButton.disabled = disabled;

  if (disabled) {
    elements.sendButton.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>';
  } else {
    elements.sendButton.innerHTML = '<i class="fas fa-paper-plane"></i>';
  }

  state.isStreaming = disabled;
}

/**
 * Open settings sidebar
 */
export function openSidebar() {
  state.isSidebarOpen = true;
  elements.settingsSidebar.classList.remove('collapsed');
  elements.sidebarToggle.classList.add('active');
  elements.sidebarOverlay.classList.add('visible');

  // On larger screens, shift main content
  if (window.innerWidth >= 1024) {
    elements.mainContent.classList.add('sidebar-open');
  }

  // Load current settings
  loadSettingsToUI();
}

/**
 * Close settings sidebar
 */
export function closeSidebar() {
  state.isSidebarOpen = false;
  elements.settingsSidebar.classList.add('collapsed');
  elements.sidebarToggle.classList.remove('active');
  elements.sidebarOverlay.classList.remove('visible');
  elements.mainContent.classList.remove('sidebar-open');

  // Save settings when closing
  saveSettingsFromUI();
}

/**
 * Toggle settings sidebar
 */
export function toggleSidebar() {
  if (state.isSidebarOpen) {
    closeSidebar();
  } else {
    openSidebar();
  }
}

/**
 * Toggle advanced parameters section
 */
export function toggleAdvancedParams() {
  state.isAdvancedParamsOpen = !state.isAdvancedParamsOpen;

  if (state.isAdvancedParamsOpen) {
    elements.advancedParams.classList.remove('collapsed');
    elements.advancedToggle.classList.remove('collapsed');
  } else {
    elements.advancedParams.classList.add('collapsed');
    elements.advancedToggle.classList.add('collapsed');
  }
}

/**
 * Load settings from storage to UI
 */
export function loadSettingsToUI() {
  // Load system prompt
  const savedPrompt = getSystemPrompt();
  if (savedPrompt) {
    elements.systemPromptInput.value = savedPrompt;
  }
  updateCharCount();

  // Load advanced parameters
  const params = getAdvancedParams();

  elements.temperatureInput.value = params.temperature;
  elements.temperatureValue.textContent = params.temperature.toFixed(1);

  elements.topPInput.value = params.topP;
  elements.topPValue.textContent = params.topP.toFixed(2);

  elements.topKInput.value = params.topK;
  elements.topKValue.textContent = params.topK;

  elements.maxTokensInput.value = params.maxTokens;
  elements.maxTokensValue.textContent = params.maxTokens;
}

/**
 * Save settings from UI to storage
 */
export function saveSettingsFromUI() {
  // Save system prompt
  const prompt = elements.systemPromptInput.value.trim();
  if (prompt) {
    setSystemPrompt(prompt);
  }

  // Save advanced parameters
  const params = {
    temperature: parseFloat(elements.temperatureInput.value),
    topP: parseFloat(elements.topPInput.value),
    topK: parseInt(elements.topKInput.value),
    maxTokens: parseInt(elements.maxTokensInput.value)
  };
  setAdvancedParams(params);
}

/**
 * Reset all settings to defaults
 */
export function resetSettings() {
  // Reset system prompt
  elements.systemPromptInput.value = '';
  setSystemPrompt('');
  updateCharCount();

  // Reset advanced parameters
  setAdvancedParams(DEFAULT_ADVANCED_PARAMS);

  // Update UI
  elements.temperatureInput.value = DEFAULT_ADVANCED_PARAMS.temperature;
  elements.temperatureValue.textContent = DEFAULT_ADVANCED_PARAMS.temperature.toFixed(1);

  elements.topPInput.value = DEFAULT_ADVANCED_PARAMS.topP;
  elements.topPValue.textContent = DEFAULT_ADVANCED_PARAMS.topP.toFixed(2);

  elements.topKInput.value = DEFAULT_ADVANCED_PARAMS.topK;
  elements.topKValue.textContent = DEFAULT_ADVANCED_PARAMS.topK;

  elements.maxTokensInput.value = DEFAULT_ADVANCED_PARAMS.maxTokens;
  elements.maxTokensValue.textContent = DEFAULT_ADVANCED_PARAMS.maxTokens;

  // Reset compression settings
  resetCompressionSettings();

  addSystemMessage('Settings reset to defaults.', 'info');
}

/**
 * Update parameter display value
 *
 * @param {string} param - Parameter name
 * @param {number} value - Parameter value
 */
export function updateParamDisplay(param, value) {
  switch (param) {
    case 'temperature':
      elements.temperatureValue.textContent = parseFloat(value).toFixed(1);
      break;
    case 'topP':
      elements.topPValue.textContent = parseFloat(value).toFixed(2);
      break;
    case 'topK':
      elements.topKValue.textContent = parseInt(value);
      break;
    case 'maxTokens':
      elements.maxTokensValue.textContent = parseInt(value);
      break;
  }
}

/**
 * Update character count for system prompt
 */
export function updateCharCount() {
  const text = elements.systemPromptInput.value;
  const length = text.length;
  const maxLength = 10000;

  elements.systemPromptCharCount.textContent = `${length}/${maxLength}`;

  // Update color based on length
  elements.systemPromptCharCount.classList.remove('warning', 'error');
  if (length > maxLength * 0.8) {
    elements.systemPromptCharCount.classList.add('warning');
  }
  if (length > maxLength) {
    elements.systemPromptCharCount.classList.add('error');
  }
}

/**
 * Auto-resize textarea
 *
 * @param {HTMLTextAreaElement} textarea - Textarea element
 * @param {number} maxHeight - Maximum height in pixels
 */
export function autoResizeTextarea(textarea, maxHeight = 200) {
  if (!textarea) return;

  textarea.style.height = 'auto';
  textarea.style.height = Math.min(textarea.scrollHeight, maxHeight) + 'px';
}

/**
 * Toggle theme
 */
export function toggleTheme() {
  state.currentTheme = state.currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', state.currentTheme);
  setTheme(state.currentTheme);
  updateThemeIcon();

  console.log(`Theme changed to: ${state.currentTheme}`);
}

/**
 * Update theme icon
 */
export function updateThemeIcon() {
  if (state.currentTheme === 'dark') {
    elements.themeIcon.className = 'fas fa-sun';
    elements.themeToggle.title = 'Switch to light theme';
  } else {
    elements.themeIcon.className = 'fas fa-moon';
    elements.themeToggle.title = 'Switch to dark theme';
  }
}

/**
 * Populate model selector
 *
 * @param {Array} models - Array of model objects
 */
export function populateModelSelector(models) {
  elements.modelSelect.innerHTML = '<option value="">Using default model</option>';

  models.forEach(model => {
    const option = document.createElement('option');
    option.value = model.id;
    option.textContent = model.displayText || model.name;
    elements.modelSelect.appendChild(option);
  });
}

/**
 * Update model display
 *
 * @param {string} modelName - Model name to display
 */
export function updateModelDisplay(modelName) {
  if (modelName) {
    elements.modelDisplay.textContent = `Model: ${modelName}`;
  } else {
    elements.modelDisplay.textContent = 'Model: Loading...';
  }
}

/**
 * Get current input value
 *
 * @returns {string} Input text
 */
export function getInputValue() {
  return elements.messageInput.value.trim();
}

/**
 * Clear input
 */
export function clearInput() {
  elements.messageInput.value = '';
  elements.messageInput.style.height = 'auto';
}

/**
 * Focus input
 */
export function focusInput() {
  elements.messageInput.focus();
}

/**
 * Get selected model
 *
 * @returns {string|null} Selected model ID or null
 */
export function getSelectedModel() {
  return elements.modelSelect.value || null;
}

/**
 * Get system prompt from input
 *
 * @returns {string|null} System prompt or null
 */
export function getSystemPromptValue() {
  return elements.systemPromptInput.value.trim() || null;
}

/**
 * Set system prompt input value
 *
 * @param {string} prompt - System prompt
 */
export function setSystemPromptValue(prompt) {
  elements.systemPromptInput.value = prompt;
  updateCharCount();
}

/**
 * Get advanced parameters from UI
 *
 * @returns {Object} Advanced parameters
 */
export function getAdvancedParamsFromUI() {
  return {
    temperature: parseFloat(elements.temperatureInput.value),
    topP: parseFloat(elements.topPInput.value),
    topK: parseInt(elements.topKInput.value),
    maxTokens: parseInt(elements.maxTokensInput.value)
  };
}

/**
 * Load token usage toggle state from storage
 */
export function loadShowTokenUsageToggle() {
  const showTokenUsage = getShowTokenUsage();
  if (elements.showTokenUsageToggle) {
    elements.showTokenUsageToggle.checked = showTokenUsage;
  }
}

/**
 * Save token usage toggle state to storage
 */
export function saveShowTokenUsageToggle() {
  if (elements.showTokenUsageToggle) {
    setShowTokenUsage(elements.showTokenUsageToggle.checked);
  }
}

/**
 * Check if token usage should be displayed
 *
 * @returns {boolean} Whether to show token usage
 */
export function shouldShowTokenUsage() {
  return getShowTokenUsage();
}

/**
 * Add token usage info to a message
 *
 * @param {string} messageId - Message ID
 * @param {Object} usage - Usage data object
 */
export function addTokenUsageToMessage(messageId, usage) {
  if (!shouldShowTokenUsage() || !usage) {
    return;
  }

  const messageElement = document.getElementById(messageId);
  if (!messageElement) {
    return;
  }

  const messageContent = messageElement.querySelector('.message-content');
  if (!messageContent) {
    return;
  }

  // Remove existing token info if any
  const existingInfo = messageContent.querySelector('.token-usage-info');
  if (existingInfo) {
    existingInfo.remove();
  }

  // Create token usage info element
  const tokenInfo = document.createElement('div');
  tokenInfo.className = 'token-usage-info';

  const estimatedLabel = usage.estimated ? ' <span class="estimated">(est.)</span>' : '';
  const costDisplay = usage.totalCost === 0 ? 'Free' : `$${usage.totalCost.toFixed(6)}`;

  tokenInfo.innerHTML = `
    <i class="fas fa-chart-bar"></i>
    <span class="tokens">${usage.totalTokens} tokens${estimatedLabel}</span>
    <span class="separator">|</span>
    <span class="cost">${costDisplay}</span>
  `;

  // Insert before the message time
  const messageTime = messageContent.querySelector('.message-time');
  if (messageTime) {
    messageContent.insertBefore(tokenInfo, messageTime);
  } else {
    messageContent.appendChild(tokenInfo);
  }
}

/**
 * Load compression settings from storage to UI
 */
export function loadCompressionSettings() {
  const settings = getCompressionSettings();

  if (elements.enableCompressionToggle) {
    elements.enableCompressionToggle.checked = settings.enabled;
  }

  if (elements.compressionThresholdInput) {
    elements.compressionThresholdInput.value = settings.threshold;
  }

  if (elements.compressionThresholdValue) {
    elements.compressionThresholdValue.textContent = settings.threshold;
  }

  // Update visibility of threshold group based on enabled state
  updateCompressionThresholdVisibility(settings.enabled);
}

/**
 * Save compression settings from UI to storage
 */
export function saveCompressionSettings() {
  const settings = {
    enabled: elements.enableCompressionToggle?.checked || false,
    threshold: parseInt(elements.compressionThresholdInput?.value) || 10
  };
  setCompressionSettings(settings);
}

/**
 * Update compression threshold display value
 *
 * @param {number} value - Threshold value
 */
export function updateCompressionThresholdDisplay(value) {
  if (elements.compressionThresholdValue) {
    elements.compressionThresholdValue.textContent = parseInt(value);
  }
}

/**
 * Update visibility of compression threshold group
 *
 * @param {boolean} enabled - Whether compression is enabled
 */
export function updateCompressionThresholdVisibility(enabled) {
  if (elements.compressionThresholdGroup) {
    elements.compressionThresholdGroup.style.opacity = enabled ? '1' : '0.5';
    elements.compressionThresholdGroup.style.pointerEvents = enabled ? 'auto' : 'none';
  }
}

/**
 * Get current compression settings from UI
 *
 * @returns {Object} Compression settings
 */
export function getCompressionSettingsFromUI() {
  return {
    enabled: elements.enableCompressionToggle?.checked || false,
    threshold: parseInt(elements.compressionThresholdInput?.value) || 10
  };
}

/**
 * Reset compression settings to defaults
 */
export function resetCompressionSettings() {
  setCompressionSettings(DEFAULT_COMPRESSION_SETTINGS);

  if (elements.enableCompressionToggle) {
    elements.enableCompressionToggle.checked = DEFAULT_COMPRESSION_SETTINGS.enabled;
  }

  if (elements.compressionThresholdInput) {
    elements.compressionThresholdInput.value = DEFAULT_COMPRESSION_SETTINGS.threshold;
  }

  if (elements.compressionThresholdValue) {
    elements.compressionThresholdValue.textContent = DEFAULT_COMPRESSION_SETTINGS.threshold;
  }

  updateCompressionThresholdVisibility(DEFAULT_COMPRESSION_SETTINGS.enabled);
}

/**
 * Load memory settings to UI (from local cache)
 *
 * @param {Object} serverSettings - Settings from server (optional)
 */
export function loadMemorySettingsToUI(serverSettings = null) {
  const settings = serverSettings || getLongTermMemorySettings();

  if (elements.enableMemoryToggle) {
    elements.enableMemoryToggle.checked = settings.isMemoryEnabled !== false;
  }

  if (elements.memoryThresholdInput) {
    elements.memoryThresholdInput.value = settings.compressionThreshold || 10;
  }

  if (elements.memoryThresholdValue) {
    elements.memoryThresholdValue.textContent = settings.compressionThreshold || 10;
  }

  // Update visibility of threshold group based on enabled state
  updateMemoryThresholdVisibility(settings.isMemoryEnabled !== false);
}

/**
 * Update memory threshold display value
 *
 * @param {number} value - Threshold value
 */
export function updateMemoryThresholdDisplay(value) {
  if (elements.memoryThresholdValue) {
    elements.memoryThresholdValue.textContent = parseInt(value);
  }
}

/**
 * Update visibility of memory threshold group
 *
 * @param {boolean} enabled - Whether memory is enabled
 */
export function updateMemoryThresholdVisibility(enabled) {
  if (elements.memoryThresholdGroup) {
    elements.memoryThresholdGroup.style.opacity = enabled ? '1' : '0.5';
    elements.memoryThresholdGroup.style.pointerEvents = enabled ? 'auto' : 'none';
  }

  if (elements.memoryStats) {
    elements.memoryStats.style.opacity = enabled ? '1' : '0.5';
  }

  if (elements.clearMemoryButton) {
    elements.clearMemoryButton.disabled = !enabled;
  }
}

/**
 * Update memory stats display
 *
 * @param {Object} stats - Stats object with activeMessages and hasSummary
 */
export function updateMemoryStats(stats) {
  if (elements.memoryMessageCount) {
    elements.memoryMessageCount.textContent = stats?.activeMessages || 0;
  }

  if (elements.memoryHasSummary) {
    elements.memoryHasSummary.textContent = stats?.hasSummary ? 'Yes' : 'No';
  }
}

/**
 * Get memory settings from UI
 *
 * @returns {Object} Memory settings
 */
export function getMemorySettingsFromUI() {
  return {
    isMemoryEnabled: elements.enableMemoryToggle?.checked !== false,
    compressionThreshold: parseInt(elements.memoryThresholdInput?.value) || 10
  };
}

/**
 * Set clear memory button loading state
 *
 * @param {boolean} loading - Loading state
 */
export function setClearMemoryLoading(loading) {
  if (elements.clearMemoryButton) {
    if (loading) {
      elements.clearMemoryButton.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Clearing...';
      elements.clearMemoryButton.disabled = true;
    } else {
      elements.clearMemoryButton.innerHTML = '<i class="fas fa-trash-alt"></i> Clear Persistent History';
      elements.clearMemoryButton.disabled = false;
    }
  }
}

/**
 * Display restored messages from server in the chat
 *
 * @param {Array} messages - Array of message objects from server
 * @param {string} contextSummary - Context summary if available
 */
export function displayRestoredMessages(messages, contextSummary = null) {
  if (!messages || messages.length === 0) {
    return;
  }

  // Add a system message indicating restored context
  if (contextSummary) {
    addSystemMessage('Previous conversation context restored.', 'info');
  }

  // Display each message
  messages.forEach(msg => {
    if (msg.role === 'user') {
      addUserMessage(msg.content);
    } else if (msg.role === 'assistant') {
      const messageId = addAIMessagePlaceholder();
      updateAIMessage(messageId, msg.content, true);
    }
  });
}

/**
 * Fetch MCP tools and update the Connected Tools UI
 */
export async function updateMCPStatus() {
  if (!elements.mcpStatusDot) return;

  // Show loading state
  elements.mcpRefreshButton?.classList.add('loading');
  elements.mcpStatusText.textContent = 'Connecting...';
  elements.mcpStatusDot.className = 'mcp-status-dot disconnected';

  try {
    const response = await fetch('/api/mcp/tools', { credentials: 'include' });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const data = await response.json();
    const tools = data.data || [];

    if (tools.length > 0) {
      elements.mcpStatusDot.className = 'mcp-status-dot connected';
      elements.mcpStatusText.textContent = 'Connected';

      // Render tool list using DOMPurify for descriptions
      let html = '';
      tools.forEach(tool => {
        const name = escapeHtml(tool.name || 'Unknown');
        const rawDesc = tool.description || '';
        // Sanitize description with DOMPurify (loaded globally)
        const desc = typeof DOMPurify !== 'undefined'
          ? DOMPurify.sanitize(rawDesc, { ALLOWED_TAGS: [] })
          : escapeHtml(rawDesc);

        html += `<div class="mcp-tool-item">
          <div class="mcp-tool-name"><i class="fas fa-wrench"></i> ${name}</div>
          ${desc ? `<div class="mcp-tool-desc">${desc}</div>` : ''}
        </div>`;
      });
      html += `<div class="mcp-tools-count">${tools.length} tool${tools.length !== 1 ? 's' : ''} available</div>`;
      elements.mcpToolsList.innerHTML = html;
    } else {
      elements.mcpStatusDot.className = 'mcp-status-dot disconnected';
      elements.mcpStatusText.textContent = 'No Tools Available';
      elements.mcpToolsList.innerHTML = '<div class="mcp-tools-empty">Server connected but no tools found.</div>';
    }
  } catch (error) {
    console.error('[MCP] Failed to fetch tools:', error);
    elements.mcpStatusDot.className = 'mcp-status-dot error';
    elements.mcpStatusText.textContent = 'Disconnected';
    elements.mcpToolsList.innerHTML = '<div class="mcp-tools-empty">Could not reach MCP server.</div>';
  } finally {
    elements.mcpRefreshButton?.classList.remove('loading');
  }
}

export { elements };
