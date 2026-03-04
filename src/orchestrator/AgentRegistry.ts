import { Agent, AgentStatus, AgentType, AgentRole } from '../types.js';
import { v4 as uuidv4 } from 'uuid';

// Predefined agent configurations
const AGENT_CONFIGS: Array<{
  name: string;
  type: AgentType;
  role: AgentRole;
  capabilities: string[];
  tools: string[];
}> = [
  {
    name: 'Coordinator',
    type: 'manager',
    role: 'coordinator',
    capabilities: ['task_planning', 'delegation', 'result_aggregation'],
    tools: ['delegate', 'aggregate', 'notify'],
  },
  {
    name: 'Planner',
    type: 'manager',
    role: 'planner',
    capabilities: ['task_decomposition', 'planning', 'estimation'],
    tools: ['decompose', 'plan', 'estimate'],
  },
  {
    name: 'Researcher',
    type: 'worker',
    role: 'researcher',
    capabilities: ['web_search', 'data_gathering', 'fact_checking'],
    tools: ['search', 'fetch', 'scrape'],
  },
  {
    name: 'Coder',
    type: 'worker',
    role: 'coder',
    capabilities: ['code_generation', 'code_review', 'debugging'],
    tools: ['write_code', 'review_code', 'debug', 'execute'],
  },
  {
    name: 'Executor',
    type: 'worker',
    role: 'executor',
    capabilities: ['command_execution', 'script_running', 'process_management'],
    tools: ['bash', 'run_script', 'manage_process'],
  },
  {
    name: 'FileAgent',
    type: 'worker',
    role: 'file_agent',
    capabilities: ['file_operations', 'directory_management', 'file_search'],
    tools: ['read_file', 'write_file', 'list_dir', 'glob'],
  },
  {
    name: 'APIAgent',
    type: 'worker',
    role: 'api_agent',
    capabilities: ['api_calls', 'webhooks', 'integration'],
    tools: ['http_get', 'http_post', 'webhook'],
  },
  {
    name: 'DatabaseAgent',
    type: 'worker',
    role: 'database_agent',
    capabilities: ['query_execution', 'data_manipulation', 'schema_management'],
    tools: ['sql_query', 'insert', 'update', 'delete'],
  },
  {
    name: 'MemoryAgent',
    type: 'worker',
    role: 'memory_agent',
    capabilities: ['context_management', 'persistence', 'retrieval'],
    tools: ['store', 'retrieve', 'search_memory'],
  },
  {
    name: 'CICDAgent',
    type: 'worker',
    role: 'cicd_agent',
    capabilities: ['build', 'test', 'deploy', 'release_management'],
    tools: ['build', 'test', 'deploy', 'release'],
  },
  {
    name: 'Analyst',
    type: 'worker',
    role: 'analyst',
    capabilities: ['data_processing', 'analysis', 'visualization'],
    tools: ['analyze', 'visualize', 'transform'],
  },
  {
    name: 'Creative',
    type: 'worker',
    role: 'creative',
    capabilities: ['content_generation', 'writing', 'creative_thinking'],
    tools: ['generate_content', 'write', 'ideate'],
  },
  {
    name: 'Generalist',
    type: 'worker',
    role: 'generalist',
    capabilities: ['general_assistance', 'multi_domain', 'adaptation'],
    tools: ['assist', 'delegate_to', 'adapt'],
  },
  // Additional specialized agents
  {
    name: 'SecurityAgent',
    type: 'worker',
    role: 'security',
    capabilities: ['vulnerability_scanning', 'security_audit', 'compliance'],
    tools: ['scan', 'audit', 'security_report'],
  },
  {
    name: 'DataScienceAgent',
    type: 'worker',
    role: 'data_scientist',
    capabilities: ['machine_learning', 'data_analysis', 'visualization'],
    tools: ['analyze_data', 'train_model', 'visualize'],
  },
  {
    name: 'QAAgent',
    type: 'worker',
    role: 'qa',
    capabilities: ['test_automation', 'quality_assurance', 'bug_tracking'],
    tools: ['run_tests', 'generate_report', 'track_bugs'],
  },
  {
    name: 'DevOpsAgent',
    type: 'worker',
    role: 'devops',
    capabilities: ['infrastructure', 'configuration_management', 'monitoring'],
    tools: ['deploy_infra', 'configure', 'monitor'],
  },
  {
    name: 'LegalAgent',
    type: 'worker',
    role: 'legal',
    capabilities: ['contract_review', 'compliance_check', 'risk_assessment'],
    tools: ['review_contract', 'check_compliance', 'assess_risk'],
  },
  {
    name: 'FinanceAgent',
    type: 'worker',
    role: 'finance',
    capabilities: ['financial_analysis', 'budgeting', 'forecasting'],
    tools: ['analyze_finances', 'forecast', 'budget'],
  },
];

export class AgentRegistry {
  private agents: Map<string, Agent> = new Map();
  private idleAgents: Set<string> = new Set();

  constructor() {
    this.initializeDefaultAgents();
  }

  private initializeDefaultAgents(): void {
    for (const config of AGENT_CONFIGS) {
      const agent: Agent = {
        id: uuidv4(),
        name: config.name,
        type: config.type,
        role: config.role,
        status: 'idle',
        capabilities: config.capabilities,
        tools: config.tools,
        createdAt: new Date(),
        lastActiveAt: new Date(),
      };
      this.agents.set(agent.id, agent);
      this.idleAgents.add(agent.id);
    }
  }

  getAgent(id: string): Agent | undefined {
    return this.agents.get(id);
  }

  getAllAgents(): Agent[] {
    return Array.from(this.agents.values());
  }

  getIdleAgents(): Agent[] {
    return Array.from(this.idleAgents).map(id => this.agents.get(id)!).filter(Boolean);
  }

  getAgentsByRole(role: AgentRole): Agent[] {
    return this.getAllAgents().filter(a => a.role === role);
  }

  getAvailableAgent(preferredRole?: AgentRole): Agent | undefined {
    const idle = this.getIdleAgents();
    if (preferredRole) {
      const preferred = idle.find(a => a.role === preferredRole);
      if (preferred) return preferred;
    }
    return idle[0];
  }

  assignTask(agentId: string, taskId: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    agent.currentTaskId = taskId;
    agent.status = 'busy';
    agent.lastActiveAt = new Date();
    this.idleAgents.delete(agentId);
    return true;
  }

  releaseAgent(agentId: string): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    agent.currentTaskId = undefined;
    agent.status = 'idle';
    agent.lastActiveAt = new Date();
    this.idleAgents.add(agentId);
    return true;
  }

  updateStatus(agentId: string, status: AgentStatus): boolean {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    agent.status = status;
    agent.lastActiveAt = new Date();
    return true;
  }

  getStats(): {
    total: number;
    idle: number;
    busy: number;
    byRole: Record<string, number>;
  } {
    const all = this.getAllAgents();
    return {
      total: all.length,
      idle: this.idleAgents.size,
      busy: all.length - this.idleAgents.size,
      byRole: all.reduce((acc, a) => {
        acc[a.role] = (acc[a.role] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
    };
  }

  async scaleUp(count: number, role?: AgentRole): Promise<Agent[]> {
    const newAgents: Agent[] = [];
    for (let i = 0; i < count; i++) {
      const agent: Agent = {
        id: uuidv4(),
        name: `Agent-${role || 'worker'}-${Date.now()}-${i}`,
        type: role === 'coordinator' || role === 'planner' ? 'manager' : 'worker',
        role: role || 'generalist',
        status: 'idle',
        capabilities: ['general_assistance'],
        tools: ['assist'],
        createdAt: new Date(),
        lastActiveAt: new Date(),
      };
      this.agents.set(agent.id, agent);
      this.idleAgents.add(agent.id);
      newAgents.push(agent);
    }
    return newAgents;
  }

  async scaleDown(agentIds: string[]): Promise<number> {
    let removed = 0;
    for (const id of agentIds) {
      const agent = this.agents.get(id);
      if (agent && agent.status === 'idle') {
        this.agents.delete(id);
        this.idleAgents.delete(id);
        removed++;
      }
    }
    return removed;
  }
}

export const agentRegistry = new AgentRegistry();
