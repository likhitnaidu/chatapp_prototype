import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { config } from "../config/index.js";

/**
 * Why node:sqlite instead of better-sqlite3:
 * better-sqlite3 is a native addon that must be compiled per-platform.
 * Node 22+ ships an experimental built-in SQLite driver with the same
 * synchronous, prepared-statement style API and zero native deps to
 * install or rebuild. For a local-first MVP this removes an entire
 * class of "works on my machine" install failures. If/when this app
 * grows past SQLite (see Future Scalability), the swap target is
 * Postgres either way, so nothing here is a wasted choice.
 */

const dataDir = path.dirname(config.dbPath);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

export const db = new DatabaseSync(config.dbPath);

db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

/**
 * Schema overview
 * ----------------
 * users          - one row per registered username
 * conversations  - a 1:1 or group thread; v1 only uses 1:1 but the
 *                  shape supports groups later (see conversation_members)
 * conversation_members - join table, who belongs to which conversation
 * messages       - the actual chat messages, FK'd to conversation + sender
 *
 * Why this shape instead of a flat "messages(from, to)" table:
 * a conversation_id lets us add group chats later (Future Scalability
 * section in the spec) without changing the messages table at all —
 * we'd only add more rows to conversation_members.
 */
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    last_seen_at  TEXT
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id          TEXT PRIMARY KEY,
    is_group    INTEGER NOT NULL DEFAULT 0,
    title       TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS conversation_members (
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at       TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (conversation_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id              TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body            TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    status          TEXT NOT NULL DEFAULT 'sent'
  );

  CREATE INDEX IF NOT EXISTS idx_messages_conversation_time
    ON messages (conversation_id, created_at);

  CREATE INDEX IF NOT EXISTS idx_members_user
    ON conversation_members (user_id);

  CREATE INDEX IF NOT EXISTS idx_messages_body
    ON messages (body);
`);
