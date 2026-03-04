import dotenv from 'dotenv';
dotenv.config();

export const config = {
  ports: {
    api: parseInt(process.env.AGENT_FABRIC_API_PORT || '5000'),
    web: parseInt(process.env.AGENT_FABRIC_WEB_PORT || '5001'),
    ws: parseInt(process.env.AGENT_FABRIC_WS_PORT || '5002'),
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
  llm: {
    openai: {
      apiKey: process.env.OPENAI_API_KEY || '',
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      fastModel: process.env.OPENAI_FAST_MODEL || 'gpt-4o-mini',
    },
    anthropic: {
      apiKey: process.env.ANTHROPIC_API_KEY || '',
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-20250514',
      fastModel: process.env.ANTHROPIC_FAST_MODEL || 'claude-haiku-20240307',
    },
    gemini: {
      apiKey: process.env.GEMINI_API_KEY || '',
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
      fastModel: process.env.GEMINI_FAST_MODEL || 'gemini-1.5-flash',
    },
    groq: {
      apiKey: process.env.GROQ_API_KEY || '',
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      fastModel: process.env.GROQ_FAST_MODEL || 'llama-3.1-8b-instant',
    },
    mistral: {
      apiKey: process.env.MISTRAL_API_KEY || '',
      model: process.env.MISTRAL_MODEL || 'mistral-large-latest',
      fastModel: process.env.MISTRAL_FAST_MODEL || 'mistral-small-latest',
    },
  },
  database: {
    postgres: {
      connectionString: process.env.POSTGRES_URL || '',
    },
    mongodb: {
      connectionString: process.env.MONGODB_URL || '',
    },
    redis: {
      connectionString: process.env.REDIS_URL || '',
    },
  },
  agents: {
    maxConcurrent: parseInt(process.env.MAX_CONCURRENT_AGENTS || '10'),
    maxSubagents: parseInt(process.env.MAX_SUBAGENTS || '8'),
    timeout: parseInt(process.env.AGENT_TIMEOUT || '300000'),
  },
};

export type Config = typeof config;
