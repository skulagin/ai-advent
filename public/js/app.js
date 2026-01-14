/**
 * Main Application Module
 *
 * Coordinates all modules and handles application lifecycle
 * Entry point for the chatbot application
 */

import * as ui from './ui.js';
import * as api from './api.js';
import {
  getSystemPrompt,
  setSystemPrompt,
  getConversationHistory,
  setConversationHistory,
  addToConversationHistory,
  clearConversationHistory
} from './storage.js';
import { debounce } from './utils.js';

/**
 * Application state
 */
const appState = {
  currentAbortController: null,
  DEFAULT_SYSTEM_PROMPT: "You are a helpful AI assistant. Provide clear, concise, and accurate responses."
};

/**
 * Initialize application
 */
export async function init() {
  console.log('Initializing Simple Chatbot...');

  // Initialize UI elements
  ui.initElements();

  // Set up event listeners
  setupEventListeners();

  // Initialize theme
  ui.updateThemeIcon();

  // Load available models
  await loadModels();

  // Initialize system prompt
  initializeSystemPrompt();

  // Focus input
  ui.focusInput();

  console.log('Simple Chatbot initialized successfully');
}

/**
 * Set up all event listeners
 */
function setupEventListeners() {
  const elements = ui.elements;

  // Auto-resize message input
  elements.messageInput.addEventListener('input', function() {
    ui.autoResizeTextarea(this, 150);
  });

  // Handle Enter to submit, Shift+Enter for new line
  elements.messageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!ui.state.isStreaming) {
        handleSendMessage();
      }
    }
  });

  // Form submission
  const chatForm = document.getElementById('chat-form');
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    handleSendMessage();
  });

  // Clear chat button
  elements.clearChatButton.addEventListener('click', handleClearChat);

  // Settings toggle
  elements.settingsToggle.addEventListener('click', ui.toggleSettings);
  elements.closeSettingsButton.addEventListener('click', ui.closeSettings);
  elements.saveSettingsButton.addEventListener('click', handleSaveSettings);
  elements.resetPromptButton.addEventListener('click', handleResetPrompt);

  // System prompt input
  elements.systemPromptInput.addEventListener('input', ui.updateCharCount);
  elements.systemPromptInput.addEventListener('input', debounce(() => {
    ui.autoResizeTextarea(elements.systemPromptInput, 200);
  }, 100));

  // Theme toggle
  elements.themeToggle.addEventListener('click', ui.toggleTheme);
}

/**
 * Handle sending a message
 */
async function handleSendMessage() {
  const message = ui.getInputValue();

  if (!message || ui.state.isStreaming) {
    return;
  }

  // Add user message to UI
  ui.addUserMessage(message);
  ui.clearInput();

  // Add user message to conversation history
  addToConversationHistory('user', message);

  // Show typing indicator
  ui.showTypingIndicator();

  // Disable input
  ui.setInputDisabled(true);

  // Create AI message placeholder
  const aiMessageId = ui.addAIMessagePlaceholder();

  // Create abort controller for this request
  appState.currentAbortController = new AbortController();

  try {
    // Get current settings
    const systemPrompt = getSystemPrompt() || appState.DEFAULT_SYSTEM_PROMPT;
    const model = ui.getSelectedModel();

    // Get full conversation history
    const conversationHistory = getConversationHistory();

    // Send full conversation with streaming
    let accumulatedText = '';

    await api.sendChatMessage(
      conversationHistory,
      systemPrompt,
      model,
      (chunk, fullText) => {
        // Update UI with each chunk
        accumulatedText = fullText;
        ui.updateAIMessage(aiMessageId, fullText, false);
      },
      appState.currentAbortController.signal
    );

    // Final update with markdown rendering
    ui.updateAIMessage(aiMessageId, accumulatedText, true);

    // Add AI response to conversation history
    addToConversationHistory('assistant', accumulatedText);

  } catch (error) {
    if (error.name === 'AbortError') {
      ui.addSystemMessage('Request was cancelled.', 'info');
      // Remove the last user message from history since it was cancelled
      const history = getConversationHistory();
      if (history.length > 0 && history[history.length - 1].role === 'user') {
        history.pop();
        setConversationHistory(history);
      }
    } else {
      console.error('Error sending message:', error);
      ui.updateAIMessage(
        aiMessageId,
        `Error: ${error.message}`,
        true
      );
      // Don't add error to conversation history - allow user to retry
      // Remove the last user message since request failed
      const history = getConversationHistory();
      if (history.length > 0 && history[history.length - 1].role === 'user') {
        history.pop();
        setConversationHistory(history);
      }
    }
  } finally {
    // Cleanup
    ui.hideTypingIndicator();
    ui.setInputDisabled(false);
    ui.focusInput();
    appState.currentAbortController = null;
  }
}

/**
 * Handle clear chat
 */
function handleClearChat() {
  if (confirm('Are you sure you want to clear all messages?')) {
    // Clear UI
    ui.clearAllMessages();

    // Clear conversation history
    clearConversationHistory();

    ui.addSystemMessage('Chat cleared. Start a new conversation!', 'success');
    console.log('Conversation history cleared');
  }
}

/**
 * Handle save settings
 */
function handleSaveSettings() {
  const newPrompt = ui.getSystemPromptValue();

  if (newPrompt) {
    setSystemPrompt(newPrompt);
    ui.addSystemMessage('System prompt updated.', 'success');
  } else {
    setSystemPrompt(appState.DEFAULT_SYSTEM_PROMPT);
    ui.addSystemMessage('System prompt reset to default.', 'success');
  }

  ui.closeSettings();
}

/**
 * Handle reset prompt
 */
function handleResetPrompt() {
  ui.setSystemPromptValue(appState.DEFAULT_SYSTEM_PROMPT);
  setSystemPrompt(appState.DEFAULT_SYSTEM_PROMPT);
  ui.addSystemMessage('System prompt reset to default.', 'info');
}

/**
 * Load available models from API
 */
async function loadModels() {
  try {
    // Try to load popular models first (faster, curated list)
    let models = await api.fetchPopularModels();

    if (!models || models.length === 0) {
      // Fallback to all models
      models = await api.fetchModels();
    }

    // Format models for display
    const formattedModels = models
      .map(api.formatModelForDisplay)
      .filter(m => m !== null);

    // Populate model selector
    ui.populateModelSelector(formattedModels);

    // Update model display with first model name
    if (formattedModels.length > 0) {
      ui.updateModelDisplay(formattedModels[0].name);
    } else {
      ui.updateModelDisplay('Default (gemini-2.0-flash)');
    }

    console.log(`Loaded ${formattedModels.length} models`);
  } catch (error) {
    console.error('Failed to load models:', error);
    ui.updateModelDisplay('Default (gemini-2.0-flash)');
  }
}

/**
 * Initialize system prompt
 */
function initializeSystemPrompt() {
  const savedPrompt = getSystemPrompt();

  if (!savedPrompt) {
    // Set default if no saved prompt
    setSystemPrompt(appState.DEFAULT_SYSTEM_PROMPT);
  }

  console.log(`System prompt loaded: ${(savedPrompt || appState.DEFAULT_SYSTEM_PROMPT).substring(0, 50)}...`);
}

/**
 * Export chat history
 *
 * @param {string} format - Export format ('json', 'txt', 'md')
 */
export function exportChatHistory(format = 'txt') {
  const messages = ui.elements.chatMessages.querySelectorAll('.message');
  let content = '';
  let filename = `chat-export-${new Date().toISOString().split('T')[0]}`;

  switch (format) {
    case 'json':
      const chatData = Array.from(messages).map(msg => ({
        sender: msg.querySelector('.message-sender')?.textContent.trim(),
        text: msg.querySelector('.message-text')?.textContent.trim(),
        time: msg.querySelector('.message-time')?.textContent.trim()
      }));
      content = JSON.stringify(chatData, null, 2);
      filename += '.json';
      break;

    case 'md':
      content = '# Chat Export\n\n';
      messages.forEach(msg => {
        const sender = msg.querySelector('.message-sender')?.textContent.trim();
        const text = msg.querySelector('.message-text')?.textContent.trim();
        const time = msg.querySelector('.message-time')?.textContent.trim();
        content += `## ${sender} (${time})\n\n${text}\n\n---\n\n`;
      });
      filename += '.md';
      break;

    case 'txt':
    default:
      messages.forEach(msg => {
        const sender = msg.querySelector('.message-sender')?.textContent.trim();
        const text = msg.querySelector('.message-text')?.textContent.trim();
        const time = msg.querySelector('.message-time')?.textContent.trim();
        content += `[${time}] ${sender}:\n${text}\n\n`;
      });
      filename += '.txt';
      break;
  }

  // Download file
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  ui.addSystemMessage(`Chat exported as ${filename}`, 'success');
}

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Export for global access if needed
window.chatApp = {
  exportChatHistory,
  state: ui.state
};
