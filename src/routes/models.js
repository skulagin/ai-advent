/**
 * Models Route
 *
 * Handles model discovery and metadata endpoints
 */

const express = require('express');
const router = express.Router();
const {
  MODELS,
  getPopularModels,
  getFreeModels,
  getModelsByProvider,
  formatModelDisplay
} = require('../../config/models');
const { asyncHandler } = require('../middleware/errorHandler');

/**
 * GET /api/models
 *
 * Get available models from OpenRouter API and merge with local metadata
 */
router.get('/', asyncHandler(async (req, res) => {
  try {
    // Fetch available models from OpenRouter
    const response = await fetch('https://openrouter.ai/api/v1/models', {
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
      }
    });

    if (!response.ok) {
      console.error(`[Models] OpenRouter API error: ${response.status}`);
      // Fallback to local model list if API fails
      return res.json({
        data: MODELS,
        source: 'local',
        message: 'Using local model list (API unavailable)'
      });
    }

    const data = await response.json();

    // Merge OpenRouter data with local metadata
    const enrichedModels = data.data.map(apiModel => {
      const localModel = MODELS.find(m => m.id === apiModel.id);
      return {
        ...apiModel,
        ...(localModel || {}), // Merge local metadata if available
        displayName: localModel ? formatModelDisplay(localModel) : apiModel.name
      };
    });

    res.json({
      data: enrichedModels,
      source: 'openrouter',
      total: enrichedModels.length
    });
  } catch (error) {
    console.error('[Models] Error fetching models:', error);
    // Fallback to local model list
    res.json({
      data: MODELS,
      source: 'local',
      message: 'Using local model list (error fetching from API)'
    });
  }
}));

/**
 * GET /api/models/popular
 *
 * Get curated list of popular models
 */
router.get('/popular', (req, res) => {
  const popularModels = getPopularModels();
  res.json({
    data: popularModels,
    total: popularModels.length,
    source: 'local'
  });
});

/**
 * GET /api/models/free
 *
 * Get free models
 */
router.get('/free', (req, res) => {
  const freeModels = getFreeModels();
  res.json({
    data: freeModels,
    total: freeModels.length,
    source: 'local'
  });
});

/**
 * GET /api/models/by-provider/:provider
 *
 * Get models by provider
 */
router.get('/by-provider/:provider', (req, res) => {
  const { provider } = req.params;
  const models = getModelsByProvider(provider);

  res.json({
    data: models,
    provider: provider,
    total: models.length,
    source: 'local'
  });
});

module.exports = router;
