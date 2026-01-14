/**
 * UI Module
 *
 * Handles all DOM manipulation and UI updates
 * Manages messages, settings panel, theme toggling, and input handling
 */

import { escapeHtml, formatTime, generateId, scrollToElement } from './utils.js';
import { getTheme, setTheme, getSystemPrompt, setSystemPrompt } from './storage.js';
import { renderAIMessage } from './markdown.js';

/**
 * UI State
 */
export const state = {
  isStreaming: false,
  isSettingsOpen: false,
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
    chatMessages: document.getElementById('chat-messages'),
    messageInput: document.getElementById('message-input'),
    sendButton: document.getElementById('send-button'),
    clearChatButton: document.getElementById('clear-chat'),
    typingIndicator: document.getElementById('typing-indicator'),
    modelSelect: document.getElementById('model-select'),
    modelDisplay: document.getElementById('model-display'),
    settingsToggle: document.getElementById('settings-toggle'),
    settingsPanel: document.getElementById('settings-panel'),
    closeSettingsButton: document.getElementById('close-settings'),
    saveSettingsButton: document.getElementById('save-settings'),
    resetPromptButton: document.getElementById('reset-prompt'),
    systemPromptInput: document.getElementById('system-prompt-input'),
    systemPromptCharCount: document.getElementById('system-prompt-char-count'),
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
 * Toggle settings panel
 */
export function toggleSettings() {
  state.isSettingsOpen = !state.isSettingsOpen;

  if (state.isSettingsOpen) {
    elements.settingsPanel.classList.remove('hidden');
    elements.settingsToggle.classList.add('active');

    // Load current system prompt
    const savedPrompt = getSystemPrompt();
    if (savedPrompt) {
      elements.systemPromptInput.value = savedPrompt;
    }

    updateCharCount();
    autoResizeTextarea(elements.systemPromptInput);
  } else {
    elements.settingsPanel.classList.add('hidden');
    elements.settingsToggle.classList.remove('active');
  }
}

/**
 * Close settings panel
 */
export function closeSettings() {
  state.isSettingsOpen = false;
  elements.settingsPanel.classList.add('hidden');
  elements.settingsToggle.classList.remove('active');
}

/**
 * Update character count for system prompt
 */
export function updateCharCount() {
  const text = elements.systemPromptInput.value;
  const length = text.length;
  const maxLength = 1000;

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
  autoResizeTextarea(elements.systemPromptInput);
}

export { elements };
