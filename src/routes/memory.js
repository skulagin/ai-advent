/**
 * Memory Routes
 *
 * Handles long-term memory settings and history management
 * Includes endpoints for toggling memory, clearing history, and getting stats
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const {
  getMemorySettings,
  setMemoryEnabled,
  setCompressionThreshold,
  clearUserHistory,
  getUserStats,
  getContextSummary,
  getRecentMessages
} = require('../utils/db');

/**
 * GET /api/memory/settings
 *
 * Get memory settings for the current user
 */
router.get('/settings', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const settings = getMemorySettings(userId);

  res.json({
    success: true,
    data: settings
  });
}));

/**
 * PATCH /api/memory/settings
 *
 * Update memory settings for the current user
 *
 * Request body:
 * - isMemoryEnabled (boolean, optional): Enable/disable long-term memory
 * - compressionThreshold (number, optional): Number of messages before compression
 */
router.patch('/settings', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const { isMemoryEnabled, compressionThreshold } = req.body;

  let updated = false;

  if (typeof isMemoryEnabled === 'boolean') {
    setMemoryEnabled(userId, isMemoryEnabled);
    updated = true;
    console.log(`[Memory] User ${userId.substring(0, 8)}... memory ${isMemoryEnabled ? 'enabled' : 'disabled'}`);
  }

  if (typeof compressionThreshold === 'number' && compressionThreshold >= 4 && compressionThreshold <= 50) {
    setCompressionThreshold(userId, compressionThreshold);
    updated = true;
    console.log(`[Memory] User ${userId.substring(0, 8)}... compression threshold set to ${compressionThreshold}`);
  }

  if (!updated) {
    return res.status(400).json({
      success: false,
      error: 'No valid settings provided'
    });
  }

  const settings = getMemorySettings(userId);

  res.json({
    success: true,
    data: settings
  });
}));

/**
 * GET /api/memory/stats
 *
 * Get memory statistics for the current user
 */
router.get('/stats', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const stats = getUserStats(userId);

  res.json({
    success: true,
    data: stats
  });
}));

/**
 * GET /api/memory/history
 *
 * Get conversation history for the current user
 * Returns context summary and recent messages
 */
router.get('/history', asyncHandler(async (req, res) => {
  const userId = req.userId;
  const settings = getMemorySettings(userId);

  if (!settings.isMemoryEnabled) {
    return res.json({
      success: true,
      data: {
        contextSummary: null,
        messages: [],
        isMemoryEnabled: false
      }
    });
  }

  const contextSummary = getContextSummary(userId);
  const messages = getRecentMessages(userId, 20); // Get last 20 messages

  res.json({
    success: true,
    data: {
      contextSummary,
      messages: messages.map(m => ({
        role: m.role,
        content: m.content,
        timestamp: m.timestamp
      })),
      isMemoryEnabled: true
    }
  });
}));

/**
 * DELETE /api/memory/history
 *
 * Clear all conversation history and summaries for the current user
 */
router.delete('/history', asyncHandler(async (req, res) => {
  const userId = req.userId;

  const success = clearUserHistory(userId);

  if (!success) {
    return res.status(500).json({
      success: false,
      error: 'Failed to clear history'
    });
  }

  console.log(`[Memory] User ${userId.substring(0, 8)}... history cleared`);

  res.json({
    success: true,
    message: 'History cleared successfully'
  });
}));

module.exports = router;
