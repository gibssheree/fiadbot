const { historyMaxEntries } = require("../config/config");

let entries = [];
let nextId = 1;

/**
 * Add a new conversation entry to history
 * @param {Object} data - Entry data
 * @param {string} data.sender - Sender phone number
 * @param {string|null} data.name - Sender name
 * @param {string} data.question - User question
 * @param {string} data.reply - Bot reply
 */
function addEntry(data) {
  const entry = {
    id: nextId++,
    sender: data.sender,
    name: data.name || null,
    question: data.question,
    reply: data.reply,
    timestamp: new Date().toISOString(),
  };

  entries.unshift(entry);

  // Keep only the latest entries based on max limit
  if (entries.length > historyMaxEntries) {
    entries = entries.slice(0, historyMaxEntries);
  }

  return entry;
}

/**
 * Get all history entries
 * @returns {Array} Array of history entries
 */
function getEntries() {
  return entries;
}

/**
 * Delete a specific entry by ID
 * @param {number} id - Entry ID to delete
 * @returns {boolean} True if deleted, false if not found
 */
function deleteEntry(id) {
  const initialLength = entries.length;
  entries = entries.filter((entry) => entry.id !== id);
  return entries.length < initialLength;
}

/**
 * Clear all history entries
 */
function clearHistory() {
  entries = [];
  nextId = 1;
}

module.exports = {
  addEntry,
  getEntries,
  deleteEntry,
  clearHistory,
};
