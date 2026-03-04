import Database from 'better-sqlite3';
import { appDataDir, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

let db: Database.Database | null = null;

export function getDatabase(): Database.Database {
  if (!db) {
    // Ensure data directory exists
    const dataDir = join(appDataDir || '.', 'agent-fabric');
    if (!existsSync(dataDir)) {
      mkdirSync(dataDir, { recursive: true });
    }

    const dbPath = join(dataDir, 'agent-fabric.db');
    db = new Database(dbPath);

    initializeTables();
  }
  return db;
}

function initializeTables(): void {
  if (!db) return;

  // Agents table
  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      role TEXT NOT NULL,
      status TEXT DEFAULT 'idle',
      capabilities TEXT,
      tools TEXT,
      current_task_id TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      last_active_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Tasks table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      description TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      priority TEXT DEFAULT 'normal',
      assigned_agent_id TEXT,
      parent_task_id TEXT,
      result TEXT,
      error TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      started_at TEXT,
      completed_at TEXT,
      FOREIGN KEY (assigned_agent_id) REFERENCES agents(id)
    )
  `);

  // Messages table
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      from_agent_id TEXT,
      to_agent_id TEXT,
      channel TEXT,
      payload TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // API Keys table
  db.exec(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id TEXT PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'user',
      rate_limit INTEGER DEFAULT 100,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      last_used_at TEXT,
      expires_at TEXT
    )
  `);

  // Audit log
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action TEXT NOT NULL,
      user_id TEXT,
      details TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_tasks_created ON tasks(created_at);
    CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
    CREATE INDEX IF NOT EXISTS idx_messages_channel ON messages(channel);
  `);
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

// Agent persistence
export const agentPersistence = {
  save(agent: any): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO agents (id, name, type, role, status, capabilities, tools, current_task_id, created_at, last_active_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      agent.id,
      agent.name,
      agent.type,
      agent.role,
      agent.status,
      JSON.stringify(agent.capabilities),
      JSON.stringify(agent.tools),
      agent.currentTaskId,
      agent.createdAt,
      agent.lastActiveAt
    );
  },

  getAll(): any[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM agents').all() as any[];
    return rows.map(row => ({
      ...row,
      capabilities: JSON.parse(row.capabilities || '[]'),
      tools: JSON.parse(row.tools || '[]'),
    }));
  },

  getById(id: string): any | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM agents WHERE id = ?').get(id) as any;
    if (!row) return null;
    return {
      ...row,
      capabilities: JSON.parse(row.capabilities || '[]'),
      tools: JSON.parse(row.tools || '[]'),
    };
  },

  delete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM agents WHERE id = ?').run(id);
  },
};

// Task persistence
export const taskPersistence = {
  save(task: any): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO tasks (id, description, status, priority, assigned_agent_id, parent_task_id, result, error, created_at, started_at, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      task.id,
      task.description,
      task.status,
      task.priority,
      task.assignedAgentId,
      task.parentTaskId,
      task.result ? JSON.stringify(task.result) : null,
      task.error,
      task.createdAt,
      task.startedAt,
      task.completedAt
    );
  },

  getAll(limit = 100): any[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM tasks ORDER BY created_at DESC LIMIT ?').all(limit) as any[];
    return rows.map(row => ({
      ...row,
      result: row.result ? JSON.parse(row.result) : null,
    }));
  },

  getById(id: string): any | null {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id) as any;
    if (!row) return null;
    return {
      ...row,
      result: row.result ? JSON.parse(row.result) : null,
    };
  },

  getByStatus(status: string): any[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM tasks WHERE status = ?').all(status) as any[];
    return rows.map(row => ({
      ...row,
      result: row.result ? JSON.parse(row.result) : null,
    }));
  },
};

// Message persistence
export const messagePersistence = {
  save(message: any): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO messages (id, type, from_agent_id, to_agent_id, channel, payload, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      message.id,
      message.type,
      message.fromAgentId,
      message.toAgentId,
      message.channel,
      JSON.stringify(message.payload),
      message.timestamp
    );
  },

  getAll(limit = 100): any[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM messages ORDER BY timestamp DESC LIMIT ?').all(limit) as any[];
    return rows.map(row => ({
      ...row,
      payload: JSON.parse(row.payload || '{}'),
    }));
  },

  getByChannel(channel: string, limit = 50): any[] {
    const db = getDatabase();
    const rows = db.prepare('SELECT * FROM messages WHERE channel = ? ORDER BY timestamp DESC LIMIT ?').all(channel, limit) as any[];
    return rows.map(row => ({
      ...row,
      payload: JSON.parse(row.payload || '{}'),
    }));
  },
};

// API Key persistence
export const apiKeyPersistence = {
  create(key: string, name: string, role = 'user'): string {
    const db = getDatabase();
    const id = crypto.randomUUID();
    const stmt = db.prepare(`
      INSERT INTO api_keys (id, key, name, role)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(id, key, name, role);
    return id;
  },

  verify(key: string): { valid: boolean; apiKey?: any } {
    const db = getDatabase();
    const row = db.prepare('SELECT * FROM api_keys WHERE key = ?').get(key) as any;

    if (!row) return { valid: false };

    // Check expiration
    if (row.expires_at && new Date(row.expires_at) < new Date()) {
      return { valid: false };
    }

    // Update last used
    db.prepare('UPDATE api_keys SET last_used_at = ? WHERE id = ?').run(new Date().toISOString(), row.id);

    return { valid: true, apiKey: row };
  },

  getAll(): any[] {
    const db = getDatabase();
    return db.prepare('SELECT id, name, role, rate_limit, created_at, last_used_at, expires_at FROM api_keys').all();
  },

  delete(id: string): void {
    const db = getDatabase();
    db.prepare('DELETE FROM api_keys WHERE id = ?').run(id);
  },
};

// Audit logging
export const auditLog = {
  log(action: string, userId?: string, details?: any): void {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO audit_log (action, user_id, details)
      VALUES (?, ?, ?)
    `);
    stmt.run(action, userId, details ? JSON.stringify(details) : null);
  },

  getAll(limit = 100): any[] {
    const db = getDatabase();
    return db.prepare('SELECT * FROM audit_log ORDER BY timestamp DESC LIMIT ?').all(limit);
  },
};
