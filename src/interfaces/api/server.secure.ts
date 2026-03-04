import express from 'express';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { config } from '../config.js';
import { agentRegistry } from '../orchestrator/AgentRegistry.js';
import { taskQueue } from '../orchestrator/TaskQueue.js';
import { messageBus } from '../communication/MessageBus.js';
import { llmRouter } from '../llm-router/Router.js';
import { apiKeyPersistence } from '../db/persistence.js';
import {
  apiLimiter,
  authenticatedLimiter,
  authenticateApiKey,
  optionalAuth,
  requireRole,
  securityHeaders,
  corsConfig,
  sanitizeRequest,
  auditMiddleware,
} from '../middleware/security.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' },
});

// Security middleware
app.use(securityHeaders);
app.use(corsConfig);
app.use(express.json({ limit: '10mb' }));
app.use(sanitizeRequest);
app.use(auditMiddleware);
app.use('/api', apiLimiter);

// Health check (no auth)
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    agents: agentRegistry.getStats(),
    llmProvider: llmRouter.getProvider(),
    llmConfigured: llmRouter.isConfigured(),
  });
});

// API Key management (admin only)
app.get('/api/keys', authenticateApiKey, requireRole('admin'), (req, res) => {
  const keys = apiKeyPersistence.getAll();
  res.json(keys);
});

app.post('/api/keys', authenticateApiKey, requireRole('admin'), (req, res) => {
  const { name, role = 'user', rateLimit = 100 } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Name required' });
  }
  const key = `af_${crypto.randomUUID().replace(/-/g, '')}`;
  apiKeyPersistence.create(key, name, role);
  res.status(201).json({ key, name, role, rateLimit });
});

app.delete('/api/keys/:id', authenticateApiKey, requireRole('admin'), (req, res) => {
  apiKeyPersistence.delete(req.params.id);
  res.json({ success: true });
});

// Agent routes (authenticated)
app.get('/api/agents', optionalAuth, (req, res) => {
  res.json(agentRegistry.getAllAgents());
});

app.get('/api/agents/:id', optionalAuth, (req, res) => {
  const agent = agentRegistry.getAgent(req.params.id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  res.json(agent);
});

app.get('/api/agents/stats', optionalAuth, (req, res) => {
  res.json(agentRegistry.getStats());
});

// Task routes (authenticated)
app.post('/api/tasks', optionalAuth, async (req, res) => {
  try {
    const { description, priority = 'normal' } = req.body;
    if (!description) {
      return res.status(400).json({ error: 'Description required' });
    }

    const task = await taskQueue.enqueue({
      description,
      priority,
      subtasks: [],
    });

    io.emit('task:created', task);
    res.status(201).json(task);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tasks', optionalAuth, async (req, res) => {
  try {
    const { status } = req.query;
    let jobs = await taskQueue.getAllTasks();

    if (status) {
      jobs = jobs.filter(j => j.data.status === status);
    }

    res.json(jobs.map(j => ({
      id: j.id,
      data: j.data,
      state: j.state,
    })));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tasks/:id', optionalAuth, async (req, res) => {
  try {
    const status = await taskQueue.getTaskStatus(req.params.id);
    res.json({ id: req.params.id, status });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/tasks/:id', optionalAuth, async (req, res) => {
  try {
    const cancelled = await taskQueue.cancelTask(req.params.id);
    res.json({ success: cancelled });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Message routes
app.get('/api/messages', optionalAuth, (req, res) => {
  const { channel, limit = '100' } = req.query;
  res.json(messageBus.getHistory(channel as string, parseInt(limit as string)));
});

app.get('/api/channels', optionalAuth, (req, res) => {
  res.json(messageBus.getChannels());
});

// LLM routes
app.get('/api/llm/status', optionalAuth, (req, res) => {
  res.json({
    provider: llmRouter.getProvider(),
    configured: llmRouter.isConfigured(),
  });
});

// Scale agents (admin only)
app.post('/api/agents/scale', authenticateApiKey, requireRole('admin'), async (req, res) => {
  const { count, role } = req.body;
  const newAgents = await agentRegistry.scaleUp(count, role);
  res.json({ added: newAgents.length, agents: newAgents });
});

// WebSocket handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('subscribe:agent', (agentId: string) => {
    socket.join(`agent:${agentId}`);
  });

  socket.on('subscribe:role', (role: string) => {
    socket.join(`role:${role}`);
  });

  socket.on('task:submit', async (data: { description: string; priority?: string }) => {
    try {
      const task = await taskQueue.enqueue({
        description: data.description,
        priority: (data.priority as any) || 'normal',
        subtasks: [],
      });
      socket.emit('task:created', task);
    } catch (error: any) {
      socket.emit('error', { message: error.message });
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

messageBus.on('message', (message) => {
  io.emit('message', message);
});

export function startServer(): void {
  httpServer.listen(config.ports.api, () => {
    console.log(`Agent Fabric API server running on port ${config.ports.api}`);
    console.log(`Security: API key authentication enabled`);
  });
}

export { app, httpServer, io };
