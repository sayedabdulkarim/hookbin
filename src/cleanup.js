const { cleanupOldData } = require('./db');

const CLEANUP_INTERVAL = 60 * 60 * 1000; // 1 hour
const TTL_SECONDS = 24 * 60 * 60; // 24 hours

function startCleanup() {
  // Run immediately on start
  runCleanup();
  // Then every hour
  setInterval(runCleanup, CLEANUP_INTERVAL);
}

function runCleanup() {
  try {
    const deleted = cleanupOldData(TTL_SECONDS);
    if (deleted > 0) {
      console.log(`[cleanup] Deleted ${deleted} expired bins`);
    }
  } catch (err) {
    console.error('[cleanup] Error:', err.message);
  }
}

module.exports = { startCleanup };
