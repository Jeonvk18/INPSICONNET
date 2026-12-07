import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.databaseFile), { recursive: true });

export const db = new DatabaseSync(config.databaseFile);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA busy_timeout = 5000;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre        TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    rol           TEXT NOT NULL DEFAULT 'editor' CHECK (rol IN ('admin', 'editor', 'usuario')),
    activo        INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    last_login_at TEXT
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    csrf_token TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions (token_hash);
  CREATE INDEX IF NOT EXISTS idx_sessions_user  ON sessions (user_id);

  CREATE TABLE IF NOT EXISTS login_attempts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    email      TEXT NOT NULL,
    ip         TEXT NOT NULL,
    success    INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts (email, ip, created_at);

  CREATE TABLE IF NOT EXISTS estrategias (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria   TEXT NOT NULL CHECK (categoria IN ('autismo', 'intelectual', 'visual', 'auditiva', 'motriz', 'tdah')),
    titulo      TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    orden       INTEGER NOT NULL DEFAULT 0,
    activo      INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS pausas (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo      TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    duracion    TEXT NOT NULL DEFAULT '1 minuto',
    orden       INTEGER NOT NULL DEFAULT 0,
    activo      INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS recursos (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    titulo      TEXT NOT NULL,
    descripcion TEXT NOT NULL,
    url         TEXT,
    orden       INTEGER NOT NULL DEFAULT 0,
    activo      INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS mensajes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre     TEXT NOT NULL,
    email      TEXT NOT NULL,
    mensaje    TEXT NOT NULL,
    leido      INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
`);

/**
 * Bases de datos creadas antes del área personal tienen el rol limitado a
 * admin/editor. Se recrea la tabla para permitir el rol "usuario" sin perder datos.
 */
function migrarRolUsuario() {
  const fila = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'")
    .get();
  if (!fila?.sql || fila.sql.includes("'usuario'")) return;

  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN;
    CREATE TABLE users_nuevo (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre        TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      rol           TEXT NOT NULL DEFAULT 'editor' CHECK (rol IN ('admin', 'editor', 'usuario')),
      activo        INTEGER NOT NULL DEFAULT 1,
      created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
      last_login_at TEXT
    );
    INSERT INTO users_nuevo (id, nombre, email, password_hash, rol, activo, created_at, updated_at, last_login_at)
      SELECT id, nombre, email, password_hash, rol, activo, created_at, updated_at, last_login_at FROM users;
    DROP TABLE users;
    ALTER TABLE users_nuevo RENAME TO users;
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);

  const problemas = db.prepare('PRAGMA foreign_key_check').all();
  if (problemas.length) {
    console.warn('[db] Aviso: claves foráneas inconsistentes tras la migración.', problemas);
  }
}

migrarRolUsuario();

/**
 * Ejecuta varias operaciones como una sola transacción.
 * Útil cuando se comprueba algo y se escribe según el resultado (evita carreras).
 */
export function transaccion(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultado = fn();
    db.exec('COMMIT');
    return resultado;
  } catch (error) {
    try {
      db.exec('ROLLBACK');
    } catch {
      // la transacción ya se cerró
    }
    throw error;
  }
}
