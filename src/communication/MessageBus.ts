import { EventEmitter } from 'events';
import { Message } from '../types.js';

type MessageHandler = (message: Message) => void;

export class MessageBus extends EventEmitter {
  private channels: Map<string, Set<MessageHandler>> = new Map();
  private messageHistory: Message[] = [];
  private maxHistory = 1000;

  constructor() {
    super();
    this.setMaxListeners(100);
  }

  async publish(channel: string, payload: any): Promise<void> {
    const message: Message = {
      id: crypto.randomUUID(),
      type: payload.type || 'broadcast',
      fromAgentId: payload.fromAgentId || 'system',
      toAgentId: payload.toAgentId,
      channel,
      payload: payload.data || payload,
      timestamp: new Date(),
    };

    // Store in history
    this.messageHistory.push(message);
    if (this.messageHistory.length > this.maxHistory) {
      this.messageHistory.shift();
    }

    // Emit to channel subscribers
    const handlers = this.channels.get(channel);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(message);
        } catch (error) {
          console.error(`Message handler error on channel ${channel}:`, error);
        }
      }
    }

    // Also emit as event for wildcard subscribers
    this.emit('message', message);
  }

  subscribe(channel: string, handler: MessageHandler): () => void {
    if (!this.channels.has(channel)) {
      this.channels.set(channel, new Set());
    }
    this.channels.get(channel)!.add(handler);

    // Return unsubscribe function
    return () => {
      this.channels.get(channel)?.delete(handler);
    };
  }

  subscribeToAgent(agentId: string, handler: MessageHandler): () => void {
    return this.subscribe(`agent:${agentId}`, handler);
  }

  subscribeToRole(role: string, handler: MessageHandler): () => void {
    return this.subscribe(`role:${role}`, handler);
  }

  subscribeToAll(handler: MessageHandler): () => void {
    this.on('message', handler);
    return () => {
      this.off('message', handler);
    };
  }

  getHistory(channel?: string, limit = 100): Message[] {
    if (channel) {
      return this.messageHistory
        .filter(m => m.channel === channel)
        .slice(-limit);
    }
    return this.messageHistory.slice(-limit);
  }

  getChannels(): string[] {
    return Array.from(this.channels.keys());
  }

  getSubscriberCount(channel: string): number {
    return this.channels.get(channel)?.size || 0;
  }

  clearChannel(channel: string): void {
    this.channels.delete(channel);
  }

  clearAll(): void {
    this.channels.clear();
    this.messageHistory = [];
  }
}

export const messageBus = new MessageBus();
