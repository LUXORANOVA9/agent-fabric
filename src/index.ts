import dotenv from 'dotenv';
dotenv.config();

import { config } from './config.js';
import { agentRegistry } from './orchestrator/AgentRegistry.js';
import { taskQueue } from './orchestrator/TaskQueue.js';
import { startServer } from './interfaces/api/server.js';
import { llmRouter } from './llm-router/Router.js';

async function main() {
  console.log('=== Agent Fabric ===');
  console.log('Multi-Agent AI System\n');

  // Check LLM configuration
  if (!llmRouter.isConfigured()) {
    console.warn('⚠️  No LLM provider configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY');
  } else {
    console.log(`✓ LLM Provider: ${llmRouter.getProvider()}`);
  }

  // Display agent stats
  const stats = agentRegistry.getStats();
  console.log(`✓ Agents initialized: ${stats.total} (${stats.idle} idle, ${stats.busy} busy)`);
  console.log('  Roles:', Object.entries(stats.byRole).map(([r, c]) => `${r}(${c})`).join(', '));

  // Start API server
  startServer();

  console.log(`\n🚀 Agent Fabric ready!`);
  console.log(`   API: http://localhost:${config.ports.api}`);
  console.log(`   Web: http://localhost:${config.ports.web} (if started)`);
  console.log('\n   Commands:');
  console.log('   - npm run cli -- status     # Check status');
  console.log('   - npm run cli -- task "..." # Submit task');
  console.log('   - npm run cli -- ask "?"    # Ask question');
}

main().catch(console.error);
