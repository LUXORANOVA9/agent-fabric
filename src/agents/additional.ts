import { AgentRole } from '../../types.js';

// Additional specialized agent configurations
export const ADDITIONAL_AGENT_CONFIGS: Array<{
  name: string;
  type: 'manager' | 'worker';
  role: AgentRole;
  capabilities: string[];
  tools: string[];
}> = [
  {
    name: 'SecurityAgent',
    type: 'worker',
    role: 'security',
    capabilities: ['vulnerability_scanning', 'security_audit', 'penetration_testing', 'compliance'],
    tools: ['scan', 'audit', 'check_dependencies', 'analyze_logs'],
  },
  {
    name: 'DataScienceAgent',
    type: 'worker',
    role: 'data_scientist',
    capabilities: ['machine_learning', 'data_analysis', 'statistical_modeling', 'visualization'],
    tools: ['analyze', 'train_model', 'predict', 'visualize'],
  },
  {
    name: 'QAAgent',
    type: 'worker',
    role: 'qa',
    capabilities: ['test_automation', 'test_planning', 'bug_tracking', 'quality_metrics'],
    tools: ['run_tests', 'generate_report', 'track_bugs', 'coverage'],
  },
  {
    name: 'DevOpsAgent',
    type: 'worker',
    role: 'devops',
    capabilities: ['infrastructure', 'monitoring', 'incident_response', 'deployment_automation'],
    tools: ['deploy', 'scale', 'monitor', 'rollback'],
  },
  {
    name: 'LegalAgent',
    type: 'worker',
    role: 'legal',
    capabilities: ['contract_review', 'compliance_check', 'risk_assessment', 'policy_analysis'],
    tools: ['review', 'check_compliance', 'assess_risk', 'analyze_policy'],
  },
  {
    name: 'FinanceAgent',
    type: 'worker',
    role: 'finance',
    capabilities: ['financial_analysis', 'budgeting', 'forecasting', 'risk_analysis'],
    tools: ['analyze_finances', 'forecast', 'budget', 'calculate_risk'],
  },
  {
    name: 'HealthcareAgent',
    type: 'worker',
    role: 'healthcare',
    capabilities: ['medical_analysis', 'patient_data', 'clinical_trials', 'compliance'],
    tools: ['analyze_medical', 'check_interactions', 'summarize_trials', 'comply'],
  },
  {
    name: 'EducationAgent',
    type: 'worker',
    role: 'education',
    capabilities: ['curriculum_design', 'assessment', 'tutoring', 'learning_analysis'],
    tools: ['design_curriculum', 'assess', 'tutor', 'analyze_learning'],
  },
  {
    name: 'SalesAgent',
    type: 'worker',
    role: 'sales',
    capabilities: ['lead_generation', 'crm_management', 'sales_forecasting', 'negotiation'],
    tools: ['find_leads', 'update_crm', 'forecast', 'analyze_deals'],
  },
  {
    name: 'CustomerSupportAgent',
    type: 'worker',
    role: 'support',
    capabilities: ['ticket_management', 'knowledge_base', 'sentiment_analysis', 'escalation'],
    tools: ['create_ticket', 'search_kb', 'analyze_sentiment', 'escalate'],
  },
];

export function getAllAgentConfigs(): Array<{
  name: string;
  type: 'manager' | 'worker';
  role: AgentRole;
  capabilities: string[];
  tools: string[];
}> {
  // Base agents from AgentRegistry
  const baseAgents = [
    { name: 'Coordinator', type: 'manager' as const, role: 'coordinator' as AgentRole, capabilities: ['task_planning', 'delegation', 'result_aggregation'], tools: ['delegate', 'aggregate', 'notify'] },
    { name: 'Planner', type: 'manager' as const, role: 'planner' as AgentRole, capabilities: ['task_decomposition', 'planning', 'estimation'], tools: ['decompose', 'plan', 'estimate'] },
    { name: 'Researcher', type: 'worker' as const, role: 'researcher' as AgentRole, capabilities: ['web_search', 'data_gathering', 'fact_checking'], tools: ['search', 'fetch', 'scrape'] },
    { name: 'Coder', type: 'worker' as const, role: 'coder' as AgentRole, capabilities: ['code_generation', 'code_review', 'debugging'], tools: ['write_code', 'review_code', 'debug', 'execute'] },
    { name: 'Executor', type: 'worker' as const, role: 'executor' as AgentRole, capabilities: ['command_execution', 'script_running', 'process_management'], tools: ['bash', 'run_script', 'manage_process'] },
    { name: 'FileAgent', type: 'worker' as const, role: 'file_agent' as AgentRole, capabilities: ['file_operations', 'directory_management', 'file_search'], tools: ['read_file', 'write_file', 'list_dir', 'glob'] },
    { name: 'APIAgent', type: 'worker' as const, role: 'api_agent' as AgentRole, capabilities: ['api_calls', 'webhooks', 'integration'], tools: ['http_get', 'http_post', 'webhook'] },
    { name: 'DatabaseAgent', type: 'worker' as const, role: 'database_agent' as AgentRole, capabilities: ['query_execution', 'data_manipulation', 'schema_management'], tools: ['sql_query', 'insert', 'update', 'delete'] },
    { name: 'MemoryAgent', type: 'worker' as const, role: 'memory_agent' as AgentRole, capabilities: ['context_management', 'persistence', 'retrieval'], tools: ['store', 'retrieve', 'search_memory'] },
    { name: 'CICDAgent', type: 'worker' as const, role: 'cicd_agent' as AgentRole, capabilities: ['build', 'test', 'deploy', 'release_management'], tools: ['build', 'test', 'deploy', 'release'] },
    { name: 'Analyst', type: 'worker' as const, role: 'analyst' as AgentRole, capabilities: ['data_processing', 'analysis', 'visualization'], tools: ['analyze', 'visualize', 'transform'] },
    { name: 'Creative', type: 'worker' as const, role: 'creative' as AgentRole, capabilities: ['content_generation', 'writing', 'creative_thinking'], tools: ['generate_content', 'write', 'ideate'] },
    { name: 'Generalist', type: 'worker' as const, role: 'generalist' as AgentRole, capabilities: ['general_assistance', 'multi_domain', 'adaptation'], tools: ['assist', 'delegate_to', 'adapt'] },
  ];

  return [...baseAgents, ...ADDITIONAL_AGENT_CONFIGS];
}
