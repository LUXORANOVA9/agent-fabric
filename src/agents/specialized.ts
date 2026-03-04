import { Agent, Task, TaskResult, LLMTier, AgentRole } from '../types.js';
import { agentRegistry } from '../orchestrator/AgentRegistry.js';
import { llmRouter } from '../llm-router/Router.js';

// Extended agent configurations with new specialized agents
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
    tools: ['scan', 'audit', 'check_dependencies', 'security_report'],
  },
  {
    name: 'DataScienceAgent',
    type: 'worker',
    role: 'data_scientist',
    capabilities: ['machine_learning', 'data_analysis', 'statistical_modeling', 'visualization'],
    tools: ['analyze_data', 'train_model', 'predict', 'visualize'],
  },
  {
    name: 'QAAgent',
    type: 'worker',
    role: 'qa',
    capabilities: ['test_automation', 'quality_assurance', 'bug_tracking', 'performance_testing'],
    tools: ['run_tests', 'generate_report', 'track_bugs', 'measure_coverage'],
  },
  {
    name: 'DevOpsAgent',
    type: 'worker',
    role: 'devops',
    capabilities: ['infrastructure', 'configuration_management', 'monitoring', 'incident_response'],
    tools: ['deploy_infra', 'configure', 'monitor', 'respond_incident'],
  },
  {
    name: 'LegalAgent',
    type: 'worker',
    role: 'legal',
    capabilities: ['contract_review', 'compliance_check', 'risk_assessment', 'policy_analysis'],
    tools: ['review_contract', 'check_compliance', 'assess_risk', 'analyze_policy'],
  },
  {
    name: 'FinanceAgent',
    type: 'worker',
    role: 'finance',
    capabilities: ['financial_analysis', 'budgeting', 'forecasting', 'risk_management'],
    tools: ['analyze_finances', 'forecast', 'budget', 'assess_risk'],
  },
  {
    name: 'HealthcareAgent',
    type: 'worker',
    role: 'healthcare',
    capabilities: ['medical_analysis', 'patient_records', 'diagnosis_assist', 'treatment_planning'],
    tools: ['analyze_medical', 'review_records', 'assist_diagnosis', 'plan_treatment'],
  },
  {
    name: 'EducationAgent',
    type: 'worker',
    role: 'education',
    capabilities: ['curriculum_design', 'assessment', 'tutoring', 'learning_analysis'],
    tools: ['design_curriculum', 'assess', 'tutor', 'analyze_learning'],
  },
  {
    name: 'SEOAgent',
    type: 'worker',
    role: 'seo',
    capabilities: ['keyword_research', 'on_page_optimization', 'backlink_analysis', 'seo_audit'],
    tools: ['analyze_keywords', 'audit_site', 'track_rankings', 'optimize_content'],
  },
  {
    name: 'MarketingAgent',
    type: 'worker',
    role: 'marketing',
    capabilities: ['campaign_creation', 'content_strategy', 'social_media', 'analytics'],
    tools: ['create_campaign', 'write_content', 'analyze_metrics', 'plan_strategy'],
  },
  {
    name: 'UXAgent',
    type: 'worker',
    role: 'ux',
    capabilities: ['user_research', 'usability_analysis', 'design_review', 'accessibility'],
    tools: ['analyze_ux', 'review_design', 'conduct_research', 'audit_accessibility'],
  },
  {
    name: 'ResearchAgent',
    type: 'worker',
    role: 'research',
    capabilities: ['deep_research', 'citation_gathering', 'literature_review', 'source_verification'],
    tools: ['research_topic', 'find_citations', 'review_literature', 'verify_sources'],
  },
];

// Security Agent
export class SecurityAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a security expert agent. Analyze and address security concerns.

Task: ${task.description}

Provide a comprehensive security analysis including:
1. Potential vulnerabilities
2. Risk assessment
3. Recommended mitigations
4. Compliance considerations
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a security expert. Provide thorough security analysis.' },
        { role: 'user', content: prompt },
      ], 'powerful');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Data Science Agent
export class DataScienceAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a data science expert. Analyze data and build models.

Task: ${task.description}

Provide:
1. Data analysis approach
2. Recommended algorithms
3. Expected insights
4. Visualization recommendations
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a data science expert. Provide thorough data analysis.' },
        { role: 'user', content: prompt },
      ], 'powerful');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// QA Agent
export class QAAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a QA expert. Ensure software quality.

Task: ${task.description}

Provide:
1. Test strategy
2. Edge cases to consider
3. Quality metrics
4. Risk areas
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a QA expert. Provide comprehensive testing guidance.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// DevOps Agent
export class DevOpsAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a DevOps expert. Handle infrastructure and deployments.

Task: ${task.description}

Provide:
1. Infrastructure approach
2. Deployment strategy
3. Monitoring recommendations
4. Incident response plan
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a DevOps expert. Provide infrastructure and deployment guidance.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Legal Agent
export class LegalAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a legal expert. Review contracts and assess legal risks.

Task: ${task.description}

Provide:
1. Legal implications
2. Risk assessment
3. Recommended actions
4. Compliance notes
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a legal expert. Provide legal analysis. Note: This is not legal advice.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Finance Agent
export class FinanceAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a finance expert. Analyze financial data and provide insights.

Task: ${task.description}

Provide:
1. Financial analysis
2. Recommendations
3. Risk assessment
4. Forecasting
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a finance expert. Provide financial analysis and guidance.' },
        { role: 'user', content: prompt },
      ], 'powerful');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Healthcare Agent
export class HealthcareAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a healthcare expert. Assist with medical/health-related tasks.

Task: ${task.description}

Provide:
1. Analysis
2. Considerations
3. Recommendations
Note: This is not medical advice. Always consult professionals.

`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a healthcare expert. Provide health-related guidance. Note: Not medical advice.' },
        { role: 'user', content: prompt },
      ], 'powerful');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Education Agent
export class EducationAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are an education expert. Assist with learning and teaching.

Task: ${task.description}

Provide:
1. Learning approach
2. Curriculum suggestions
3. Assessment strategy
4. Educational recommendations
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are an education expert. Provide learning and teaching guidance.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// SEO Agent
export class SEOAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are an SEO expert. Optimize content for search engines.

Task: ${task.description}

Provide:
1. Keyword recommendations
2. On-page SEO suggestions
3. Content optimization tips
4. Technical SEO audit if applicable
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are an SEO expert. Provide optimization guidance.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Marketing Agent
export class MarketingAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a marketing expert. Create campaigns and content strategies.

Task: ${task.description}

Provide:
1. Campaign strategy
2. Content recommendations
3. Target audience analysis
4. Channel suggestions
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a marketing expert. Provide campaign and content guidance.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// UX Agent
export class UXAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a UX expert. Analyze and improve user experience.

Task: ${task.description}

Provide:
1. Usability analysis
2. Design recommendations
3. Accessibility considerations
4. User research insights
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a UX expert. Provide user experience analysis.' },
        { role: 'user', content: prompt },
      ], 'balanced');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }
}

// Research Agent
export class ResearchAgent {
  async execute(task: Task): Promise<TaskResult> {
    const prompt = `
You are a research expert. Conduct deep research with citations.

Task: ${task.description}

Provide:
1. Summary of findings
2. Key sources and citations
3. Literature review
4. Data verification
`;

    try {
      const result = await llmRouter.route([
        { role: 'system', content: 'You are a research expert. Provide thorough research with citations.' },
        { role: 'user', content: prompt },
      ], 'powerful');

      return { success: true, output: result };
    } catch (error: any) {
      return { success: false, errors: [error.message] };
    }
  }
}

// Registry of specialized agents - placed after all class definitions
export const specializedAgents = {
  security: new SecurityAgent(),
  data_scientist: new DataScienceAgent(),
  qa: new QAAgent(),
  devops: new DevOpsAgent(),
  legal: new LegalAgent(),
  finance: new FinanceAgent(),
  healthcare: new HealthcareAgent(),
  education: new EducationAgent(),
  seo: new SEOAgent(),
  marketing: new MarketingAgent(),
  ux: new UXAgent(),
  research: new ResearchAgent(),
};
