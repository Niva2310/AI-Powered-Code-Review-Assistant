import initSqlJs from "sql.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "codeguardian.db");

let db;

export const initDb = async () => {
  const SQL = await initSqlJs();

  // Load existing DB file or create fresh
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Create schema
  db.run(`
    CREATE TABLE IF NOT EXISTS commits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commit_id TEXT UNIQUE NOT NULL,
      developer TEXT NOT NULL DEFAULT 'unknown',
      repo TEXT NOT NULL,
      message TEXT DEFAULT '',
      url TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS pull_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pr_id TEXT UNIQUE NOT NULL,
      repo TEXT NOT NULL,
      title TEXT DEFAULT '',
      developer TEXT NOT NULL DEFAULT 'unknown',
      state TEXT DEFAULT 'open',
      created_at TEXT DEFAULT (datetime('now')),
      merged_at TEXT,
      url TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS ai_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      commit_id TEXT NOT NULL,
      repo TEXT NOT NULL,
      developer TEXT DEFAULT 'unknown',
      review_text TEXT DEFAULT '',
      score INTEGER DEFAULT 0,
      issues_count INTEGER DEFAULT 0,
      suggestions_count INTEGER DEFAULT 0,
      reviewed_at TEXT DEFAULT (datetime('now'))
    );
  `);

  saveDb();
  console.log(`📦 SQLite (sql.js) database ready at ${DB_PATH}`);
};

// Save DB to disk after every write
export const saveDb = () => {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
};

// Helper: run a write statement and persist
export const run = (sql, params = []) => {
  db.run(sql, params);
  saveDb();
};

// Helper: get all rows from a SELECT
export const all = (sql, params = []) => {
  const stmt = db.prepare(sql);
  const rows = [];
  if (params.length) stmt.bind(params);
  while (stmt.step()) rows.push(stmt.getAsObject());
  stmt.free();
  return rows;
};

// Helper: get single row
export const get = (sql, params = []) => {
  const rows = all(sql, params);
  return rows[0] || null;
};
