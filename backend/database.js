const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'crm.db');
const sqlite = new sqlite3.Database(DB_PATH);

// Promisify helpers
sqlite.run = (function(original) {
  return function(sql, params = []) {
    return new Promise((resolve, reject) => {
      original.call(this, sql, params, function(err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  };
})(sqlite.run);

sqlite.get = (function(original) {
  return function(sql, params = []) {
    return new Promise((resolve, reject) => {
      original.call(this, sql, params, (err, row) => {
        if (err) reject(err); else resolve(row);
      });
    });
  };
})(sqlite.get);

sqlite.all = (function(original) {
  return function(sql, params = []) {
    return new Promise((resolve, reject) => {
      original.call(this, sql, params, (err, rows) => {
        if (err) reject(err); else resolve(rows);
      });
    });
  };
})(sqlite.all);

sqlite.exec = (function(original) {
  return function(sql) {
    return new Promise((resolve, reject) => {
      original.call(this, sql, (err) => {
        if (err) reject(err); else resolve();
      });
    });
  };
})(sqlite.exec);

// Initialize tables
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    product_purchased TEXT NOT NULL,
    purchase_date TEXT,
    next_reminder_date TEXT,
    notes TEXT,
    reminder_sent INTEGER DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_reminder_date ON customers(next_reminder_date);
  CREATE INDEX IF NOT EXISTS idx_phone ON customers(phone_number);
  CREATE TABLE IF NOT EXISTS reminder_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER,
    message_sent TEXT,
    sent_at TEXT DEFAULT (datetime('now')),
    status TEXT DEFAULT 'sent',
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );
`).then(() => console.log('✅ Database initialized at', DB_PATH))
  .catch(err => console.error('DB init error:', err));

module.exports = sqlite;
