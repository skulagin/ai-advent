/**
 * Database Module
 *
 * SQLite database setup for long-term memory persistence
 * Handles user messages, context summaries, and settings
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Ensure data directory exists
const dataDir = path.join(__dirname, '../../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize SQLite database
const dbPath = path.join(dataDir, 'chatbot.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL');

/**
 * Initialize database tables
 */
function initializeDatabase() {
  // Create messages table
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant', 'system')),
      content TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      is_archived INTEGER DEFAULT 0
    )
  `);

  // Create index on user_id for faster lookups
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(user_id)
  `);

  // Create index on user_id and is_archived for efficient queries
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_messages_user_archived ON messages(user_id, is_archived)
  `);

  // Create memory table for context summaries and settings
  db.exec(`
    CREATE TABLE IF NOT EXISTS memory (
      user_id TEXT PRIMARY KEY,
      context_summary TEXT,
      last_compressed_at DATETIME,
      is_memory_enabled INTEGER DEFAULT 1,
      compression_threshold INTEGER DEFAULT 10,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('[DB] Database initialized successfully');
}

/**
 * Get or create memory settings for a user
 *
 * @param {string} userId - User identifier
 * @returns {Object} Memory settings object
 */
function getMemorySettings(userId) {
  const stmt = db.prepare(`
    SELECT * FROM memory WHERE user_id = ?
  `);

  let settings = stmt.get(userId);

  if (!settings) {
    // Create default settings for new user
    const insertStmt = db.prepare(`
      INSERT INTO memory (user_id, is_memory_enabled, compression_threshold)
      VALUES (?, 1, 10)
    `);
    insertStmt.run(userId);

    settings = {
      user_id: userId,
      context_summary: null,
      last_compressed_at: null,
      is_memory_enabled: 1,
      compression_threshold: 10
    };
  }

  return {
    userId: settings.user_id,
    contextSummary: settings.context_summary,
    lastCompressedAt: settings.last_compressed_at,
    isMemoryEnabled: Boolean(settings.is_memory_enabled),
    compressionThreshold: settings.compression_threshold || 10
  };
}

/**
 * Update memory enabled flag for a user
 *
 * @param {string} userId - User identifier
 * @param {boolean} enabled - Whether memory is enabled
 * @returns {boolean} Success status
 */
function setMemoryEnabled(userId, enabled) {
  try {
    const stmt = db.prepare(`
      INSERT INTO memory (user_id, is_memory_enabled)
      VALUES (?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        is_memory_enabled = excluded.is_memory_enabled,
        updated_at = CURRENT_TIMESTAMP
    `);
    stmt.run(userId, enabled ? 1 : 0);
    return true;
  } catch (error) {
    console.error('[DB] Error setting memory enabled:', error);
    return false;
  }
}

/**
 * Update compression threshold for a user
 *
 * @param {string} userId - User identifier
 * @param {number} threshold - Compression threshold
 * @returns {boolean} Success status
 */
function setCompressionThreshold(userId, threshold) {
  try {
    const stmt = db.prepare(`
      INSERT INTO memory (user_id, compression_threshold)
      VALUES (?, ?)
      ON CONFLICT(user_id) DO UPDATE SET
        compression_threshold = excluded.compression_threshold,
        updated_at = CURRENT_TIMESTAMP
    `);
    stmt.run(userId, threshold);
    return true;
  } catch (error) {
    console.error('[DB] Error setting compression threshold:', error);
    return false;
  }
}

/**
 * Save context summary for a user
 *
 * @param {string} userId - User identifier
 * @param {string} summary - Context summary text
 * @returns {boolean} Success status
 */
function saveContextSummary(userId, summary) {
  try {
    const stmt = db.prepare(`
      INSERT INTO memory (user_id, context_summary, last_compressed_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(user_id) DO UPDATE SET
        context_summary = excluded.context_summary,
        last_compressed_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    `);
    stmt.run(userId, summary);
    return true;
  } catch (error) {
    console.error('[DB] Error saving context summary:', error);
    return false;
  }
}

/**
 * Get context summary for a user
 *
 * @param {string} userId - User identifier
 * @returns {string|null} Context summary or null
 */
function getContextSummary(userId) {
  const stmt = db.prepare(`
    SELECT context_summary FROM memory WHERE user_id = ?
  `);
  const result = stmt.get(userId);
  return result ? result.context_summary : null;
}

/**
 * Save a message to the database
 *
 * @param {string} userId - User identifier
 * @param {string} role - Message role (user, assistant, system)
 * @param {string} content - Message content
 * @returns {number} Inserted message ID
 */
function saveMessage(userId, role, content) {
  try {
    const stmt = db.prepare(`
      INSERT INTO messages (user_id, role, content)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(userId, role, content);
    return result.lastInsertRowid;
  } catch (error) {
    console.error('[DB] Error saving message:', error);
    return null;
  }
}

/**
 * Get recent messages for a user (non-archived)
 *
 * @param {string} userId - User identifier
 * @param {number} limit - Maximum number of messages to return
 * @returns {Array} Array of message objects
 */
function getRecentMessages(userId, limit = 10) {
  const stmt = db.prepare(`
    SELECT id, role, content, timestamp
    FROM messages
    WHERE user_id = ? AND is_archived = 0
    ORDER BY id ASC
  `);
  const messages = stmt.all(userId);

  // Return only the last N messages
  return messages.slice(-limit);
}

/**
 * Get message count for a user (non-archived)
 *
 * @param {string} userId - User identifier
 * @returns {number} Message count
 */
function getMessageCount(userId) {
  const stmt = db.prepare(`
    SELECT COUNT(*) as count FROM messages
    WHERE user_id = ? AND is_archived = 0
  `);
  const result = stmt.get(userId);
  return result ? result.count : 0;
}

/**
 * Get all non-archived messages for a user (for summarization)
 *
 * @param {string} userId - User identifier
 * @returns {Array} Array of message objects
 */
function getAllActiveMessages(userId) {
  const stmt = db.prepare(`
    SELECT id, role, content, timestamp
    FROM messages
    WHERE user_id = ? AND is_archived = 0
    ORDER BY id ASC
  `);
  return stmt.all(userId);
}

/**
 * Archive messages by IDs (keep them but mark as archived)
 *
 * @param {Array<number>} messageIds - Array of message IDs to archive
 * @returns {boolean} Success status
 */
function archiveMessages(messageIds) {
  if (!messageIds || messageIds.length === 0) return true;

  try {
    const placeholders = messageIds.map(() => '?').join(',');
    const stmt = db.prepare(`
      UPDATE messages SET is_archived = 1
      WHERE id IN (${placeholders})
    `);
    stmt.run(...messageIds);
    return true;
  } catch (error) {
    console.error('[DB] Error archiving messages:', error);
    return false;
  }
}

/**
 * Delete archived messages for a user (to save space)
 *
 * @param {string} userId - User identifier
 * @returns {number} Number of deleted messages
 */
function deleteArchivedMessages(userId) {
  try {
    const stmt = db.prepare(`
      DELETE FROM messages
      WHERE user_id = ? AND is_archived = 1
    `);
    const result = stmt.run(userId);
    return result.changes;
  } catch (error) {
    console.error('[DB] Error deleting archived messages:', error);
    return 0;
  }
}

/**
 * Clear all messages and summary for a user
 *
 * @param {string} userId - User identifier
 * @returns {boolean} Success status
 */
function clearUserHistory(userId) {
  try {
    // Delete all messages
    const deleteMessagesStmt = db.prepare(`
      DELETE FROM messages WHERE user_id = ?
    `);
    deleteMessagesStmt.run(userId);

    // Clear context summary but keep settings
    const clearSummaryStmt = db.prepare(`
      UPDATE memory SET
        context_summary = NULL,
        last_compressed_at = NULL,
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = ?
    `);
    clearSummaryStmt.run(userId);

    return true;
  } catch (error) {
    console.error('[DB] Error clearing user history:', error);
    return false;
  }
}

/**
 * Get user statistics
 *
 * @param {string} userId - User identifier
 * @returns {Object} Statistics object
 */
function getUserStats(userId) {
  const activeCount = db.prepare(`
    SELECT COUNT(*) as count FROM messages
    WHERE user_id = ? AND is_archived = 0
  `).get(userId);

  const archivedCount = db.prepare(`
    SELECT COUNT(*) as count FROM messages
    WHERE user_id = ? AND is_archived = 1
  `).get(userId);

  const settings = getMemorySettings(userId);

  return {
    activeMessages: activeCount ? activeCount.count : 0,
    archivedMessages: archivedCount ? archivedCount.count : 0,
    hasSummary: Boolean(settings.contextSummary),
    isMemoryEnabled: settings.isMemoryEnabled,
    compressionThreshold: settings.compressionThreshold
  };
}

/**
 * Close database connection (for graceful shutdown)
 */
function closeDatabase() {
  try {
    db.close();
    console.log('[DB] Database connection closed');
  } catch (error) {
    console.error('[DB] Error closing database:', error);
  }
}

// Initialize database on module load
initializeDatabase();

module.exports = {
  db,
  getMemorySettings,
  setMemoryEnabled,
  setCompressionThreshold,
  saveContextSummary,
  getContextSummary,
  saveMessage,
  getRecentMessages,
  getMessageCount,
  getAllActiveMessages,
  archiveMessages,
  deleteArchivedMessages,
  clearUserHistory,
  getUserStats,
  closeDatabase
};
