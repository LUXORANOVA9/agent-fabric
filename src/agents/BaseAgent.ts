import { Agent, Task, TaskResult, Message, LLMTier, AgentRole } from '../types.js';
import { agentRegistry } from '../orchestrator/AgentRegistry.js';
import { messageBus } from '../communication/MessageBus.js';
import { llmRouter } from '../llm-router/Router.js';

export abstract class BaseAgent {
  protected agent: Agent;
  protected context: Map<string, any> = new Map();

  constructor(agent: Agent) {
    this.agent = agent;
  }

  get id(): string {
    return this.agent.id;
  }

  get name(): string {
    return this.agent.name;
  }

  get role(): AgentRole {
    return this.agent.role;
  }

  get status() {
    return this.agent.status;
  }

  async execute(task: Task): Promise<TaskResult> {
    throw new Error('execute() must be implemented by subclass');
  }

  protected async think(prompt: string, tier: LLMTier = 'balanced'): Promise<string> {
    const messages = [
      { role: 'system' as const, content: this.getSystemPrompt() },
      { role: 'user' as const, content: prompt },
    ];
    return llmRouter.route(messages, tier);
  }

  protected getSystemPrompt(): string {
    return `You are ${this.agent.name}, an AI agent specialized in ${this.agent.role}.`;
  }

  async sendMessage(toAgentId: string, payload: any): Promise<void> {
    const message: Message = {
      id: crypto.randomUUID(),
      type: 'request',
      fromAgentId: this.agent.id,
      toAgentId,
      payload,
      timestamp: new Date(),
    };
    await messageBus.publish(`agent:${toAgentId}`, message);
  }

  async broadcast(channel: string, payload: any): Promise<void> {
    const message: Message = {
      id: crypto.randomUUID(),
      type: 'broadcast',
      fromAgentId: this.agent.id,
      channel,
      payload,
      timestamp: new Date(),
    };
    await messageBus.publish(channel, message);
  }

  protected setContext(key: string, value: any): void {
    this.context.set(key, value);
  }

  protected getContext(key: string): any {
    return this.context.get(key);
  }

  async updateStatus(status: Agent['status']): Promise<void> {
    agentRegistry.updateStatus(this.agent.id, status);
  }
}

export class ManagerAgent extends BaseAgent {
  private workers: Set<string> = new Set();

  async execute(task: Task): Promise<TaskResult> {
    await this.updateStatus('thinking');

    try {
      // Decompose task into subtasks
      const decomposition = await this.decomposeTask(task);

      // Assign subtasks to workers in parallel
      const subtaskResults = await this.executeSubtasks(decomposition.subtasks);

      // Aggregate results
      const aggregated = await this.aggregateResults(subtaskResults);

      await this.updateStatus('idle');
      return {
        success: true,
        output: aggregated,
        metrics: {
          agentSwitches: subtaskResults.length,
        },
      };
    } catch (error) {
      await this.updateStatus('error');
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private async decomposeTask(task: Task): Promise<{
    subtasks: Array<{ description: string; assignedTo?: AgentRole }>;
  }> {
    const prompt = `
Task: ${task.description}

Decompose this task into smaller subtasks that can be executed in parallel.
For each subtask, specify what type of agent would be best suited.

Return a JSON array of subtasks with format:
[{ "description": "...", "assignedTo": "role" }]
`;

    const response = await this.think(prompt, 'powerful');

    try {
      const match = response.match(/\[[\s\S]*\]/);
      if (match) {
        return { subtasks: JSON.parse(match[0]) };
      }
    } catch {
      // Fallback: create single subtask
    }

    return { subtasks: [{ description: task.description }] };
  }

  private async executeSubtasks(
    subtasks: Array<{ description: string; assignedTo?: AgentRole }>
  ): Promise<TaskResult[]> {
    const promises = subtasks.map(async (subtask) => {
      const worker = agentRegistry.getAvailableAgent(subtask.assignedTo);
      if (!worker) {
        return { success: false, error: 'No available worker' };
      }

      agentRegistry.assignTask(worker.id, 'pending');

      // Publish task to worker via message bus
      await messageBus.publish(`role:${subtask.assignedTo || 'generalist'}`, {
        type: 'task',
        description: subtask.description,
        parentAgentId: this.agent.id,
      });

      // Wait for result (simplified - would use proper message passing in production)
      return { success: true, output: `Executed: ${subtask.description}` };
    });

    return Promise.all(promises);
  }

  private async aggregateResults(results: TaskResult[]): Promise<string> {
    const prompt = `
Aggregate the following results from subtasks:

${results.map((r, i) => `${i + 1}. ${r.output || r.error}`).join('\n')}

Provide a cohesive summary of the completed work.
`;

    return this.think(prompt, 'balanced');
  }
}

export class WorkerAgent extends BaseAgent {
  async execute(task: Task): Promise<TaskResult> {
    await this.updateStatus('thinking');

    try {
      // Determine appropriate LLM tier based on task complexity
      const tier = this.determineTier(task);

      // Execute with reasoning
      const response = await this.think(task.description, tier);

      await this.updateStatus('idle');
      return {
        success: true,
        output: response,
        metrics: {
          tokensUsed: response.length, // Approximate
        },
      };
    } catch (error) {
      await this.updateStatus('error');
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  private determineTier(task: Task): LLMTier {
    const complexKeywords = ['build', 'create', 'implement', 'design', 'architect', 'analyze'];
    const simpleKeywords = ['list', 'find', 'get', 'check', 'simple'];

    const desc = task.description.toLowerCase();

    if (complexKeywords.some(k => desc.includes(k))) {
      return 'powerful';
    }
    if (simpleKeywords.some(k => desc.includes(k))) {
      return 'fast';
    }
    return 'balanced';
  }

  protected getSystemPrompt(): string {
    return `You are ${this.agent.name}, a ${this.agent.role} agent.
You specialize in: ${this.agent.capabilities.join(', ')}.
Available tools: ${this.agent.tools.join(', ')}.

Execute tasks efficiently and provide clear results.`;
  }
}
