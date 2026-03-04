import express from 'express';
import { graphqlHTTP } from 'express-graphql';
import { buildSchema } from 'graphql';
import { config } from '../../config.js';
import { agentRegistry } from '../../orchestrator/AgentRegistry.js';
import { taskQueue } from '../../orchestrator/TaskQueue.js';
import { llmRouter } from '../../llm-router/Router.js';

// GraphQL Schema
const schema = buildSchema(`
  type Agent {
    id: String!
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
    id: String!
    description: String!
    status: String!
    priority: String!
    assignedAgentId: String
    parentTaskId: String
    subtasks: [String!]!
    createdAt: String!
    startedAt: String
    completedAt: String
    error: String
  }

  type TaskResult {
    success: Boolean!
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
    busyAgents: Int!
    idleAgents: Int!
    totalTasks: Int!
    pendingTasks: Int!
    completedTasks: Int!
    failedTasks: Int!
  }

  type Query {
    agents: [Agent!]!
    agent(id: String!): Agent
    agentStats: SystemStats!
    tasks: [Task!]!
    task(id: String!): Task
    llmStatus: LLMStatus!
    health: String
  }

  type Mutation {
    createTask(description: String!, priority: String): Task!
    cancelTask(id: String!): TaskResult!
  }
`);

// Resolvers
const root = {
  agents: () => agentRegistry.getAllAgents(),

  agent: ({ id }: { id: string }) => agentRegistry.getAgent(id),

  agentStats: () => agentRegistry.getStats(),

  tasks: async () => {
    try {
      const jobs = await taskQueue.getAllTasks();
      return jobs.map(j => ({
        id: j.id,
        ...j.data,
        state: 'pending',
      }));
    } catch {
      return [];
    }
  },

  task: async ({ id }: { id: string }) => {
    try {
      const status = await taskQueue.getTaskStatus(id);
      return { id, ...status };
    } catch {
      return null;
    }
  },

  llmStatus: () => ({
    provider: llmRouter.getProvider(),
    configured: llmRouter.isConfigured(),
  }),

  health: () => `OK - ${new Date().toISOString()}`,

  createTask: async ({ description, priority }: { description: string; priority?: string }) => {
    const task = await taskQueue.enqueue({
      description,
      priority: priority || 'normal',
      subtasks: [],
    });
    return { id: task.id, ...task.data };
  },

  cancelTask: async ({ id }: { id: string }) => {
    const cancelled = await taskQueue.cancelTask(id);
    return { success: cancelled, output: cancelled ? 'Task cancelled' : 'Task not found' };
  },
};

export function createGraphQLApp(): express.Application {
  const app = express();

  app.use(
    '/graphql',
    graphqlHTTP({
      schema,
      rootValue: root,
      graphiql: true,
    })
  );

  // SSE endpoint for real-time updates
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Send initial connection message
    res.write(`data: {"type": "connected"}\n\n`);

    // Listen for task updates
    const onTaskUpdate = (task: any) => {
      res.write(`data: ${JSON.stringify({ type: 'task_update', task })}\n\n`);
    };

    // Cleanup on close
    req.on('close', () => {
      // Remove listeners
    });

    // Send heartbeat every 30 seconds
    const interval = setInterval(() => {
      res.write(`data: {"type": "heartbeat"}\n\n`);
    }, 30000);

    req.on('close', () => clearInterval(interval));
  });

  return app;
}

export function startGraphQLServer(): void {
  const app = createGraphQLApp();
  const port = config.ports.api + 1;
  app.listen(port, () => {
    console.log(`GraphQL server running on port ${port}`);
  });
}
