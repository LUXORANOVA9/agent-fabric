import { Command } from 'commander';
import { agentRegistry } from '../../orchestrator/AgentRegistry.js';
import { taskQueue } from '../../orchestrator/TaskQueue.js';
import { apiKeyPersistence } from '../../db/persistence.js';
import { v4 as uuidv4 } from 'uuid';

const program = new Command();

program
  .name('agent-fabric')
  .description('Multi-agent AI system CLI')
  .version('1.0.0');

// Status command
program
  .command('status')
  .description('Show system status')
  .action(() => {
    const stats = agentRegistry.getStats();
    console.log('\n=== Agent Fabric Status ===\n');
    console.log(`Total Agents: ${stats.total}`);
    console.log(`Idle: ${stats.idle}`);
    console.log(`Busy: ${stats.busy}`);
    console.log('\nBy Role:');
    for (const [role, count] of Object.entries(stats.byRole)) {
      console.log(`  ${role}: ${count}`);
    }
  });

// List agents
program
  .command('agents')
  .description('List all agents')
  .option('-r, --role <role>', 'Filter by role')
  .action((options) => {
    const agents = options.role
      ? agentRegistry.getAgentsByRole(options.role as any)
      : agentRegistry.getAllAgents();

    console.log('\n=== Agents ===\n');
    for (const agent of agents) {
      console.log(`${agent.name} (${agent.role}) - ${agent.status}`);
    }
  });

// Submit task
program
  .command('task')
  .description('Submit a new task')
  .argument('<description>', 'Task description')
  .option('-p, --priority <priority>', 'Task priority', 'normal')
  .action(async (description, options) => {
    console.log(`\nSubmitting task: ${description}\n`);
    const task = await taskQueue.enqueue({
      description,
      priority: options.priority as any,
      subtasks: [],
    });
    console.log(`Task submitted: ${task.id}`);
    console.log(`Priority: ${task.priority}`);
  });

// Interactive mode
program
  .command('interactive')
  .alias('i')
  .description('Start interactive mode')
  .action(async () => {
    console.log('\n=== Agent Fabric Interactive Mode ===\n');
    const readline = await import('readline');
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

    const question = (prompt: string): Promise<string> => {
      return new Promise(resolve => rl.question(prompt, resolve));
    };

    try {
      const task = await question('What would you like the agents to do? ');
      console.log(`\nSubmitting task: ${task}\n`);
      const result = await taskQueue.enqueue({
        description: task,
        priority: 'normal',
        subtasks: [],
      });
      console.log(`Task submitted: ${result.id}`);
    } finally {
      rl.close();
    }
  });

// Submit task prompt (no interactive)
program
  .command('ask')
  .description('Ask the agents a question')
  .argument('<question>', 'Your question')
  .action(async (question) => {
    console.log(`\nAsking: ${question}\n`);
    const task = await taskQueue.enqueue({
      description: question,
      priority: 'normal',
      subtasks: [],
    });
    console.log(`Task submitted: ${task.id}`);
    console.log('Use "agent-fabric status" to check progress');
  });

// Scale commands
program
  .command('scale')
  .description('Scale agents')
  .argument('<count>', 'Number of agents to add')
  .option('-r, --role <role>', 'Agent role')
  .action(async (count: string, options: any) => {
    const newAgents = await agentRegistry.scaleUp(parseInt(count), options.role as any);
    console.log(`\nAdded ${newAgents.length} agents`);
  });

// API Key management
program
  .command('apikey')
  .description('Manage API keys')
  .action(() => {
    console.log('\n=== API Key Management ===\n');
    console.log('Usage: agent-fabric apikey <subcommand>');
    console.log('');
    console.log('Subcommands:');
    console.log('  list     - List all API keys');
    console.log('  create   - Create a new API key');
    console.log('  revoke   - Revoke an API key');
  });

// List API keys
program
  .command('apikey:list')
  .description('List all API keys')
  .action(() => {
    const keys = apiKeyPersistence.getAll();
    console.log('\n=== API Keys ===\n');
    if (keys.length === 0) {
      console.log('No API keys found');
    } else {
      for (const key of keys) {
        console.log(`Name: ${key.name}`);
        console.log(`  Role: ${key.role}`);
        console.log(`  Rate Limit: ${key.rate_limit}/min`);
        console.log(`  Created: ${key.created_at}`);
        console.log(`  Last Used: ${key.last_used_at || 'Never'}`);
        console.log('');
      }
    }
  });

// Create API key
program
  .command('apikey:create')
  .description('Create a new API key')
  .argument('<name>', 'Key name')
  .option('-r, --role <role>', 'Role (admin, user, readonly)', 'user')
  .action((name, options) => {
    const key = `af_${uuidv4().replace(/-/g, '')}`;
    apiKeyPersistence.create(key, name, options.role);
    console.log('\n=== API Key Created ===\n');
    console.log(`Name: ${name}`);
    console.log(`Key: ${key}`);
    console.log(`Role: ${options.role}`);
    console.log('\n⚠️  Save this key - it will not be shown again!\n');
  });

// Revoke API key
program
  .command('apikey:revoke')
  .description('Revoke an API key')
  .argument('<id>', 'API key ID')
  .action((id) => {
    apiKeyPersistence.delete(id);
    console.log(`\nAPI key ${id} has been revoked\n`);
  });

program.parse();
