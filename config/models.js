/**
 * Model Configuration and Provider Detection
 *
 * Comprehensive list of AI models available through OpenRouter API
 * with metadata, pricing, and provider information.
 */

/**
 * Provider constants
 */
const PROVIDERS = {
  ANTHROPIC: 'anthropic',
  OPENAI: 'openai',
  GOOGLE: 'google',
  META: 'meta',
  MISTRAL: 'mistral',
  COHERE: 'cohere',
  MICROSOFT: 'microsoft',
  HUGGINGFACE: 'huggingface',
  OTHER: 'other'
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
 * Comprehensive model definitions
 *
 * Each model includes:
 * - id: OpenRouter model identifier
 * - name: Display name
 * - provider: Provider constant
 * - category: Pricing category
 * - pricing: Cost per 1M tokens (prompt/completion)
 * - contextWindow: Maximum context window in tokens
 * - capabilities: Array of model capabilities
 */
const MODELS = [
  // === ANTHROPIC MODELS ===
  {
    id: 'anthropic/claude-opus-4.5',
    name: 'Claude Opus 4.5',
    provider: PROVIDERS.ANTHROPIC,
    category: CATEGORIES.FLAGSHIP,
    pricing: { prompt: '$15.00', completion: '$75.00' },
    contextWindow: 200000,
    capabilities: ['streaming', 'vision', 'function-calling', 'extended-thinking']
  },
  {
    id: 'anthropic/claude-3.5-sonnet',
    name: 'Claude 3.5 Sonnet',
    provider: PROVIDERS.ANTHROPIC,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$3.00', completion: '$15.00' },
    contextWindow: 200000,
    capabilities: ['streaming', 'vision', 'function-calling']
  },
  {
    id: 'anthropic/claude-3-opus',
    name: 'Claude 3 Opus',
    provider: PROVIDERS.ANTHROPIC,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$15.00', completion: '$75.00' },
    contextWindow: 200000,
    capabilities: ['streaming', 'vision']
  },
  {
    id: 'anthropic/claude-3-haiku',
    name: 'Claude 3 Haiku',
    provider: PROVIDERS.ANTHROPIC,
    category: CATEGORIES.BUDGET,
    pricing: { prompt: '$0.25', completion: '$1.25' },
    contextWindow: 200000,
    capabilities: ['streaming', 'vision']
  },

  // === OPENAI MODELS ===
  {
    id: 'openai/gpt-4-turbo',
    name: 'GPT-4 Turbo',
    provider: PROVIDERS.OPENAI,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$10.00', completion: '$30.00' },
    contextWindow: 128000,
    capabilities: ['streaming', 'vision', 'function-calling']
  },
  {
    id: 'openai/gpt-4',
    name: 'GPT-4',
    provider: PROVIDERS.OPENAI,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$30.00', completion: '$60.00' },
    contextWindow: 8192,
    capabilities: ['streaming', 'function-calling']
  },
  {
    id: 'openai/gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    provider: PROVIDERS.OPENAI,
    category: CATEGORIES.BUDGET,
    pricing: { prompt: '$0.50', completion: '$1.50' },
    contextWindow: 16385,
    capabilities: ['streaming', 'function-calling']
  },
  {
    id: 'openai/o1',
    name: 'OpenAI o1',
    provider: PROVIDERS.OPENAI,
    category: CATEGORIES.FLAGSHIP,
    pricing: { prompt: '$15.00', completion: '$60.00' },
    contextWindow: 200000,
    capabilities: ['extended-reasoning', 'streaming']
  },

  // === GOOGLE MODELS ===
  {
    id: 'google/gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: PROVIDERS.GOOGLE,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$2.50', completion: '$10.00' },
    contextWindow: 1000000,
    capabilities: ['streaming', 'vision', 'function-calling']
  },
  {
    id: 'google/gemini-2.0-flash-001',
    name: 'Gemini 2.0 Flash',
    provider: PROVIDERS.GOOGLE,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 32768,
    capabilities: ['streaming', 'vision']
  },
  {
    id: 'google/gemini-2.0-flash-lite-001',
    name: 'Gemini 2.0 Flash Lite',
    provider: PROVIDERS.GOOGLE,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 32768,
    capabilities: ['streaming']
  },
  {
    id: 'google/gemini-pro',
    name: 'Gemini Pro',
    provider: PROVIDERS.GOOGLE,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$0.50', completion: '$1.50' },
    contextWindow: 32768,
    capabilities: ['streaming', 'vision']
  },

  // === META LLAMA MODELS ===
  {
    id: 'meta-llama/llama-3.3-70b-instruct',
    name: 'Llama 3.3 70B Instruct',
    provider: PROVIDERS.META,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$0.88', completion: '$0.88' },
    contextWindow: 128000,
    capabilities: ['streaming']
  },
  {
    id: 'meta-llama/llama-3.2-90b-vision-instruct',
    name: 'Llama 3.2 90B Vision',
    provider: PROVIDERS.META,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$1.00', completion: '$1.00' },
    contextWindow: 128000,
    capabilities: ['streaming', 'vision']
  },
  {
    id: 'meta-llama/llama-3.2-11b-vision-instruct',
    name: 'Llama 3.2 11B Vision',
    provider: PROVIDERS.META,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 128000,
    capabilities: ['streaming', 'vision']
  },
  {
    id: 'meta-llama/llama-3.2-3b-instruct',
    name: 'Llama 3.2 3B Instruct',
    provider: PROVIDERS.META,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 128000,
    capabilities: ['streaming']
  },
  {
    id: 'meta-llama/llama-3.2-1b-instruct',
    name: 'Llama 3.2 1B Instruct',
    provider: PROVIDERS.META,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 128000,
    capabilities: ['streaming']
  },

  // === MISTRAL MODELS ===
  {
    id: 'mistralai/mistral-large',
    name: 'Mistral Large',
    provider: PROVIDERS.MISTRAL,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$3.00', completion: '$9.00' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling']
  },
  {
    id: 'mistralai/mistral-medium',
    name: 'Mistral Medium',
    provider: PROVIDERS.MISTRAL,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$2.70', completion: '$8.10' },
    contextWindow: 32768,
    capabilities: ['streaming']
  },
  {
    id: 'mistralai/mistral-small',
    name: 'Mistral Small',
    provider: PROVIDERS.MISTRAL,
    category: CATEGORIES.BUDGET,
    pricing: { prompt: '$1.00', completion: '$3.00' },
    contextWindow: 32768,
    capabilities: ['streaming']
  },
  {
    id: 'mistralai/mistral-7b-instruct',
    name: 'Mistral 7B Instruct',
    provider: PROVIDERS.MISTRAL,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 32768,
    capabilities: ['streaming']
  },

  // === MICROSOFT MODELS ===
  {
    id: 'microsoft/phi-3-mini-4k-instruct',
    name: 'Phi-3 Mini 4K',
    provider: PROVIDERS.MICROSOFT,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 4096,
    capabilities: ['streaming']
  },
  {
    id: 'microsoft/phi-3-medium-4k-instruct',
    name: 'Phi-3 Medium 4K',
    provider: PROVIDERS.MICROSOFT,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 4096,
    capabilities: ['streaming']
  },

  // === COHERE MODELS ===
  {
    id: 'cohere/command-r-plus',
    name: 'Command R+',
    provider: PROVIDERS.COHERE,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$3.00', completion: '$15.00' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling']
  },
  {
    id: 'cohere/command-r',
    name: 'Command R',
    provider: PROVIDERS.COHERE,
    category: CATEGORIES.STANDARD,
    pricing: { prompt: '$0.50', completion: '$1.50' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling']
  },

  // === OTHER POPULAR MODELS ===
  {
    id: 'huggingfaceh4/zephyr-7b-beta',
    name: 'Zephyr 7B Beta',
    provider: PROVIDERS.HUGGINGFACE,
    category: CATEGORIES.FREE,
    pricing: { prompt: 'Free', completion: 'Free' },
    contextWindow: 4096,
    capabilities: ['streaming']
  },
  {
    id: 'nousresearch/hermes-3-llama-3.1-405b',
    name: 'Hermes 3 Llama 405B',
    provider: PROVIDERS.OTHER,
    category: CATEGORIES.PREMIUM,
    pricing: { prompt: '$5.00', completion: '$15.00' },
    contextWindow: 128000,
    capabilities: ['streaming', 'function-calling']
  }
];

/**
 * Detect provider from model ID
 *
 * @param {string} modelId - The model identifier (e.g., 'anthropic/claude-3.5-sonnet')
 * @returns {string} Provider constant
 */
function detectProvider(modelId) {
  if (!modelId || typeof modelId !== 'string') {
    return PROVIDERS.OTHER;
  }

  const modelLower = modelId.toLowerCase();

  // Check for explicit provider prefix
  if (modelLower.startsWith('anthropic/') || modelLower.includes('claude')) {
    return PROVIDERS.ANTHROPIC;
  }
  if (modelLower.startsWith('openai/') || modelLower.includes('gpt')) {
    return PROVIDERS.OPENAI;
  }
  if (modelLower.startsWith('google/') || modelLower.includes('gemini')) {
    return PROVIDERS.GOOGLE;
  }
  if (modelLower.startsWith('meta-llama/') || modelLower.includes('llama')) {
    return PROVIDERS.META;
  }
  if (modelLower.startsWith('mistral') || modelLower.includes('mistral')) {
    return PROVIDERS.MISTRAL;
  }
  if (modelLower.startsWith('cohere/') || modelLower.includes('command')) {
    return PROVIDERS.COHERE;
  }
  if (modelLower.startsWith('microsoft/') || modelLower.includes('phi')) {
    return PROVIDERS.MICROSOFT;
  }
  if (modelLower.includes('huggingface')) {
    return PROVIDERS.HUGGINGFACE;
  }

  return PROVIDERS.OTHER;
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
 * @returns {Array} Array of free models
 */
function getFreeModels() {
  return getModelsByCategory(CATEGORIES.FREE);
}

/**
 * Get popular models (recommended for general use)
 *
 * @returns {Array} Array of popular models
 */
function getPopularModels() {
  const popularIds = [
    'google/gemini-2.0-flash-001',
    'anthropic/claude-3.5-sonnet',
    'openai/gpt-4-turbo',
    'meta-llama/llama-3.3-70b-instruct',
    'mistralai/mistral-large',
    'google/gemini-2.5-pro',
    'anthropic/claude-3-haiku',
    'openai/gpt-3.5-turbo'
  ];

  return popularIds
    .map(id => getModelById(id))
    .filter(model => model !== null);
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
    : `$${model.pricing.prompt}/1M tokens`;

  return `${model.name} (${pricing})`;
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
  getPopularModels,
  formatModelDisplay
};
