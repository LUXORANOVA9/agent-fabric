import express from 'express';
import { Server } from 'socket.io';
import { createServer } from 'http';
import { config } from '../../config.js';
import { agentRegistry } from '../../orchestrator/AgentRegistry.js';
import { taskQueue } from '../../orchestrator/TaskQueue.js';
import { messageBus } from '../../communication/MessageBus.js';
import { llmRouter } from '../../llm-router/Router.js';
import { createGraphQLRouter, createStreamingRouter, createWebhookRouter } from '../graphql/server.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*' },
});

app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    agents: agentRegistry.getStats(),
    llmProvider: llmRouter.getProvider(),
    llmConfigured: llmRouter.isConfigured(),
  });
});

// Agent routes
app.get('/api/agents', (req, res) => {
  res.json(agentRegistry.getAllAgents());
});

app.get('/api/agents/:id', (req, res) => {
  const agent = agentRegistry.getAgent(req.params.id);
  if (!agent) {
    return res.status(404).json({ error: 'Agent not found' });
  }
  res.json(agent);
});

app.get('/api/agents/stats', (req, res) => {
  res.json(agentRegistry.getStats());
});

// Task routes
app.post('/api/tasks', async (req, res) => {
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

    // Emit task event
    io.emit('task:created', task);

    res.status(201).json(task);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tasks', async (req, res) => {
  try {
    const jobs = await taskQueue.getAllTasks();
    const taskStates = await Promise.all(
      jobs.map(async (j) => ({
        id: j.id,
        data: j.data,
        state: await j.getState()
      }))
    );
    res.json(taskStates);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/tasks/:id', async (req, res) => {
  try {
    const status = await taskQueue.getTaskStatus(req.params.id);
    res.json({ id: req.params.id, status });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const cancelled = await taskQueue.cancelTask(req.params.id);
    res.json({ success: cancelled });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Message routes
app.get('/api/messages', (req, res) => {
  const { channel, limit = '100' } = req.query;
  res.json(messageBus.getHistory(channel as string, parseInt(limit as string)));
});

app.get('/api/channels', (req, res) => {
  res.json(messageBus.getChannels());
});

// LLM routes
app.get('/api/llm/status', (req, res) => {
  res.json({
    provider: llmRouter.getProvider(),
    configured: llmRouter.isConfigured(),
  });
});

// GraphQL endpoint
app.use(createGraphQLRouter());

// Server-Sent Events streaming
app.use(createStreamingRouter());

// Webhook handlers
app.use(createWebhookRouter());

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

// Forward message bus events to WebSocket
messageBus.on('message', (message) => {
  io.emit('message', message);
});

// Add GraphQL, streaming, and webhook routes
app.use(createGraphQLRouter());
app.use(createStreamingRouter());
app.use(createWebhookRouter());

export function startServer(): void {
  httpServer.listen(config.ports.api, () => {
    console.log(`Agent Fabric API server running on port ${config.ports.api}`);
  });
}

export { app, httpServer, io };
