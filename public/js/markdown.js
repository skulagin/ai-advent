/**
 * Markdown Rendering Module
 *
 * Handles markdown parsing, XSS sanitization, and syntax highlighting
 * Uses marked.js, DOMPurify, and highlight.js
 */

import { copyToClipboard } from './utils.js';

/**
 * Initialize markdown renderer
 * Configure marked.js with highlight.js integration
 */
export function initMarkdown() {
  if (typeof marked === 'undefined' || typeof hljs === 'undefined') {
    console.warn('Markdown libraries not loaded yet');
    return false;
  }

  // Configure marked with syntax highlighting
  marked.setOptions({
    highlight: function(code, lang) {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return hljs.highlight(code, { language: lang }).value;
        } catch (err) {
          console.error('Highlight error:', err);
        }
      }
      // Auto-detect language if not specified
      try {
        return hljs.highlightAuto(code).value;
      } catch (err) {
        return code;
      }
    },
    breaks: true, // Convert \n to <br>
    gfm: true, // GitHub Flavored Markdown
    pedantic: false,
    smartLists: true,
    smartypants: false
  });

  console.log('Markdown renderer initialized');
  return true;
}

/**
 * Render markdown text to HTML with XSS protection
 *
 * @param {string} text - Markdown text to render
 * @returns {string} Safe HTML
 */
export function renderMarkdown(text) {
  if (!text || typeof text !== 'string') {
    return '';
  }

  if (typeof marked === 'undefined') {
    console.warn('marked.js not loaded, returning escaped text');
    return escapeHtmlFallback(text);
  }

  try {
    // Parse markdown to HTML
    const rawHtml = marked.parse(text);

    // Sanitize with DOMPurify
    if (typeof DOMPurify !== 'undefined') {
      const cleanHtml = DOMPurify.sanitize(rawHtml, {
        ALLOWED_TAGS: [
          'p', 'br', 'strong', 'em', 'u', 's', 'code', 'pre',
          'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
          'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td',
          'span', 'div', 'hr', 'del', 'ins', 'sup', 'sub'
        ],
        ALLOWED_ATTR: ['href', 'target', 'class', 'rel', 'id', 'data-*'],
        ALLOW_DATA_ATTR: true,
        KEEP_CONTENT: true,
        RETURN_DOM_FRAGMENT: false,
        RETURN_DOM: false
      });

      // Post-process: Make external links open in new tab
      return postProcessHtml(cleanHtml);
    }

    return rawHtml;
  } catch (error) {
    console.error('Error rendering markdown:', error);
    return escapeHtmlFallback(text);
  }
}

/**
 * Post-process HTML to add security features
 *
 * @param {string} html - HTML string
 * @returns {string} Processed HTML
 */
function postProcessHtml(html) {
  const div = document.createElement('div');
  div.innerHTML = html;

  // Make external links open in new tab with security
  div.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    if (href && (href.startsWith('http://') || href.startsWith('https://'))) {
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
    }
  });

  return div.innerHTML;
}

/**
 * Fallback HTML escaping if marked.js not available
 *
 * @param {string} text - Text to escape
 * @returns {string} Escaped HTML
 */
function escapeHtmlFallback(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Add copy buttons to code blocks in a container
 *
 * @param {HTMLElement} container - Container with code blocks
 */
export function addCopyButtonsToCodeBlocks(container) {
  if (!container) return;

  const codeBlocks = container.querySelectorAll('pre code');

  codeBlocks.forEach((block, index) => {
    const pre = block.parentElement;

    // Skip if button already exists
    if (pre.querySelector('.copy-code-btn')) {
      return;
    }

    // Get language from class
    const language = getLanguageFromClass(block.className);

    // Create wrapper if needed
    if (pre.style.position !== 'relative') {
      pre.style.position = 'relative';
    }

    // Create language badge
    if (language) {
      const langBadge = document.createElement('span');
      langBadge.className = 'code-language-badge';
      langBadge.textContent = language;
      pre.appendChild(langBadge);
    }

    // Create copy button
    const button = document.createElement('button');
    button.className = 'copy-code-btn';
    button.innerHTML = '<i class="fas fa-copy"></i> Copy';
    button.title = 'Copy code to clipboard';
    button.setAttribute('aria-label', 'Copy code');

    button.addEventListener('click', async () => {
      const code = block.textContent;
      const success = await copyToClipboard(code);

      if (success) {
        button.innerHTML = '<i class="fas fa-check"></i> Copied!';
        button.classList.add('copied');
        setTimeout(() => {
          button.innerHTML = '<i class="fas fa-copy"></i> Copy';
          button.classList.remove('copied');
        }, 2000);
      } else {
        button.innerHTML = '<i class="fas fa-times"></i> Failed';
        setTimeout(() => {
          button.innerHTML = '<i class="fas fa-copy"></i> Copy';
        }, 2000);
      }
    });

    pre.appendChild(button);
  });
}

/**
 * Extract language name from code block class
 *
 * @param {string} className - Class name string
 * @returns {string|null} Language name or null
 */
function getLanguageFromClass(className) {
  if (!className) return null;

  // Match highlight.js patterns: language-javascript, hljs-javascript, etc.
  const match = className.match(/(?:language-|hljs-)(\w+)/);
  return match ? match[1] : null;
}

/**
 * Add copy button to message element
 *
 * @param {HTMLElement} messageElement - Message element
 */
export function addCopyButtonToMessage(messageElement) {
  if (!messageElement) return;

  // Skip if button already exists
  if (messageElement.querySelector('.copy-message-btn')) {
    return;
  }

  const messageContent = messageElement.querySelector('.message-content');
  if (!messageContent) return;

  // Create copy button
  const button = document.createElement('button');
  button.className = 'copy-message-btn';
  button.innerHTML = '<i class="fas fa-copy"></i>';
  button.title = 'Copy message';
  button.setAttribute('aria-label', 'Copy message');

  button.addEventListener('click', async () => {
    const messageText = messageElement.querySelector('.message-text');
    if (!messageText) return;

    const text = messageText.textContent;
    const success = await copyToClipboard(text);

    if (success) {
      button.innerHTML = '<i class="fas fa-check"></i>';
      button.classList.add('copied');
      setTimeout(() => {
        button.innerHTML = '<i class="fas fa-copy"></i>';
        button.classList.remove('copied');
      }, 2000);
    }
  });

  messageContent.appendChild(button);
}

/**
 * Render markdown for AI message with progressive enhancement
 *
 * @param {string} messageId - Message element ID
 * @param {string} text - Text to render
 * @param {boolean} final - Is this the final render
 */
export function renderAIMessage(messageId, text, final = false) {
  const textElement = document.getElementById(`${messageId}-text`);
  if (!textElement) return;

  if (final) {
    // Final render with markdown
    const html = renderMarkdown(text);
    textElement.innerHTML = html;

    // Add copy buttons to code blocks
    addCopyButtonsToCodeBlocks(textElement);

    // Add copy button to message
    const messageElement = document.getElementById(messageId);
    if (messageElement) {
      addCopyButtonToMessage(messageElement);
    }
  } else {
    // Streaming: use plain text for performance
    textElement.textContent = text;
  }
}

/**
 * Check if markdown libraries are loaded
 *
 * @returns {boolean} True if libraries are loaded
 */
export function isMarkdownReady() {
  return typeof marked !== 'undefined' &&
         typeof DOMPurify !== 'undefined' &&
         typeof hljs !== 'undefined';
}

// Initialize markdown when libraries are loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    // Wait a bit for CDN scripts to load
    setTimeout(initMarkdown, 100);
  });
} else {
  setTimeout(initMarkdown, 100);
}
