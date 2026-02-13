const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'hookbin.db');

// Ensure data directory exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read/write performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS bins (
    id TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bin_id TEXT NOT NULL,
    method TEXT NOT NULL,
    path TEXT,
    headers TEXT NOT NULL,
    query TEXT,
    body TEXT,
    content_type TEXT,
    ip TEXT,
    size INTEGER DEFAULT 0,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (bin_id) REFERENCES bins(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_requests_bin_id ON requests(bin_id);
  CREATE INDEX IF NOT EXISTS idx_requests_created_at ON requests(created_at);
`);

// Prepared statements
const stmts = {
  createBin: db.prepare('INSERT INTO bins (id, created_at) VALUES (?, ?)'),
  getBin: db.prepare('SELECT * FROM bins WHERE id = ?'),
  saveRequest: db.prepare(`
    INSERT INTO requests (bin_id, method, path, headers, query, body, content_type, ip, size, created_at)
    VALUES (@bin_id, @method, @path, @headers, @query, @body, @content_type, @ip, @size, @created_at)
  `),
  getRequests: db.prepare('SELECT * FROM requests WHERE bin_id = ? ORDER BY created_at DESC LIMIT 100'),
  deleteOldBins: db.prepare('DELETE FROM bins WHERE created_at < ?'),
};

function createBin(id) {
  const now = Math.floor(Date.now() / 1000);
  stmts.createBin.run(id, now);
  return { id, created_at: now };
}

function getBin(id) {
  return stmts.getBin.get(id);
}

function saveRequest(data) {
  const info = stmts.saveRequest.run(data);
  return { id: info.lastInsertRowid, ...data };
}

function getRequests(binId) {
  return stmts.getRequests.all(binId);
}

function cleanupOldData(ttlSeconds = 24 * 60 * 60) {
  const cutoff = Math.floor(Date.now() / 1000) - ttlSeconds;
  const result = stmts.deleteOldBins.run(cutoff);
  return result.changes;
}

module.exports = { createBin, getBin, saveRequest, getRequests, cleanupOldData };
