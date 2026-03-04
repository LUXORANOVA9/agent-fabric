import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, writeFile, readdir, mkdir, stat, unlink, access } from 'fs/promises';
import { join, dirname, basename } from 'path';
import { ToolResult } from '../types.js';
import { config } from '../config.js';

const execAsync = promisify(exec);

export const shellTool = {
  name: 'bash',
  description: 'Execute shell commands',
  async execute(params: { command: string; cwd?: string }): Promise<ToolResult> {
    try {
      const { stdout, stderr } = await execAsync(params.command, {
        cwd: params.cwd,
        maxBuffer: 10 * 1024 * 1024,
      });
      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const fileTools = {
  name: 'file',
  description: 'File operations',
  async read(params: { path: string }): Promise<ToolResult> {
    try {
      const content = await readFile(params.path, 'utf-8');
      return { success: true, output: content };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async write(params: { path: string; content: string }): Promise<ToolResult> {
    try {
      await mkdir(dirname(params.path), { recursive: true });
      await writeFile(params.path, params.content, 'utf-8');
      return { success: true, output: `Written to ${params.path}` };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async list(params: { path: string }): Promise<ToolResult> {
    try {
      const files = await readdir(params.path);
      return { success: true, output: JSON.stringify(files) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async exists(params: { path: string }): Promise<ToolResult> {
    try {
      await access(params.path);
      return { success: true, output: 'true' };
    } catch {
      return { success: true, output: 'false' };
    }
  },

  async delete(params: { path: string }): Promise<ToolResult> {
    try {
      await unlink(params.path);
      return { success: true, output: `Deleted ${params.path}` };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async info(params: { path: string }): Promise<ToolResult> {
    try {
      const stats = await stat(params.path);
      return {
        success: true,
        output: JSON.stringify({
          size: stats.size,
          created: stats.birthtime,
          modified: stats.mtime,
          isDirectory: stats.isDirectory(),
          isFile: stats.isFile(),
        }),
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const webTools = {
  name: 'web',
  description: 'Web search and fetch',
  async search(params: { query: string; limit?: number }): Promise<ToolResult> {
    // Placeholder - would integrate with search API
    return {
      success: true,
      output: JSON.stringify({
        results: [
          { title: 'Search result 1', url: 'https://example.com/1', snippet: '...' },
        ],
        query: params.query,
      }),
    };
  },

  async fetch(params: { url: string }): Promise<ToolResult> {
    try {
      const response = await fetch(params.url);
      const text = await response.text();
      return { success: true, output: text.slice(0, 10000) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const apiTools = {
  name: 'api',
  description: 'API call tools',
  async httpGet(params: { url: string; headers?: Record<string, string> }): Promise<ToolResult> {
    try {
      const response = await fetch(params.url, {
        method: 'GET',
        headers: params.headers,
      });
      const text = await response.text();
      return {
        success: response.ok,
        output: text.slice(0, 10000),
        error: response.ok ? undefined : `HTTP ${response.status}`,
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async httpPost(params: {
    url: string;
    body?: any;
    headers?: Record<string, string>;
  }): Promise<ToolResult> {
    try {
      const response = await fetch(params.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...params.headers,
        },
        body: params.body ? JSON.stringify(params.body) : undefined,
      });
      const text = await response.text();
      return {
        success: response.ok,
        output: text.slice(0, 10000),
        error: response.ok ? undefined : `HTTP ${response.status}`,
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const databaseTools = {
  name: 'database',
  description: 'Database operations',

  // PostgreSQL operations
  async postgres(params: { sql: string }): Promise<ToolResult> {
    if (!config.database.postgres.connectionString) {
      return {
        success: false,
        error: 'PostgreSQL not configured. Set POSTGRES_URL environment variable.',
      };
    }

    try {
      // Dynamic import for pg
      const { Pool } = await import('pg');
      const pool = new Pool({ connectionString: config.database.postgres.connectionString });
      const result = await pool.query(params.sql);
      await pool.end();
      return { success: true, output: JSON.stringify(result.rows) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  // MongoDB operations
  async mongodb(params: { collection: string; operation: 'find' | 'insert' | 'update' | 'delete'; query?: any; data?: any }): Promise<ToolResult> {
    if (!config.database.mongodb.connectionString) {
      return {
        success: false,
        error: 'MongoDB not configured. Set MONGODB_URL environment variable.',
      };
    }

    try {
      const { MongoClient } = await import('mongodb');
      const client = new MongoClient(config.database.mongodb.connectionString);
      await client.connect();
      const db = client.db();
      const collection = db.collection(params.collection);

      let result;
      switch (params.operation) {
        case 'find':
          result = await collection.find(params.query || {}).limit(50).toArray();
          break;
        case 'insert':
          result = await collection.insertOne(params.data || {});
          break;
        case 'update':
          result = await collection.updateOne(params.query || {}, { $set: params.data || {} });
          break;
        case 'delete':
          result = await collection.deleteOne(params.query || {});
          break;
        default:
          throw new Error(`Unknown operation: ${params.operation}`);
      }

      await client.close();
      return { success: true, output: JSON.stringify(result) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  // Generic query (placeholder)
  async query(params: { sql: string }): Promise<ToolResult> {
    return databaseTools.postgres(params);
  },
};

export const memoryTools = {
  name: 'memory',
  description: 'In-memory storage for agent context',
  storage: new Map<string, any>(),

  async store(params: { key: string; value: any }): Promise<ToolResult> {
    this.storage.set(params.key, params.value);
    return { success: true, output: `Stored: ${params.key}` };
  },

  async retrieve(params: { key: string }): Promise<ToolResult> {
    const value = this.storage.get(params.key);
    return { success: true, output: JSON.stringify(value) };
  },

  async delete(params: { key: string }): Promise<ToolResult> {
    this.storage.delete(params.key);
    return { success: true, output: `Deleted: ${params.key}` };
  },

  async search(params: { query: string }): Promise<ToolResult> {
    const results: any[] = [];
    for (const [key, value] of this.storage.entries()) {
      if (JSON.stringify(value).toLowerCase().includes(params.query.toLowerCase())) {
        results.push({ key, value });
      }
    }
    return { success: true, output: JSON.stringify(results) };
  },
};

// Export all tools as a registry
export const toolRegistry = {
  shell: shellTool,
  file: fileTools,
  web: webTools,
  api: apiTools,
  database: databaseTools,
  memory: memoryTools,
};

export * from './advanced.js';
