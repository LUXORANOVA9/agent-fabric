import express from 'express';
import { createYoga, createSchema } from 'graphql-yoga';
import { agentRegistry } from '../../orchestrator/AgentRegistry.js';
import { taskQueue } from '../../orchestrator/TaskQueue.js';
import { llmRouter } from '../../llm-router/Router.js';

// Build GraphQL schema
const typeDefs = `
  type Agent {
    id: ID!
    name: String!
    type: String!
    role: String!
    status: String!
    capabilities: [String!]!
    tools: [String!]!
    currentTaskId: String
    createdAt: String!
    lastActiveAt: String!
  }

  type Task {
    id: ID!
    description: String!
    status: String!
    priority: String!
    assignedAgentId: String
    result: TaskResult
    createdAt: String!
    startedAt: String
    completedAt: String
  }

  type TaskResult {
    success: Boolean
    output: String
    error: String
  }

  type LLMStatus {
    provider: String!
    configured: Boolean!
  }

  type SystemStats {
    totalAgents: Int!
    activeAgents: Int!
    idleAgents: Int!
    totalTasks: Int!
    pendingTasks: Int!
    completedTasks: Int!
    failedTasks: Int!
  }

  type Query {
    agents: [Agent!]!
    agent(id: ID!): Agent
    agentStats: SystemStats!
    tasks: [Task!]!
    task(id: ID!): Task
    llmStatus: LLMStatus!
  }

  type Mutation {
    createTask(description: String!, priority: String): Task!
    cancelTask(id: ID!): Boolean!
  }
`;

// Resolvers
const resolvers = {
  Query: {
    agents: () => agentRegistry.getAllAgents(),
    agent: ({ id }: { id: string }) => agentRegistry.getAgent(id),
    agentStats: () => agentRegistry.getStats(),
    tasks: async () => {
      try {
        const jobs = await taskQueue.getAllTasks();
        return jobs.map(j => ({
          id: j.id,
          description: j.data.description,
          status: 'pending',
          priority: j.data.priority,
          createdAt: j.timestamp?.toISOString() || new Date().toISOString(),
        }));
      } catch {
        return [];
      }
    },
    task: async ({ id }: { id: string }) => {
      try {
        const status = await taskQueue.getTaskStatus(id);
        return { id, status, description: '', priority: 'normal' };
      } catch {
        return null;
      }
    },
    llmStatus: () => ({
      provider: llmRouter.getProvider(),
      configured: llmRouter.isConfigured(),
    }),
  },
  Mutation: {
    createTask: async (_: any, { description, priority }: { description: string; priority?: string }) => {
      const task = await taskQueue.enqueue({
        description,
        priority: (priority as any) || 'normal',
        subtasks: [],
      });
      return {
        id: task.id,
        description: task.data.description,
        status: 'pending',
        priority: task.data.priority,
        createdAt: task.timestamp?.toISOString() || new Date().toISOString(),
      };
    },
    cancelTask: async (_: any, { id }: { id: string }) => {
      return taskQueue.cancelTask(id);
    },
  },
};

const schema = createSchema({ typeDefs, resolvers });

// Create GraphQL yoga instance
const yoga = createYoga({ schema });

// Create GraphQL router
export function createGraphQLRouter() {
  const router = express.Router();

  router.use(yoga);

  return router;
}

// Add streaming endpoint for Server-Sent Events
export function createStreamingRouter() {
  const router = express.Router();

  router.get('/stream/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    // Send initial connection event
    res.write(`event: connected\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`);

    // Keep connection alive with heartbeat
    const heartbeat = setInterval(() => {
      res.write(`event: heartbeat\ndata: ${JSON.stringify({ timestamp: new Date().toISOString() })}\n\n`);
    }, 30000);

    // Cleanup on close
    req.on('close', () => {
      clearInterval(heartbeat);
      res.end();
    });
  });

  return router;
}

// Webhook handler router
export function createWebhookRouter() {
  const router = express.Router();

  // Generic webhook endpoint
  router.post('/webhook', express.json(), (req, res) => {
    const { event, payload } = req.body;

    console.log(`Webhook received: ${event}`, payload);

    // Handle different webhook events
    switch (event) {
      case 'task.completed':
        // Handle task completion webhook
        break;
      case 'agent.status':
        // Handle agent status change
        break;
      default:
        console.log(`Unknown webhook event: ${event}`);
    }

    res.json({ received: true, event });
  });

  // GitHub webhook support
  router.post('/webhook/github', express.json(), (req, res) => {
    const event = req.headers['x-github-event'];
    console.log(`GitHub webhook: ${event}`, req.body);

    res.json({ received: true, event });
  });

  return router;
}
