/**
 * Utility Functions
 *
 * Common helper functions used throughout the application
 */

/**
 * Escape HTML to prevent XSS attacks
 *
 * @param {string} text - Text to escape
 * @returns {string} Escaped HTML
 */
export function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/**
 * Format timestamp to readable time string
 *
 * @param {Date} date - Date object
 * @param {boolean} use24Hour - Use 24-hour format
 * @returns {string} Formatted time string
 */
export function formatTime(date = new Date(), use24Hour = false) {
  const options = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: !use24Hour
  };
  return date.toLocaleTimeString([], options);
}

/**
 * Format date to readable date string
 *
 * @param {Date} date - Date object
 * @returns {string} Formatted date string
 */
export function formatDate(date = new Date()) {
  return date.toLocaleDateString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Format date and time together
 *
 * @param {Date} date - Date object
 * @returns {string} Formatted date and time string
 */
export function formatDateTime(date = new Date()) {
  return `${formatDate(date)} at ${formatTime(date)}`;
}

/**
 * Debounce function
 *
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
export function debounce(func, wait = 300) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function
 *
 * @param {Function} func - Function to throttle
 * @param {number} limit - Time limit in milliseconds
 * @returns {Function} Throttled function
 */
export function throttle(func, limit = 300) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Generate unique ID
 *
 * @param {string} prefix - ID prefix
 * @returns {string} Unique ID
 */
export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Copy text to clipboard
 *
 * @param {string} text - Text to copy
 * @returns {Promise<boolean>} Success status
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Fallback for older browsers
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      return true;
    } catch (fallbackError) {
      console.error('Failed to copy to clipboard:', fallbackError);
      return false;
    }
  }
}

/**
 * Validate email address
 *
 * @param {string} email - Email to validate
 * @returns {boolean} Valid status
 */
export function isValidEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Validate URL
 *
 * @param {string} url - URL to validate
 * @returns {boolean} Valid status
 */
export function isValidUrl(url) {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Truncate text to specified length
 *
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum length
 * @param {string} suffix - Suffix to add (e.g., '...')
 * @returns {string} Truncated text
 */
export function truncate(text, maxLength = 50, suffix = '...') {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - suffix.length) + suffix;
}

/**
 * Count words in text
 *
 * @param {string} text - Text to count
 * @returns {number} Word count
 */
export function countWords(text) {
  return text.trim().split(/\s+/).filter(word => word.length > 0).length;
}

/**
 * Count characters (excluding spaces)
 *
 * @param {string} text - Text to count
 * @returns {number} Character count
 */
export function countCharacters(text) {
  return text.replace(/\s/g, '').length;
}

/**
 * Sanitize filename
 *
 * @param {string} filename - Filename to sanitize
 * @returns {string} Sanitized filename
 */
export function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-z0-9.-]/gi, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Download text as file
 *
 * @param {string} content - File content
 * @param {string} filename - Filename
 * @param {string} mimeType - MIME type
 */
export function downloadFile(content, filename, mimeType = 'text/plain') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Parse JSON safely
 *
 * @param {string} jsonString - JSON string to parse
 * @param {any} defaultValue - Default value if parsing fails
 * @returns {any} Parsed object or default value
 */
export function safeJsonParse(jsonString, defaultValue = null) {
  try {
    return JSON.parse(jsonString);
  } catch (error) {
    console.error('JSON parse error:', error);
    return defaultValue;
  }
}

/**
 * Check if running on mobile device
 *
 * @returns {boolean} True if mobile
 */
export function isMobile() {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

/**
 * Check if running on iOS
 *
 * @returns {boolean} True if iOS
 */
export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent);
}

/**
 * Check if running on Android
 *
 * @returns {boolean} True if Android
 */
export function isAndroid() {
  return /Android/.test(navigator.userAgent);
}

/**
 * Check if browser supports feature
 *
 * @param {string} feature - Feature name
 * @returns {boolean} Support status
 */
export function supportsFeature(feature) {
  switch (feature) {
    case 'clipboard':
      return !!navigator.clipboard;
    case 'serviceWorker':
      return 'serviceWorker' in navigator;
    case 'notification':
      return 'Notification' in window;
    case 'storage':
      return typeof Storage !== 'undefined';
    default:
      return false;
  }
}

/**
 * Get viewport dimensions
 *
 * @returns {Object} Width and height
 */
export function getViewportSize() {
  return {
    width: window.innerWidth || document.documentElement.clientWidth,
    height: window.innerHeight || document.documentElement.clientHeight
  };
}

/**
 * Scroll element into view smoothly
 *
 * @param {HTMLElement} element - Element to scroll to
 * @param {string} behavior - Scroll behavior ('smooth' or 'auto')
 */
export function scrollToElement(element, behavior = 'smooth') {
  if (element) {
    element.scrollIntoView({ behavior, block: 'nearest' });
  }
}

/**
 * Wait for specified milliseconds
 *
 * @param {number} ms - Milliseconds to wait
 * @returns {Promise} Promise that resolves after delay
 */
export function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
