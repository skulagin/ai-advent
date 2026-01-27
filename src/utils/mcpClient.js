/**
 * MCP Client Utility
 *
 * Initializes a Model Context Protocol client and provides
 * methods to interact with MCP-compatible tool servers.
 */

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');

// Default command for the local MCP server (placeholder for testing)
const MCP_SERVER_COMMAND = process.env.MCP_SERVER_COMMAND || 'mcp-server';
const MCP_SERVER_ARGS = process.env.MCP_SERVER_ARGS
  ? process.env.MCP_SERVER_ARGS.split(',')
  : [];

/**
 * Create and connect an MCP client via StdioClientTransport
 *
 * @returns {Client} Connected MCP client instance
 */
async function createClient() {
  const transport = new StdioClientTransport({
    command: MCP_SERVER_COMMAND,
    args: MCP_SERVER_ARGS
  });

  const client = new Client({
    name: 'simple-chatbot-mcp-client',
    version: '1.0.0'
  });

  await client.connect(transport);
  return client;
}

/**
 * Connect to the MCP server and retrieve the list of available tools
 *
 * @returns {Promise<Array>} List of tools from the MCP server
 */
async function getAvailableTools() {
  const client = await createClient();

  try {
    const { tools } = await client.listTools();
    return tools;
  } finally {
    await client.close();
  }
}

/**
 * Verify connectivity to the default MCP server
 *
 * @returns {Promise<boolean>} True if the server is reachable
 */
async function verifyConnection() {
  try {
    const client = await createClient();
    await client.close();
    return true;
  } catch {
    return false;
  }
}

/**
 * Convert MCP tools to OpenAI-compatible function tool format
 *
 * @param {Array} mcpTools - Tools from MCP listTools()
 * @returns {Array} OpenAI-style tool definitions
 */
function convertToolsToOpenAIFormat(mcpTools) {
  return mcpTools.map(tool => ({
    type: 'function',
    function: {
      name: tool.name,
      description: tool.description || '',
      parameters: tool.inputSchema || { type: 'object', properties: {} }
    }
  }));
}

/**
 * Execute a tool call against the MCP server
 *
 * @param {Client} client - Connected MCP client
 * @param {string} name - Tool name
 * @param {Object} args - Tool arguments
 * @returns {Promise<string>} Tool result as a string
 */
async function executeTool(client, name, args) {
  const result = await client.callTool({ name, arguments: args });

  // MCP returns content as an array of content blocks
  if (Array.isArray(result.content)) {
    return result.content
      .filter(block => block.type === 'text')
      .map(block => block.text)
      .join('\n');
  }

  return String(result.content || '');
}

module.exports = {
  createClient,
  getAvailableTools,
  verifyConnection,
  convertToolsToOpenAIFormat,
  executeTool
};
