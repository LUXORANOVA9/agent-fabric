// Agent Types and Interfaces

export type AgentStatus = 'idle' | 'busy' | 'thinking' | 'waiting' | 'error';
export type AgentType = 'manager' | 'worker';
export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type TaskPriority = 'low' | 'normal' | 'high' | 'urgent';
export type LLMTier = 'fast' | 'balanced' | 'powerful';

export interface Agent {
  id: string;
  name: string;
  type: AgentType;
  role: AgentRole;
  status: AgentStatus;
  capabilities: string[];
  tools: string[];
  currentTaskId?: string;
  createdAt: Date;
  lastActiveAt: Date;
}

export type AgentRole =
  | 'coordinator'      // Task orchestration
  | 'planner'         // Task decomposition
  | 'researcher'      // Web search, data gathering
  | 'coder'           // Write, review, debug code
  | 'executor'        // Run commands, scripts
  | 'file_agent'      // File operations
  | 'api_agent'       // External API calls
  | 'database_agent'  // DB operations
  | 'memory_agent'    // Context/persistence
  | 'cicd_agent'      // Build, test, deploy
  | 'analyst'         // Data processing
  | 'creative'        // Content generation
  | 'generalist'       // General purpose
  | 'security'        // Security analysis
  | 'data_scientist'  // ML, data analysis
  | 'qa'             // Quality assurance
  | 'devops'         // Infrastructure
  | 'legal'          // Legal review
  | 'finance'        // Financial analysis
  | 'healthcare'     // Medical/health
  | 'education'       // Learning, teaching
  | 'seo'            // Search optimization
  | 'marketing'       // Campaign creation, content strategy
  | 'ux'             // User experience analysis
  | 'research';      // Deep research, citations

export interface Task {
  id: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedAgentId?: string;
  parentTaskId?: string;
  subtasks: string[];
  result?: TaskResult;
  createdAt: Date;
  startedAt?: Date;
  completedAt?: Date;
  error?: string;
}

export interface TaskResult {
  success: boolean;
  output?: string;
  artifacts?: Artifact[];
  errors?: string[];
  error?: string;
  metrics?: TaskMetrics;
}

export interface Artifact {
  type: 'file' | 'data' | 'url' | 'code' | 'image';
  name: string;
  content: string;
  path?: string;
}

export interface TaskMetrics {
  tokensUsed?: number;
  duration?: number;
  agentSwitches?: number;
  toolCalls?: number;
}

export interface Message {
  id: string;
  type: 'request' | 'response' | 'broadcast' | 'error';
  fromAgentId: string;
  toAgentId?: string;
  channel?: string;
  payload: any;
  timestamp: Date;
}

export interface Tool {
  name: string;
  description: string;
  parameters: Record<string, any>;
  handler: ToolHandler;
}

export type ToolHandler = (params: Record<string, any>) => Promise<ToolResult>;

export interface ToolResult {
  success: boolean;
  output?: any;
  error?: string;
}

export interface LLMRequest {
  model: string;
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
  temperature?: number;
  maxTokens?: number;
}

export interface LLMResponse {
  content: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
}
