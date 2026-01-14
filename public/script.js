/**
 * Simple Chatbot Frontend JavaScript
 * Handles chat UI, API calls, and streaming responses
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chatForm = document.getElementById('chat-form');
    const messageInput = document.getElementById('message-input');
    const sendButton = document.getElementById('send-button');
    const chatMessages = document.getElementById('chat-messages');
    const clearChatButton = document.getElementById('clear-chat');
    const typingIndicator = document.getElementById('typing-indicator');
    const modelSelect = document.getElementById('model-select');
    const modelDisplay = document.getElementById('model-display');
    const settingsToggle = document.getElementById('settings-toggle');
    const settingsPanel = document.getElementById('settings-panel');
    const closeSettingsButton = document.getElementById('close-settings');
    const saveSettingsButton = document.getElementById('save-settings');
    const resetPromptButton = document.getElementById('reset-prompt');
    const systemPromptInput = document.getElementById('system-prompt-input');
    const systemPromptCharCount = document.getElementById('system-prompt-char-count');
    const themeToggle = document.getElementById('theme-toggle');
    const themeIcon = document.getElementById('theme-icon');

    // State
    let isStreaming = false;
    let currentAbortController = null;
    let isSettingsOpen = false;
    const DEFAULT_SYSTEM_PROMPT = "You are a helpful AI assistant. Provide clear, concise, and accurate responses.";
    let currentSystemPrompt = DEFAULT_SYSTEM_PROMPT;
    let currentTheme = localStorage.getItem('chatbot-theme') || 'light';

    // Auto-resize textarea
    messageInput.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 150) + 'px';
    });

    // Handle Enter to submit, Shift+Enter for new line
    messageInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            if (!isStreaming) {
                chatForm.requestSubmit();
            }
        }
    });

    // Form submission handler
    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const message = messageInput.value.trim();
        if (!message || isStreaming) return;

        // Add user message to chat
        addMessage('user', message);
        messageInput.value = '';
        messageInput.style.height = 'auto';

        // Show typing indicator
        showTypingIndicator();

        // Disable input while streaming
        setInputDisabled(true);

        // Create AI message placeholder
        const aiMessageId = addAIMessagePlaceholder();

        // Send to API
        await sendToAPI(message, aiMessageId);
    });

    // Clear chat button
    clearChatButton.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all messages?')) {
            // Keep only the welcome message
            const messages = chatMessages.querySelectorAll('.message');
            messages.forEach((message, index) => {
                if (index > 0) { // Keep first message (welcome)
                    message.remove();
                }
            });

            // Show confirmation
            addSystemMessage('Chat cleared. Start a new conversation!');
        }
    });

    // Settings toggle button
    settingsToggle.addEventListener('click', toggleSettings);

    // Close settings button
    closeSettingsButton.addEventListener('click', closeSettings);

    // Save settings button
    saveSettingsButton.addEventListener('click', saveSettings);

    // Reset prompt button
    resetPromptButton.addEventListener('click', resetSystemPrompt);

    // System prompt input event listeners
    systemPromptInput.addEventListener('input', updateCharCount);
    systemPromptInput.addEventListener('input', autoResizeTextarea);

    // Theme toggle event listener
    themeToggle.addEventListener('click', toggleTheme);

    // Load available models on startup
    loadAvailableModels();

    // Initialize system prompt
    initializeSystemPrompt();

    // Initialize theme icon
    updateThemeIcon();

    /**
     * Add a user message to the chat
     */
    function addMessage(sender, text) {
        const messageElement = document.createElement('div');
        messageElement.className = `message ${sender}-message`;

        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        messageElement.innerHTML = `
            <div class="message-content">
                <div class="message-sender">
                    <i class="fas fa-${sender === 'user' ? 'user' : 'robot'}"></i>
                    ${sender === 'user' ? 'You' : 'AI Assistant'}
                </div>
                <div class="message-text">${escapeHtml(text)}</div>
                <div class="message-time">${timeString}</div>
            </div>
        `;

        chatMessages.appendChild(messageElement);
        scrollToBottom();
    }

    /**
     * Add a system message (for notifications)
     */
    function addSystemMessage(text) {
        const messageElement = document.createElement('div');
        messageElement.className = 'message ai-message';
        messageElement.style.opacity = '0.8';

        messageElement.innerHTML = `
            <div class="message-content">
                <div class="message-sender">
                    <i class="fas fa-info-circle"></i>
                    System
                </div>
                <div class="message-text">${escapeHtml(text)}</div>
                <div class="message-time">Just now</div>
            </div>
        `;

        chatMessages.appendChild(messageElement);
        scrollToBottom();
    }

    /**
     * Add placeholder for streaming AI message
     */
    function addAIMessagePlaceholder() {
        const messageId = 'ai-message-' + Date.now();
        const messageElement = document.createElement('div');
        messageElement.className = 'message ai-message';
        messageElement.id = messageId;

        const now = new Date();
        const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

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

        chatMessages.appendChild(messageElement);
        scrollToBottom();

        return messageId;
    }

    /**
     * Send message to backend API and stream response
     */
    async function sendToAPI(message, aiMessageId) {
        isStreaming = true;

        // Create new AbortController for this request
        currentAbortController = new AbortController();

        try {
            const selectedModel = modelSelect.value;
            const requestBody = {
                message: message,
                systemPrompt: currentSystemPrompt.trim() === '' ? null : currentSystemPrompt.trim(),
                ...(selectedModel && { model: selectedModel })
            };

            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody),
                signal: currentAbortController.signal
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // Get the reader for streaming
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let aiMessageText = '';
            const textElement = document.getElementById(`${aiMessageId}-text`);

            // Read the stream
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.substring(6);

                        if (data === '[DONE]') {
                            break;
                        }

                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.content) {
                                aiMessageText += parsed.content;
                                textElement.textContent = aiMessageText;
                                scrollToBottom();
                            }
                        } catch (e) {
                            console.error('Error parsing stream data:', e);
                        }
                    }
                }
            }

            // Mark as complete
            textElement.innerHTML = escapeHtml(aiMessageText);

        } catch (error) {
            if (error.name === 'AbortError') {
                addSystemMessage('Request was cancelled.');
            } else {
                console.error('Error:', error);
                document.getElementById(`${aiMessageId}-text`).innerHTML =
                    `<span style="color: #ef4444;">Error: ${escapeHtml(error.message)}</span>`;
            }
        } finally {
            // Cleanup
            isStreaming = false;
            currentAbortController = null;
            hideTypingIndicator();
            setInputDisabled(false);
            messageInput.focus();
        }
    }

    /**
     * Load available models from API
     */
    async function loadAvailableModels() {
        try {
            const response = await fetch('/api/models');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();

            // Update model select dropdown
            if (data.data && data.data.length > 0) {
                modelSelect.innerHTML = '<option value="">Using default model</option>';

                // Add popular free/cheap models first
                const popularModels = [
                    'google/gemini-2.0-flash-001',
                    'google/gemini-2.0-flash-lite-001',
                    'meta-llama/llama-3.2-3b-instruct',
                    'meta-llama/llama-3.2-1b-instruct',
                    'huggingfaceh4/zephyr-7b-beta',
                    'microsoft/phi-3-mini-4k-instruct'
                ];

                // Add popular models
                popularModels.forEach(modelId => {
                    const model = data.data.find(m => m.id === modelId);
                    if (model) {
                        const option = document.createElement('option');
                        option.value = modelId;
                        option.textContent = `${model.name} (${model.pricing?.prompt || '?'} per 1M tokens)`;
                        modelSelect.appendChild(option);
                    }
                });

                // Update model display
                modelDisplay.textContent = `Model: ${data.data[0]?.name || 'Default'}`;
            }
        } catch (error) {
            console.error('Failed to load models:', error);
            modelDisplay.textContent = 'Model: Default (gemini-2.0-flash)';
        }
    }

    /**
     * Show typing indicator
     */
    function showTypingIndicator() {
        typingIndicator.style.display = 'flex';
    }

    /**
     * Hide typing indicator
     */
    function hideTypingIndicator() {
        typingIndicator.style.display = 'none';
    }

    /**
     * Enable/disable input during streaming
     */
    function setInputDisabled(disabled) {
        messageInput.disabled = disabled;
        sendButton.disabled = disabled;
        sendButton.innerHTML = disabled ?
            '<i class="fas fa-circle-notch fa-spin"></i>' :
            '<i class="fas fa-paper-plane"></i>';
    }

    /**
     * Scroll chat to bottom
     */
    function scrollToBottom() {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    /**
     * Escape HTML to prevent XSS
     */
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Toggle settings panel visibility
     */
    function toggleSettings() {
        isSettingsOpen = !isSettingsOpen;

        if (isSettingsOpen) {
            settingsPanel.classList.remove('hidden');
            settingsToggle.classList.add('active');
            // Load current system prompt into input
            systemPromptInput.value = currentSystemPrompt;
            updateCharCount();
            autoResizeTextarea();
        } else {
            settingsPanel.classList.add('hidden');
            settingsToggle.classList.remove('active');
        }
    }

    /**
     * Close settings panel
     */
    function closeSettings() {
        isSettingsOpen = false;
        settingsPanel.classList.add('hidden');
        settingsToggle.classList.remove('active');
    }

    /**
     * Save settings and close panel
     */
    function saveSettings() {
        const newPrompt = systemPromptInput.value.trim();
        currentSystemPrompt = newPrompt === '' ? DEFAULT_SYSTEM_PROMPT : newPrompt;

        // Show confirmation
        addSystemMessage(`System prompt ${newPrompt === '' ? 'reset to default' : 'updated'}.`);

        closeSettings();
    }

    /**
     * Reset system prompt to default
     */
    function resetSystemPrompt() {
        systemPromptInput.value = DEFAULT_SYSTEM_PROMPT;
        updateCharCount();
        autoResizeTextarea();
        addSystemMessage('System prompt reset to default.');
    }

    /**
     * Update character count for system prompt
     */
    function updateCharCount() {
        const text = systemPromptInput.value;
        const length = text.length;
        const maxLength = 1000;

        systemPromptCharCount.textContent = `${length}/${maxLength}`;

        // Update color based on length
        systemPromptCharCount.classList.remove('warning', 'error');
        if (length > maxLength * 0.8) {
            systemPromptCharCount.classList.add('warning');
        }
        if (length > maxLength) {
            systemPromptCharCount.classList.add('error');
        }
    }

    /**
     * Auto-resize textarea for system prompt
     */
    function autoResizeTextarea() {
        systemPromptInput.style.height = 'auto';
        systemPromptInput.style.height = Math.min(systemPromptInput.scrollHeight, 200) + 'px';
    }

    /**
     * Toggle between light and dark theme
     */
    function toggleTheme() {
        currentTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', currentTheme);
        localStorage.setItem('chatbot-theme', currentTheme);
        updateThemeIcon();

        // Log theme change
        console.log(`Theme changed to: ${currentTheme}`);
    }

    /**
     * Update theme icon based on current theme
     */
    function updateThemeIcon() {
        if (currentTheme === 'dark') {
            themeIcon.className = 'fas fa-sun';
            themeToggle.title = 'Switch to light theme';
        } else {
            themeIcon.className = 'fas fa-moon';
            themeToggle.title = 'Switch to dark theme';
        }
    }

    /**
     * Initialize system prompt from session storage or use default
     */
    function initializeSystemPrompt() {
        try {
            const savedPrompt = sessionStorage.getItem('chatbotSystemPrompt');
            if (savedPrompt !== null) {
                currentSystemPrompt = savedPrompt;
            }
        } catch (e) {
            console.error('Error loading system prompt from session storage:', e);
        }

        // Save to session storage when changed
        const saveToSession = () => {
            try {
                sessionStorage.setItem('chatbotSystemPrompt', currentSystemPrompt);
            } catch (e) {
                console.error('Error saving system prompt to session storage:', e);
            }
        };

        // Override saveSettings to also save to session storage
        const originalSaveSettings = saveSettings;
        saveSettings = function() {
            const newPrompt = systemPromptInput.value.trim();
            currentSystemPrompt = newPrompt === '' ? DEFAULT_SYSTEM_PROMPT : newPrompt;
            saveToSession();
            addSystemMessage(`System prompt ${newPrompt === '' ? 'reset to default' : 'updated'}.`);
            closeSettings();
        };

        // Override resetSystemPrompt to also save to session storage
        const originalResetSystemPrompt = resetSystemPrompt;
        resetSystemPrompt = function() {
            systemPromptInput.value = DEFAULT_SYSTEM_PROMPT;
            currentSystemPrompt = DEFAULT_SYSTEM_PROMPT;
            saveToSession();
            updateCharCount();
            autoResizeTextarea();
            addSystemMessage('System prompt reset to default.');
        };
    }

    // Initialize
    messageInput.focus();

    // Add welcome message if chat is empty (except for the initial welcome)
    if (chatMessages.children.length === 1) {
        console.log('Chatbot initialized. Ready to chat!');
        console.log(`System prompt: ${currentSystemPrompt.substring(0, 50)}${currentSystemPrompt.length > 50 ? '...' : ''}`);
    }
});