import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'civicconnect.db');

let mode = 'sqlite';
let sqliteDb = null;
let pgPool = null;

function convertPgPlaceholdersToSqlite(sql, params = []) {
  const expandedParams = [];
  const convertedSql = sql.replace(/\$(\d+)/g, (_match, numStr) => {
    const idx = Number(numStr) - 1;
    expandedParams.push(params[idx]);
    return '?';
  });
  return { convertedSql, expandedParams };
}

export async function initDatabase() {
  if (process.env.DATABASE_URL) {
    try {
      const { Pool } = pg;
      pgPool = new Pool({ connectionString: process.env.DATABASE_URL });
      await pgPool.query('SELECT 1');
      const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
      await pgPool.query(schemaSql);
      mode = 'postgres';
      console.log('[DB] Connected to PostgreSQL + PostGIS');
      return mode;
    } catch (err) {
      console.warn('[DB] PostgreSQL connection failed, falling back to embedded SQLite:', err.message);
      pgPool = null;
    }
  }

  fs.mkdirSync(DATA_DIR, { recursive: true });
  sqliteDb = new DatabaseSync(DB_PATH);
  sqliteDb.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  sqliteDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('citizen', 'officer', 'admin')),
      preferred_language TEXT NOT NULL DEFAULT 'en' CHECK (preferred_language IN ('en', 'kn')),
      department_id TEXT,
      district_id TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS districts (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_kn TEXT NOT NULL,
      region TEXT NOT NULL,
      hq_name TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      population INTEGER DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      code TEXT UNIQUE NOT NULL,
      name_en TEXT NOT NULL,
      name_kn TEXT NOT NULL,
      description_en TEXT NOT NULL,
      description_kn TEXT NOT NULL,
      category TEXT NOT NULL,
      sla_hours INTEGER NOT NULL DEFAULT 72,
      helpline TEXT,
      icon TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      tracking_id TEXT UNIQUE NOT NULL,
      citizen_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      department_id TEXT NOT NULL REFERENCES departments(id),
      priority TEXT NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
      status TEXT NOT NULL DEFAULT 'Submitted' CHECK (
        status IN ('Submitted', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Citizen Verified', 'Reopened')
      ),
      area_type TEXT NOT NULL CHECK (area_type IN ('rural', 'urban')),
      district_id TEXT NOT NULL REFERENCES districts(id),
      taluk TEXT NOT NULL,
      hobli TEXT NOT NULL,
      locality_name TEXT NOT NULL,
      local_body TEXT NOT NULL,
      ward TEXT NOT NULL,
      address_landmark TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      ai_classification TEXT,
      ai_image_analysis TEXT,
      duplicate_of_id TEXT,
      assigned_officer_id TEXT REFERENCES users(id),
      field_worker_name TEXT,
      field_worker_phone TEXT,
      resolution_notes TEXT,
      citizen_rating INTEGER,
      citizen_feedback TEXT,
      reopen_reason TEXT,
      is_escalated INTEGER NOT NULL DEFAULT 0,
      escalated_reason TEXT,
      sla_deadline TEXT NOT NULL,
      resolved_at TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_district ON complaints(district_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_department ON complaints(department_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);

    CREATE TABLE IF NOT EXISTS complaint_media (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
      uploaded_by TEXT REFERENCES users(id),
      media_stage TEXT NOT NULL CHECK (media_stage IN ('evidence', 'before', 'after')),
      media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
      file_path TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size_bytes INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS complaint_status_history (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
      from_status TEXT,
      to_status TEXT NOT NULL,
      changed_by TEXT REFERENCES users(id),
      remarks TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS public_projects (
      id TEXT PRIMARY KEY,
      title_en TEXT NOT NULL,
      title_kn TEXT NOT NULL,
      department_id TEXT NOT NULL REFERENCES departments(id),
      district_id TEXT NOT NULL REFERENCES districts(id),
      locality_name TEXT NOT NULL,
      area_type TEXT NOT NULL CHECK (area_type IN ('rural', 'urban')),
      budget_lakhs REAL NOT NULL,
      completion_date TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      summary_en TEXT NOT NULL,
      is_demo INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      complaint_id TEXT REFERENCES complaints(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT REFERENCES users(id),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      metadata TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  mode = 'sqlite';
  console.log(`[DB] Embedded SQLite ready at ${DB_PATH}`);
  return mode;
}

export function getDbMode() {
  return mode;
}

export async function queryAll(sql, params = []) {
  if (mode === 'postgres') {
    const res = await pgPool.query(sql, params);
    return res.rows;
  }
  const { convertedSql, expandedParams } = convertPgPlaceholdersToSqlite(sql, params);
  const stmt = sqliteDb.prepare(convertedSql);
  return stmt.all(...expandedParams);
}

export async function queryOne(sql, params = []) {
  if (mode === 'postgres') {
    const res = await pgPool.query(sql, params);
    return res.rows[0] || null;
  }
  const { convertedSql, expandedParams } = convertPgPlaceholdersToSqlite(sql, params);
  const stmt = sqliteDb.prepare(convertedSql);
  return stmt.get(...expandedParams) || null;
}

export async function execute(sql, params = []) {
  if (mode === 'postgres') {
    const res = await pgPool.query(sql, params);
    return { changes: res.rowCount };
  }
  const { convertedSql, expandedParams } = convertPgPlaceholdersToSqlite(sql, params);
  const stmt = sqliteDb.prepare(convertedSql);
  return stmt.run(...expandedParams);
}
