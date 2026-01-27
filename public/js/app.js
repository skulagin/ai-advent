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
  clearConversationHistory,
  getAdvancedParams,
  setAdvancedParams,
  getLongTermMemorySettings,
  setLongTermMemorySettings,
  getUseMcpTools,
  setUseMcpTools
} from './storage.js';
import { debounce } from './utils.js';

/**
 * Application state
 */
const appState = {
  currentAbortController: null,
  DEFAULT_SYSTEM_PROMPT: "You are a helpful AI assistant. Provide clear, concise, and accurate responses.",
  memorySettings: null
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

  // Load settings to UI
  ui.loadSettingsToUI();

  // Load token usage toggle state
  ui.loadShowTokenUsageToggle();

  // Load long-term memory settings and restore history
  await initializeMemory();

  // Load MCP tools status
  ui.updateMCPStatus();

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

  // Sidebar toggle
  elements.sidebarToggle.addEventListener('click', ui.toggleSidebar);
  elements.sidebarClose.addEventListener('click', ui.closeSidebar);
  elements.sidebarOverlay.addEventListener('click', ui.closeSidebar);

  // Advanced parameters toggle
  elements.advancedToggle.addEventListener('click', ui.toggleAdvancedParams);

  // System prompt input
  elements.systemPromptInput.addEventListener('input', ui.updateCharCount);
  elements.systemPromptInput.addEventListener('change', () => {
    const prompt = elements.systemPromptInput.value.trim();
    setSystemPrompt(prompt);
  });

  // Advanced parameter inputs - update display and save on change
  elements.temperatureInput.addEventListener('input', (e) => {
    ui.updateParamDisplay('temperature', e.target.value);
  });
  elements.temperatureInput.addEventListener('change', saveAdvancedParams);

  elements.topPInput.addEventListener('input', (e) => {
    ui.updateParamDisplay('topP', e.target.value);
  });
  elements.topPInput.addEventListener('change', saveAdvancedParams);

  elements.topKInput.addEventListener('input', (e) => {
    ui.updateParamDisplay('topK', e.target.value);
  });
  elements.topKInput.addEventListener('change', saveAdvancedParams);

  elements.maxTokensInput.addEventListener('input', (e) => {
    ui.updateParamDisplay('maxTokens', e.target.value);
  });
  elements.maxTokensInput.addEventListener('change', saveAdvancedParams);

  // Reset settings button
  elements.resetSettingsButton.addEventListener('click', ui.resetSettings);

  // Token usage toggle
  if (elements.showTokenUsageToggle) {
    elements.showTokenUsageToggle.addEventListener('change', ui.saveShowTokenUsageToggle);
  }

  // Long-term memory settings
  if (elements.enableMemoryToggle) {
    elements.enableMemoryToggle.addEventListener('change', handleMemoryToggle);
  }

  if (elements.memoryThresholdInput) {
    elements.memoryThresholdInput.addEventListener('input', (e) => {
      ui.updateMemoryThresholdDisplay(e.target.value);
    });
    elements.memoryThresholdInput.addEventListener('change', handleMemoryThresholdChange);
  }

  if (elements.clearMemoryButton) {
    elements.clearMemoryButton.addEventListener('click', handleClearMemory);
  }

  // MCP tools toggle
  if (elements.useMcpToolsToggle) {
    elements.useMcpToolsToggle.checked = getUseMcpTools();
    elements.useMcpToolsToggle.addEventListener('change', () => {
      setUseMcpTools(elements.useMcpToolsToggle.checked);
      console.log(`MCP tools ${elements.useMcpToolsToggle.checked ? 'enabled' : 'disabled'}`);
    });
  }

  // MCP refresh button
  if (elements.mcpRefreshButton) {
    elements.mcpRefreshButton.addEventListener('click', () => {
      ui.updateMCPStatus();
    });
  }

  // Theme toggle
  elements.themeToggle.addEventListener('click', ui.toggleTheme);

  // Handle window resize for sidebar
  window.addEventListener('resize', debounce(() => {
    if (ui.state.isSidebarOpen && window.innerWidth < 1024) {
      // On mobile, sidebar overlays instead of pushing content
      elements.mainContent.classList.remove('sidebar-open');
    } else if (ui.state.isSidebarOpen && window.innerWidth >= 1024) {
      elements.mainContent.classList.add('sidebar-open');
    }
  }, 100));
}

/**
 * Save advanced parameters from UI
 */
function saveAdvancedParams() {
  const params = ui.getAdvancedParamsFromUI();
  setAdvancedParams(params);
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
    const advancedParams = getAdvancedParams();
    const useMcpTools = getUseMcpTools();

    // Get full conversation history
    const conversationHistory = getConversationHistory();

    // Send full conversation with streaming
    let accumulatedText = '';
    let usageData = null;

    await api.sendChatMessage(
      conversationHistory,
      systemPrompt,
      model,
      advancedParams,
      (chunk, fullText) => {
        // Update UI with each chunk
        accumulatedText = fullText;
        ui.updateAIMessage(aiMessageId, fullText, false);
      },
      appState.currentAbortController.signal,
      (usage) => {
        // Store usage data for display after final render
        usageData = usage;
      },
      useMcpTools
    );

    // Final update with markdown rendering
    ui.updateAIMessage(aiMessageId, accumulatedText, true);

    // Display token usage if available and enabled
    if (usageData) {
      ui.addTokenUsageToMessage(aiMessageId, usageData);
    }

    // Add AI response to conversation history (local session)
    addToConversationHistory('assistant', accumulatedText);

    // Refresh memory stats in background
    refreshMemoryStats();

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
 * Initialize long-term memory
 * Loads settings from server and restores conversation history
 */
async function initializeMemory() {
  try {
    // Get memory settings from server
    const settings = await api.getMemorySettings();

    if (settings) {
      appState.memorySettings = settings;
      ui.loadMemorySettingsToUI(settings);
      setLongTermMemorySettings(settings);

      // If memory is enabled, restore conversation history
      if (settings.isMemoryEnabled) {
        const history = await api.getConversationHistoryFromServer();

        if (history && history.messages && history.messages.length > 0) {
          ui.displayRestoredMessages(history.messages, history.contextSummary);

          // Also populate local session storage
          history.messages.forEach(msg => {
            addToConversationHistory(msg.role, msg.content);
          });

          console.log(`Restored ${history.messages.length} messages from server`);
        }

        // Update memory stats
        refreshMemoryStats();
      }
    } else {
      // Fallback to local settings
      ui.loadMemorySettingsToUI();
    }
  } catch (error) {
    console.error('Error initializing memory:', error);
    ui.loadMemorySettingsToUI();
  }
}

/**
 * Refresh memory stats from server
 */
async function refreshMemoryStats() {
  try {
    const stats = await api.getMemoryStats();
    if (stats) {
      ui.updateMemoryStats(stats);
    }
  } catch (error) {
    console.error('Error refreshing memory stats:', error);
  }
}

/**
 * Handle memory toggle change
 */
async function handleMemoryToggle() {
  const elements = ui.elements;
  const enabled = elements.enableMemoryToggle?.checked !== false;

  ui.updateMemoryThresholdVisibility(enabled);

  try {
    const result = await api.updateMemorySettings({ isMemoryEnabled: enabled });
    if (result) {
      appState.memorySettings = result;
      setLongTermMemorySettings(result);
      console.log(`Memory ${enabled ? 'enabled' : 'disabled'}`);

      if (enabled) {
        refreshMemoryStats();
      }
    }
  } catch (error) {
    console.error('Error updating memory settings:', error);
    // Revert UI on error
    if (elements.enableMemoryToggle) {
      elements.enableMemoryToggle.checked = !enabled;
    }
    ui.updateMemoryThresholdVisibility(!enabled);
  }
}

/**
 * Handle memory threshold change
 */
async function handleMemoryThresholdChange() {
  const elements = ui.elements;
  const threshold = parseInt(elements.memoryThresholdInput?.value) || 10;

  try {
    const result = await api.updateMemorySettings({ compressionThreshold: threshold });
    if (result) {
      appState.memorySettings = result;
      setLongTermMemorySettings(result);
      console.log(`Compression threshold set to ${threshold}`);
    }
  } catch (error) {
    console.error('Error updating compression threshold:', error);
  }
}

/**
 * Handle clear memory button
 */
async function handleClearMemory() {
  if (!confirm('Are you sure you want to clear all persistent history? This cannot be undone.')) {
    return;
  }

  ui.setClearMemoryLoading(true);

  try {
    const success = await api.clearServerHistory();

    if (success) {
      // Also clear local session
      clearConversationHistory();
      ui.clearAllMessages();

      // Refresh stats
      ui.updateMemoryStats({ activeMessages: 0, hasSummary: false });

      ui.addSystemMessage('Persistent history cleared. Start a new conversation!', 'success');
      console.log('Memory cleared successfully');
    } else {
      ui.addSystemMessage('Failed to clear history. Please try again.', 'error');
    }
  } catch (error) {
    console.error('Error clearing memory:', error);
    ui.addSystemMessage('Error clearing history. Please try again.', 'error');
  } finally {
    ui.setClearMemoryLoading(false);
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
      ui.updateModelDisplay('Default (DeepSeek R1)');
    }

    console.log(`Loaded ${formattedModels.length} models`);
  } catch (error) {
    console.error('Failed to load models:', error);
    ui.updateModelDisplay('Default (DeepSeek R1)');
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
