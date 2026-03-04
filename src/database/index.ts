import Database from 'better-sqlite3';
import { config } from '../config.js';
import { Task, Agent, Message } from '../types.js';

export class Database {
  private db: Database.Database;

  constructor() {
    this.db = new Database(config.database.path || './agent-fabric.db');
    this.initialize();
  }

  private initialize(): void {
    // Agents table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS agents (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        role TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'idle',
        capabilities TEXT NOT NULL,
        tools TEXT NOT NULL,
        current_task_id TEXT,
        created_at TEXT NOT NULL,
        last_active_at TEXT NOT NULL
      )
    `);

    // Tasks table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        priority TEXT NOT NULL DEFAULT 'normal',
        assigned_agent_id TEXT,
        parent_task_id TEXT,
        result TEXT,
        error TEXT,
        created_at TEXT NOT NULL,
        started_at TEXT,
        completed_at TEXT,
        FOREIGN KEY (assigned_agent_id) REFERENCES agents(id)
      )
    `);

    // Messages table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        from_agent_id TEXT,
        to_agent_id TEXT,
        channel TEXT,
        payload TEXT NOT NULL,
        timestamp TEXT NOT NULL
      )
    `);

    // API Keys table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS api_keys (
        id TEXT PRIMARY KEY,
        key_hash TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        rate_limit INTEGER NOT NULL DEFAULT 100,
        created_at TEXT NOT NULL,
        expires_at TEXT,
        last_used_at TEXT
      )
    `);

    // Create indexes
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
      CREATE INDEX IF NOT EXISTS idx_tasks_priority ON tasks(priority);
      CREATE INDEX IF NOT EXISTS idx_agents_role ON agents(role);
      CREATE INDEX IF NOT EXISTS idx_agents_status ON agents(status);
      CREATE INDEX IF NOT EXISTS idx_messages_timestamp ON messages(timestamp);
    `);
  }

  // Agent operations
  saveAgent(agent: Agent): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO agents
      (id, name, type, role, status, capabilities, tools, current_task_id, created_at, last_active_at)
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
      agent.currentTaskId || null,
      agent.createdAt.toISOString(),
      agent.lastActiveAt.toISOString()
    );
  }

  getAgent(id: string): Agent | null {
    const stmt = this.db.prepare('SELECT * FROM agents WHERE id = ?');
    const row = stmt.get(id) as any;
    if (!row) return null;
    return this.rowToAgent(row);
  }

  getAllAgents(): Agent[] {
    const stmt = this.db.prepare('SELECT * FROM agents');
    const rows = stmt.all() as any[];
    return rows.map(row => this.rowToAgent(row));
  }

  private rowToAgent(row: any): Agent {
    return {
      id: row.id,
      name: row.name,
      type: row.type,
      role: row.role,
      status: row.status,
      capabilities: JSON.parse(row.capabilities),
      tools: JSON.parse(row.tools),
      currentTaskId: row.current_task_id,
      createdAt: new Date(row.created_at),
      lastActiveAt: new Date(row.last_active_at),
    };
  }

  // Task operations
  saveTask(task: Task): void {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO tasks
      (id, description, status, priority, assigned_agent_id, parent_task_id, result, error, created_at, started_at, completed_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      task.id,
      task.description,
      task.status,
      task.priority,
      task.assignedAgentId || null,
      task.parentTaskId || null,
      task.result ? JSON.stringify(task.result) : null,
      task.error || null,
      task.createdAt.toISOString(),
      task.startedAt?.toISOString() || null,
      task.completedAt?.toISOString() || null
    );
  }

  getTask(id: string): Task | null {
    const stmt = this.db.prepare('SELECT * FROM tasks WHERE id = ?');
    const row = stmt.get(id) as any;
    if (!row) return null;
    return this.rowToTask(row);
  }

  getTasks(status?: string, limit = 100): Task[] {
    let query = 'SELECT * FROM tasks';
    const params: any[] = [];
    if (status) {
      query += ' WHERE status = ?';
      params.push(status);
    }
    query += ' ORDER BY created_at DESC LIMIT ?';
    params.push(limit);

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params) as any[];
    return rows.map(row => this.rowToTask(row));
  }

  private rowToTask(row: any): Task {
    return {
      id: row.id,
      description: row.description,
      status: row.status,
      priority: row.priority,
      assignedAgentId: row.assigned_agent_id,
      parentTaskId: row.parent_task_id,
      result: row.result ? JSON.parse(row.result) : undefined,
      error: row.error,
      createdAt: new Date(row.created_at),
      startedAt: row.started_at ? new Date(row.started_at) : undefined,
      completedAt: row.completed_at ? new Date(row.completed_at) : undefined,
    };
  }

  // Message operations
  saveMessage(message: Message): void {
    const stmt = this.db.prepare(`
      INSERT INTO messages (id, type, from_agent_id, to_agent_id, channel, payload, timestamp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      message.id,
      message.type,
      message.fromAgentId,
      message.toAgentId || null,
      message.channel || null,
      JSON.stringify(message.payload),
      message.timestamp.toISOString()
    );
  }

  getMessages(channel?: string, limit = 100): Message[] {
    let query = 'SELECT * FROM messages';
    const params: any[] = [];
    if (channel) {
      query += ' WHERE channel = ?';
      params.push(channel);
    }
    query += ' ORDER BY timestamp DESC LIMIT ?';
    params.push(limit);

    const stmt = this.db.prepare(query);
    const rows = stmt.all(...params) as any[];
    return rows.map(row => this.rowToMessage(row)).reverse();
  }

  private rowToMessage(row: any): Message {
    return {
      id: row.id,
      type: row.type,
      fromAgentId: row.from_agent_id,
      toAgentId: row.to_agent_id,
      channel: row.channel,
      payload: JSON.parse(row.payload),
      timestamp: new Date(row.timestamp),
    };
  }

  // API Key operations
  saveApiKey(id: string, keyHash: string, name: string, rateLimit = 100, expiresAt?: Date): void {
    const stmt = this.db.prepare(`
      INSERT INTO api_keys (id, key_hash, name, rate_limit, created_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      id,
      keyHash,
      name,
      rateLimit,
      new Date().toISOString(),
      expiresAt?.toISOString() || null
    );
  }

  getApiKey(keyHash: string): any {
    const stmt = this.db.prepare('SELECT * FROM api_keys WHERE key_hash = ?');
    return stmt.get(keyHash);
  }

  updateApiKeyLastUsed(keyHash: string): void {
    const stmt = this.db.prepare('UPDATE api_keys SET last_used_at = ? WHERE key_hash = ?');
    stmt.run(new Date().toISOString(), keyHash);
  }

  // Stats
  getStats(): {
    totalTasks: number;
    completedTasks: number;
    failedTasks: number;
    totalAgents: number;
    activeAgents: number;
    totalMessages: number;
  } {
    const tasks = this.db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed,
        SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
      FROM tasks
    `).get() as any;

    const agents = this.db.prepare(`
      SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status != 'idle' THEN 1 ELSE 0 END) as active
      FROM agents
    `).get() as any;

    const messages = this.db.prepare('SELECT COUNT(*) as total FROM messages').get() as any;

    return {
      totalTasks: tasks.total || 0,
      completedTasks: tasks.completed || 0,
      failedTasks: tasks.failed || 0,
      totalAgents: agents.total || 0,
      activeAgents: agents.active || 0,
      totalMessages: messages.total || 0,
    };
  }

  close(): void {
    this.db.close();
  }
}

export const database = new Database();
