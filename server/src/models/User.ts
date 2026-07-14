import { db } from "../db/index.js";
import { v4 as uuid } from "uuid";

export interface User {
  id: string;
  username: string;
  created_at: string;
  last_seen_at: string | null;
}

const findByUsernameStmt = db.prepare("SELECT * FROM users WHERE username = ?");
const findByIdStmt = db.prepare("SELECT * FROM users WHERE id = ?");
const insertStmt = db.prepare("INSERT INTO users (id, username) VALUES (?, ?)");
const touchLastSeenStmt = db.prepare(
  "UPDATE users SET last_seen_at = datetime('now') WHERE id = ?"
);
const listAllStmt = db.prepare("SELECT * FROM users ORDER BY username");

export const UserModel = {
  findByUsername(username: string): User | undefined {
    return findByUsernameStmt.get(username) as unknown as User | undefined;
  },

  findById(id: string): User | undefined {
    return findByIdStmt.get(id) as unknown as User | undefined;
  },

  /**
   * v1 auth is username-only (no password), per product decision.
   * Creates the user if they don't exist yet, otherwise returns
   * the existing user — so "login" and "register" collapse into
   * one idempotent operation.
   */
  findOrCreate(username: string): User {
    const existing = findByUsernameStmt.get(username) as unknown as User | undefined;
    if (existing) return existing;

    const id = uuid();
    insertStmt.run(id, username);
    return findByIdStmt.get(id) as unknown as User;
  },

  touchLastSeen(id: string): void {
    touchLastSeenStmt.run(id);
  },

  listAll(): User[] {
    return listAllStmt.all() as unknown as User[];
  },
};
