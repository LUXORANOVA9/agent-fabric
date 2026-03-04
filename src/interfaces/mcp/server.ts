import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { agentRegistry } from '../../orchestrator/AgentRegistry.js';
import { taskQueue } from '../../orchestrator/TaskQueue.js';
import { toolRegistry } from '../../tools/index.js';

class AgentFabricMCPServer {
  private server: Server;

  constructor() {
    this.server = new Server(
      {
        name: 'agent-fabric',
        version: '1.0.0',
      },
      {
        capabilities: {
          tools: {},
          resources: {},
        },
      }
    );

    this.setupHandlers();
  }

  private setupHandlers(): void {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => {
      return {
        tools: [
          {
            name: 'submit_task',
            description: 'Submit a task to the agent fabric system',
            inputSchema: {
              type: 'object',
              properties: {
                description: { type: 'string', description: 'Task description' },
                priority: { type: 'string', enum: ['low', 'normal', 'high', 'urgent'], default: 'normal' },
              },
              required: ['description'],
            },
          },
          {
            name: 'get_agent_status',
            description: 'Get status of all agents',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'get_task_status',
            description: 'Get status of a specific task',
            inputSchema: {
              type: 'object',
              properties: {
                taskId: { type: 'string', description: 'Task ID' },
              },
              required: ['taskId'],
            },
          },
          {
            name: 'list_tasks',
            description: 'List all tasks',
            inputSchema: {
              type: 'object',
              properties: {
                status: { type: 'string', enum: ['pending', 'running', 'completed', 'failed'] },
                limit: { type: 'number', default: 10 },
              },
            },
          },
          {
            name: 'execute_shell',
            description: 'Execute a shell command',
            inputSchema: {
              type: 'object',
              properties: {
                command: { type: 'string', description: 'Command to execute' },
                cwd: { type: 'string', description: 'Working directory' },
              },
              required: ['command'],
            },
          },
          {
            name: 'read_file',
            description: 'Read a file',
            inputSchema: {
              type: 'object',
              properties: {
                path: { type: 'string', description: 'File path' },
              },
              required: ['path'],
            },
          },
          {
            name: 'write_file',
            description: 'Write to a file',
            inputSchema: {
              type: 'object',
              properties: {
                path: { type: 'string', description: 'File path' },
                content: { type: 'string', description: 'File content' },
              },
              required: ['path', 'content'],
            },
          },
          {
            name: 'http_get',
            description: 'Make an HTTP GET request',
            inputSchema: {
              type: 'object',
              properties: {
                url: { type: 'string', description: 'URL to fetch' },
              },
              required: ['url'],
            },
          },
          {
            name: 'http_post',
            description: 'Make an HTTP POST request',
            inputSchema: {
              type: 'object',
              properties: {
                url: { type: 'string', description: 'URL to post to' },
                body: { type: 'object', description: 'Request body' },
              },
              required: ['url'],
            },
          },
          {
            name: 'agent_stats',
            description: 'Get agent statistics',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
        ],
      };
    });

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        switch (name) {
          case 'submit_task': {
            const task = await taskQueue.enqueue({
              description: args.description as string,
              priority: (args.priority as any) || 'normal',
              subtasks: [],
            });
            return {
              content: [{ type: 'text', text: JSON.stringify(task) }],
            };
          }

          case 'get_agent_status': {
            const agents = agentRegistry.getAllAgents();
            return {
              content: [{ type: 'text', text: JSON.stringify(agents, null, 2) }],
            };
          }

          case 'get_task_status': {
            const status = await taskQueue.getTaskStatus(args.taskId as string);
            return {
              content: [{ type: 'text', text: JSON.stringify({ taskId: args.taskId, status }) }],
            };
          }

          case 'list_tasks': {
            const jobs = await taskQueue.getAllTasks();
            let filtered = jobs;
            if (args.status) {
              filtered = jobs.filter(j => j.data.status === args.status);
            }
            return {
              content: [{ type: 'text', text: JSON.stringify(filtered.slice(0, args.limit || 10)) }],
            };
          }

          case 'agent_stats': {
            const stats = agentRegistry.getStats();
            return {
              content: [{ type: 'text', text: JSON.stringify(stats, null, 2) }],
            };
          }

          // Tool implementations
          case 'execute_shell': {
            const result = await toolRegistry.shell.execute(args as any);
            return {
              content: [{ type: 'text', text: result.output || result.error || '' }],
              isError: !result.success,
            };
          }

          case 'read_file': {
            const result = await toolRegistry.file.read(args as any);
            return {
              content: [{ type: 'text', text: result.output || result.error || '' }],
              isError: !result.success,
            };
          }

          case 'write_file': {
            const result = await toolRegistry.file.write(args as any);
            return {
              content: [{ type: 'text', text: result.output || result.error || '' }],
              isError: !result.success,
            };
          }

          case 'http_get': {
            const result = await toolRegistry.api.httpGet(args as any);
            return {
              content: [{ type: 'text', text: result.output || result.error || '' }],
              isError: !result.success,
            };
          }

          case 'http_post': {
            const result = await toolRegistry.api.httpPost(args as any);
            return {
              content: [{ type: 'text', text: result.output || result.error || '' }],
              isError: !result.success,
            };
          }

          default:
            return {
              content: [{ type: 'text', text: `Unknown tool: ${name}` }],
              isError: true,
            };
        }
      } catch (error: any) {
        return {
          content: [{ type: 'text', text: error.message }],
          isError: true,
        };
      }
    });

    // List resources
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => {
      return {
        resources: [
          {
            uri: 'agent-fabric://agents',
            name: 'Agent Registry',
            description: 'List of all available agents',
            mimeType: 'application/json',
          },
          {
            uri: 'agent-fabric://stats',
            name: 'System Statistics',
            description: 'Current system statistics',
            mimeType: 'application/json',
          },
        ],
      };
    });

    // Read resources
    this.server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
      const { uri } = request.params;

      if (uri === 'agent-fabric://agents') {
        return {
          contents: [
            {
              mimeType: 'application/json',
              text: JSON.stringify(agentRegistry.getAllAgents()),
            },
          ],
        };
      }

      if (uri === 'agent-fabric://stats') {
        return {
          contents: [
            {
              mimeType: 'application/json',
              text: JSON.stringify(agentRegistry.getStats()),
            },
          ],
        };
      }

      return {
        contents: [{ mimeType: 'text/plain', text: 'Unknown resource' }],
        isError: true,
      };
    });
  }

  async start(): Promise<void> {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.log('Agent Fabric MCP Server started');
  }
}

export const mcpServer = new AgentFabricMCPServer();
