/**
 * Token Estimator Utility
 *
 * Provides token estimation when API doesn't return usage data
 * Uses a simple approximation based on character/word counts
 * Average: ~4 characters per token for English text
 */

/**
 * Estimate token count for a string
 * Uses a simple approximation: ~4 characters per token
 *
 * @param {string} text - Text to estimate tokens for
 * @returns {number} Estimated token count
 */
function estimateTokens(text) {
  if (!text || typeof text !== 'string') {
    return 0;
  }

  // More accurate estimation considering:
  // - Average word length in English is ~5 characters
  // - Most tokens are ~4 characters (including spaces/punctuation)
  // - Code and special characters can vary

  // Count words
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;

  // Count characters (excluding spaces)
  const charCount = text.replace(/\s/g, '').length;

  // Estimate: blend of character-based and word-based counting
  // Character-based: ~4 chars per token
  // Word-based: ~1.3 tokens per word (accounting for subword tokenization)
  const charBasedEstimate = Math.ceil(charCount / 4);
  const wordBasedEstimate = Math.ceil(wordCount * 1.3);

  // Use the average of both methods for better accuracy
  return Math.ceil((charBasedEstimate + wordBasedEstimate) / 2);
}

/**
 * Estimate tokens for a messages array
 *
 * @param {Array} messages - Array of message objects with role and content
 * @param {string} systemPrompt - Optional system prompt
 * @returns {number} Estimated token count
 */
function estimateMessagesTokens(messages, systemPrompt = null) {
  let totalTokens = 0;

  // Add system prompt tokens if provided
  if (systemPrompt) {
    totalTokens += estimateTokens(systemPrompt);
    totalTokens += 4; // Overhead for role marker
  }

  // Add message tokens
  for (const msg of messages) {
    if (msg.content) {
      totalTokens += estimateTokens(msg.content);
      totalTokens += 4; // Overhead for role marker and formatting
    }
  }

  // Add conversation overhead (format tokens, separators)
  totalTokens += messages.length * 2;

  return totalTokens;
}

/**
 * Parse pricing string to numeric value
 * Handles formats like "$0.14", "Free", etc.
 *
 * @param {string} priceStr - Price string
 * @returns {number} Price per 1M tokens (0 if free or invalid)
 */
function parsePricing(priceStr) {
  if (!priceStr || priceStr.toLowerCase() === 'free') {
    return 0;
  }

  // Remove $ and parse
  const cleaned = priceStr.replace(/[$,]/g, '').trim();
  const parsed = parseFloat(cleaned);

  return isNaN(parsed) ? 0 : parsed;
}

/**
 * Calculate cost for token usage
 *
 * @param {number} promptTokens - Number of prompt tokens
 * @param {number} completionTokens - Number of completion tokens
 * @param {Object} pricing - Pricing object with prompt and completion rates
 * @returns {Object} Cost breakdown
 */
function calculateCost(promptTokens, completionTokens, pricing) {
  const promptRate = parsePricing(pricing?.prompt);
  const completionRate = parsePricing(pricing?.completion);

  // Calculate cost (rates are per 1M tokens)
  const promptCost = (promptTokens / 1000000) * promptRate;
  const completionCost = (completionTokens / 1000000) * completionRate;
  const totalCost = promptCost + completionCost;

  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
    promptCost,
    completionCost,
    totalCost,
    formatted: totalCost === 0 ? 'Free' : `$${totalCost.toFixed(6)}`
  };
}

module.exports = {
  estimateTokens,
  estimateMessagesTokens,
  parsePricing,
  calculateCost
};
