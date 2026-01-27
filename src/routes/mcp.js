/**
 * MCP Route
 *
 * Endpoints for interacting with Model Context Protocol servers
 */

const express = require('express');
const router = express.Router();
const { asyncHandler } = require('../middleware/errorHandler');
const { getAvailableTools } = require('../utils/mcpClient');

/**
 * GET /api/mcp/tools
 *
 * Retrieve the list of available tools from the MCP server
 */
router.get('/tools', asyncHandler(async (req, res) => {
  const tools = await getAvailableTools();

  res.json({
    data: tools,
    total: tools.length
  });
}));

module.exports = router;
