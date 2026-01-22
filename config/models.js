/**
 * Model Configuration and Provider Detection
 *
 * Curated list of 10 top models sorted by intelligence/efficiency
 * All available through OpenRouter API
 */

/**
 * Provider constants
 */
const PROVIDERS = {
  ANTHROPIC: 'anthropic',
  OPENAI: 'openai',
  GOOGLE: 'google',
  DEEPSEEK: 'deepseek',
  META: 'meta',
  XIAOMI: 'xiaomi',
  MISTRAL: 'mistral'
};

/**
 * Model category constants
 */
const CATEGORIES = {
  FREE: 'free',
  BUDGET: 'budget',
  STANDARD: 'standard',
  PREMIUM: 'premium',
  FLAGSHIP: 'flagship'
};

/**
 * Model definitions - 10 models sorted by intelligence/efficiency (highest to lowest)
 *
 * Each model includes:
 * - id: OpenRouter model identifier
 * - name: Display name
 * - provider: Provider constant
 * - category: Pricing category
 * - pricing: Cost per 1M tokens (prompt/completion)
 * - contextWindow: Maximum context window in tokens
 * - capabilities: Array of model capabilities
 * - description: Brief description of model strengths
 */
const MODELS = [
  // 1. Claude Opus 4.5 - Elite reasoning and architecture
  {
    id: 'anthropic/claude-4.5-opus',
    name: 'Claude Opus 4.5',
    provider: PROVIDERS.ANTHROPIC,
    category: CATEGORIES.FLAGSHIP,
    pricing: { prompt: '$15.00', completion: '$75.00' },
    contextWindow: 200000,
    capabilities: ['streaming', 'function-calling', 'vision', 'reasoning'],
    description: 'The absolute elite for complex reasoning and architecture.'
  },

  // 2. GPT-5.2 Pro - Speed and multi-step logic
  {
    id: 'openai/gpt-5.2-pro',
    name: 'GPT-5.2 Pro',
    provider: PROVIDERS.OPENAI,
    category: CATEGORIES.FLAGSHIP,
    pricing: { prompt: '$10.00', completion: '$30.00' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling', 'vision', 'reasoning'],
    description: 'Highest benchmark for speed and multi-step logic.'
  },

  // 3. Gemini 3 Pro - 2M context king
  {
    id: 'google/gemini-3-pro',
    name: 'Gemini 3 Pro',
    provider: PROVIDERS.GOOGLE,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$7.00', completion: '$21.00' },
    contextWindow: 2000000,
    capabilities: ['streaming', 'function-calling', 'vision', 'reasoning'],
    description: '2-million-token context king, excellent for huge codebases.'
  },

  // 4. Claude Sonnet 4.5 - Gold standard for daily development
  {
    id: 'anthropic/claude-4.5-sonnet',
    name: 'Claude Sonnet 4.5',
    provider: PROVIDERS.ANTHROPIC,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$3.00', completion: '$15.00' },
    contextWindow: 200000,
    capabilities: ['streaming', 'function-calling', 'vision', 'reasoning'],
    description: 'The gold standard for daily development and performance-to-cost.'
  },

  // 5. DeepSeek R1 - Specialized reasoning with thinking output
  {
    id: 'deepseek/deepseek-r1',
    name: 'DeepSeek R1',
    provider: PROVIDERS.DEEPSEEK,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$0.55', completion: '$2.19' },
    contextWindow: 64000,
    capabilities: ['streaming', 'reasoning', 'function-calling'],
    description: 'Specialized reasoning model with native "thinking" output.'
  },

  // 6. DeepSeek V3.2 - Value champion
  {
    id: 'deepseek/deepseek-v3.2',
    name: 'DeepSeek V3.2',
    provider: PROVIDERS.DEEPSEEK,
    category: CATEGORIES.BUDGET,
    pricing: { prompt: '$0.27', completion: '$1.10' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling', 'code'],
    description: 'The value champion; high intelligence at ultra-low cost.'
  },

  // 7. Llama 3.3 70B - GPT-4 class, free tier
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    name: 'Llama 3.3 70B',
    provider: PROVIDERS.META,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling'],
    description: 'GPT-4 class performance, typically available in the free tier.'
  },

  // 8. MiMo-V2-Flash - Efficiency King for agentic tasks
  {
    id: 'xiaomi/mimo-v2-flash:free',
    name: 'MiMo-V2-Flash',
    provider: PROVIDERS.XIAOMI,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling', 'agentic'],
    description: 'The "Efficiency King" of 2026; top-ranked open-source model for agentic tasks.'
  },

  // 9. Devstral 2 2512 - Code-base orchestration specialist
  {
    id: 'mistralai/devstral-2512:free',
    name: 'Devstral 2 2512',
    provider: PROVIDERS.MISTRAL,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 128000,
    capabilities: ['streaming', 'code', 'function-calling'],
    description: 'Specialized free model for code-base orchestration and bug fixing.'
  },

  // 10. Gemini 2.5 Flash Lite - Blazing fast for high-volume
  {
    id: 'google/gemini-2.5-flash-lite:free',
    name: 'Gemini 2.5 Flash Lite',
    provider: PROVIDERS.GOOGLE,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 1000000,
    capabilities: ['streaming', 'vision'],
    description: 'Blazing fast, multimodal, and ideal for simple high-volume tasks.'
  }
];

/**
 * Detect provider from model ID
 *
 * @param {string} modelId - The model identifier (e.g., 'anthropic/claude-4.5-opus')
 * @returns {string} Provider constant
 */
function detectProvider(modelId) {
  if (!modelId || typeof modelId !== 'string') {
    return PROVIDERS.DEEPSEEK;
  }

  const modelLower = modelId.toLowerCase();

  if (modelLower.startsWith('anthropic/') || modelLower.includes('claude')) {
    return PROVIDERS.ANTHROPIC;
  }
  if (modelLower.startsWith('openai/') || modelLower.includes('gpt')) {
    return PROVIDERS.OPENAI;
  }
  if (modelLower.startsWith('google/') || modelLower.includes('gemini')) {
    return PROVIDERS.GOOGLE;
  }
  if (modelLower.startsWith('deepseek/') || modelLower.includes('deepseek')) {
    return PROVIDERS.DEEPSEEK;
  }
  if (modelLower.startsWith('meta-llama/') || modelLower.includes('llama')) {
    return PROVIDERS.META;
  }
  if (modelLower.startsWith('xiaomi/') || modelLower.includes('mimo')) {
    return PROVIDERS.XIAOMI;
  }
  if (modelLower.startsWith('mistral') || modelLower.includes('devstral')) {
    return PROVIDERS.MISTRAL;
  }

  return PROVIDERS.DEEPSEEK;
}

/**
 * Get model by ID
 *
 * @param {string} modelId - The model identifier
 * @returns {Object|null} Model object or null if not found
 */
function getModelById(modelId) {
  return MODELS.find(model => model.id === modelId) || null;
}

/**
 * Get models by provider
 *
 * @param {string} provider - Provider constant
 * @returns {Array} Array of models from the specified provider
 */
function getModelsByProvider(provider) {
  return MODELS.filter(model => model.provider === provider);
}

/**
 * Get models by category
 *
 * @param {string} category - Category constant
 * @returns {Array} Array of models in the specified category
 */
function getModelsByCategory(category) {
  return MODELS.filter(model => model.category === category);
}

/**
 * Get free models
 *
 * @returns {Array} Array of free models (bottom 4 with :free suffix)
 */
function getFreeModels() {
  return MODELS.filter(model =>
    model.category === CATEGORIES.FREE ||
    model.id.endsWith(':free') ||
    model.pricing.prompt === 'Free'
  );
}

/**
 * Get paid models
 *
 * @returns {Array} Array of paid models (top 6)
 */
function getPaidModels() {
  return MODELS.filter(model =>
    model.pricing.prompt !== 'Free' &&
    !model.id.endsWith(':free')
  );
}

/**
 * Get all models (already sorted by intelligence/efficiency)
 *
 * @returns {Array} Array of all models in order
 */
function getPopularModels() {
  return [...MODELS];
}

/**
 * Format model display name with pricing
 *
 * @param {Object} model - Model object
 * @returns {string} Formatted display string
 */
function formatModelDisplay(model) {
  if (!model) return 'Unknown Model';

  const pricing = model.pricing.prompt === 'Free'
    ? 'Free'
    : `${model.pricing.prompt}/1M tokens`;

  return `${model.name} (${pricing})`;
}

/**
 * Check if a model ID corresponds to a free model
 *
 * @param {string} modelId - The model identifier
 * @returns {boolean} True if the model is free
 */
function isFreeModel(modelId) {
  if (!modelId) return false;

  // Check if ID ends with :free
  if (modelId.endsWith(':free')) return true;

  // Check against our model list
  const model = getModelById(modelId);
  if (model) {
    return model.pricing.prompt === 'Free';
  }

  return false;
}

// Export all functions and constants
module.exports = {
  PROVIDERS,
  CATEGORIES,
  MODELS,
  detectProvider,
  getModelById,
  getModelsByProvider,
  getModelsByCategory,
  getFreeModels,
  getPaidModels,
  getPopularModels,
  formatModelDisplay,
  isFreeModel
};
