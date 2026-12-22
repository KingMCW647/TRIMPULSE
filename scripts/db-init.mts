/**
 * Creates or upgrades the SQLite database and prints a status summary.
 * Usage: npm run db:setup   (uses DATA_DIR, default ./data)
 * Safe to run any time: every statement in SCHEMA_SQL is idempotent.
 */
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA_SQL } from '../src/lib/schema.ts';

const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
fs.mkdirSync(dataDir, { recursive: true });
const file = path.join(dataDir, 'app.db');
const db = new Database(file);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');
db.exec(SCHEMA_SQL);

const tables = (
  db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[]
).map((r) => r.name);

function count(table: string): number {
  return (db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as { n: number }).n;
}

console.log(`TrimPulse database: ${file}`);
console.log(`Tables (${tables.length}): ${tables.join(', ')}`);
console.log(
  `Rows: users ${count('users')}, sessions ${count('sessions')}, projects ${count('projects')}, clips ${count('clips')}, jobs ${count('jobs')}, subscriptions ${count('subscriptions')}, contact_messages ${count('contact_messages')}`
);
db.close();
