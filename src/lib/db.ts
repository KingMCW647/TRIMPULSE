import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { isWorkersRuntime } from './runtime';
import { SCHEMA_SQL } from './schema';
import type { ClipRow, JobRow, ProjectRow, UserRow } from './types';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');

declare global {
  // eslint-disable-next-line no-var
  var __reeloraDb: Database.Database | undefined;
}

function createDb(): Database.Database {
  if (isWorkersRuntime()) {
    throw new Error('SQLite is not available in the Sites preview. Run the full Node server for accounts and projects.');
  }
  fs.mkdirSync(/*turbopackIgnore: true*/ DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, 'app.db');
  const db = new Database(file);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');
  db.exec(SCHEMA_SQL);
  // Forward migration for databases created before billing intervals existed.
  const subCols = db.prepare('PRAGMA table_info(subscriptions)').all() as { name: string }[];
  if (!subCols.some((c) => c.name === 'billing_interval')) {
    db.exec("ALTER TABLE subscriptions ADD COLUMN billing_interval TEXT NOT NULL DEFAULT 'month'");
  }
  return db;
}

export function getDb(): Database.Database {
  if (!globalThis.__reeloraDb) {
    globalThis.__reeloraDb = createDb();
  }
  return globalThis.__reeloraDb;
}

export function uid(): string {
  return randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function dataDir(): string {
  return DATA_DIR;
}

// ---- typed query helpers -------------------------------------------------

export function getUserByEmail(email: string): UserRow | undefined {
  return getDb().prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as UserRow | undefined;
}

export function getUserById(id: string): UserRow | undefined {
  return getDb().prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
}

export function countUsers(): number {
  return (getDb().prepare('SELECT COUNT(*) AS n FROM users').get() as { n: number }).n;
}

export function getProject(id: string): ProjectRow | undefined {
  return getDb().prepare('SELECT * FROM projects WHERE id = ?').get(id) as ProjectRow | undefined;
}

export function getClip(id: string): ClipRow | undefined {
  return getDb().prepare('SELECT * FROM clips WHERE id = ?').get(id) as ClipRow | undefined;
}

export function getJob(id: string): JobRow | undefined {
  return getDb().prepare('SELECT * FROM jobs WHERE id = ?').get(id) as JobRow | undefined;
}

export function listClips(projectId: string): ClipRow[] {
  return getDb()
    .prepare('SELECT * FROM clips WHERE project_id = ? ORDER BY start_sec ASC')
    .all(projectId) as ClipRow[];
}
