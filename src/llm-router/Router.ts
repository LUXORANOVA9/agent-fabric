import OpenAI from 'openai';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import { LLMTier, LLMRequest } from '../types.js';

export type LLMProvider = 'openai' | 'anthropic' | 'gemini' | 'groq' | 'mistral';

export class LLMRouter {
  private openai: OpenAI | null = null;
  private anthropic: Anthropic | null = null;
  private genAI: GoogleGenerativeAI | null = null;
  private provider: LLMProvider = 'openai';

  constructor() {
    // Priority order: OpenAI > Anthropic > Gemini > Groq > Mistral
    if (config.llm.openai.apiKey) {
      this.openai = new OpenAI({ apiKey: config.llm.openai.apiKey });
      this.provider = 'openai';
    } else if (config.llm.anthropic.apiKey) {
      this.anthropic = new Anthropic({ apiKey: config.llm.anthropic.apiKey });
      this.provider = 'anthropic';
    } else if (config.llm.gemini.apiKey) {
      this.genAI = new GoogleGenerativeAI(config.llm.gemini.apiKey);
      this.provider = 'gemini';
    } else if (config.llm.groq.apiKey) {
      // Groq uses OpenAI-compatible API
      this.openai = new OpenAI({
        apiKey: config.llm.groq.apiKey,
        baseURL: 'https://api.groq.com/openai/v1',
      });
      this.provider = 'groq';
    } else if (config.llm.mistral.apiKey) {
      // Mistral uses OpenAI-compatible API
      this.openai = new OpenAI({
        apiKey: config.llm.mistral.apiKey,
        baseURL: 'https://api.mistral.ai/v1',
      });
      this.provider = 'mistral';
    }
  }

  async route(
    messages: LLMRequest['messages'],
    tier: LLMTier = 'balanced'
  ): Promise<string> {
    switch (this.provider) {
      case 'openai':
        return this.routeOpenAI(messages, tier);
      case 'anthropic':
        return this.routeAnthropic(messages, tier);
      case 'gemini':
        return this.routeGemini(messages, tier);
      case 'groq':
        return this.routeGroq(messages, tier);
      case 'mistral':
        return this.routeMistral(messages, tier);
      default:
        throw new Error('No LLM provider configured');
    }
  }

  private async routeOpenAI(
    messages: LLMRequest['messages'],
    tier: LLMTier
  ): Promise<string> {
    if (!this.openai) throw new Error('OpenAI not configured');

    const model = this.getModel(tier, 'openai');
    const temperature = this.getTemperature(tier);
    const maxTokens = this.getMaxTokens(tier);

    const response = await this.openai.chat.completions.create({
      model,
      messages,
      temperature,
      maxTokens,
    });

    return response.choices[0]?.message?.content || '';
  }

  private async routeAnthropic(
    messages: LLMRequest['messages'],
    tier: LLMTier
  ): Promise<string> {
    if (!this.anthropic) throw new Error('Anthropic not configured');

    const model = this.getModel(tier, 'anthropic');
    const temperature = this.getTemperature(tier);
    const maxTokens = this.getMaxTokens(tier);

    const system = messages.find(m => m.role === 'system')?.content || '';
    const anthropicMessages = messages
      .filter(m => m.role !== 'system')
      .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }));

    const response = await this.anthropic.messages.create({
      model,
      messages: anthropicMessages,
      system,
      temperature,
      max_tokens: maxTokens,
    });

    return response.content[0]?.type === 'text'
      ? response.content[0].text
      : '';
  }

  private async routeGemini(
    messages: LLMRequest['messages'],
    tier: LLMTier
  ): Promise<string> {
    if (!this.genAI) throw new Error('Gemini not configured');

    const modelName = this.getModel(tier, 'gemini');
    const model = this.genAI.getGenerativeModel({ model: modelName });

    const system = messages.find(m => m.role === 'system')?.content || '';
    const conversation = messages
      .filter(m => m.role !== 'system')
      .map(m => `${m.role}: ${m.content}`)
      .join('\n');

    const prompt = system ? `${system}\n\n${conversation}` : conversation;
    const generationConfig = {
      temperature: this.getTemperature(tier),
      maxOutputTokens: this.getMaxTokens(tier),
    };

    const result = await model.generateContent({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
    });

    return result.response.text() || '';
  }

  private async routeGroq(
    messages: LLMRequest['messages'],
    tier: LLMTier
  ): Promise<string> {
    if (!this.openai) throw new Error('Groq not configured');

    const model = this.getModel(tier, 'groq');
    const temperature = this.getTemperature(tier);
    const maxTokens = this.getMaxTokens(tier);

    const response = await this.openai.chat.completions.create({
      model,
      messages,
      temperature,
      maxTokens,
    });

    return response.choices[0]?.message?.content || '';
  }

  private async routeMistral(
    messages: LLMRequest['messages'],
    tier: LLMTier
  ): Promise<string> {
    if (!this.openai) throw new Error('Mistral not configured');

    const model = this.getModel(tier, 'mistral');
    const temperature = this.getTemperature(tier);
    const maxTokens = this.getMaxTokens(tier);

    const response = await this.openai.chat.completions.create({
      model,
      messages,
      temperature,
      maxTokens,
    });

    return response.choices[0]?.message?.content || '';
  }

  private getModel(tier: LLMTier, provider: LLMProvider): string {
    const providerConfig = config.llm[provider];
    switch (tier) {
      case 'fast':
        return providerConfig.fastModel;
      case 'powerful':
        return providerConfig.model;
      case 'balanced':
      default:
        return providerConfig.model;
    }
  }

  private getTemperature(tier: LLMTier): number {
    switch (tier) {
      case 'fast':
        return 0.3;
      case 'powerful':
        return 0.7;
      case 'balanced':
      default:
        return 0.5;
    }
  }

  private getMaxTokens(tier: LLMTier): number {
    switch (tier) {
      case 'fast':
        return 1000;
      case 'powerful':
        return 4000;
      case 'balanced':
      default:
        return 2000;
    }
  }

  getProvider(): LLMProvider {
    return this.provider;
  }

  isConfigured(): boolean {
    return !!(
      this.openai ||
      this.anthropic ||
      this.genAI ||
      config.llm.groq.apiKey ||
      config.llm.mistral.apiKey
    );
  }
}

export const llmRouter = new LLMRouter();
