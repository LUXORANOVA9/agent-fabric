import Bull from 'bull';
import { config } from '../config.js';
import { Task, TaskStatus, TaskPriority } from '../types.js';
import { v4 as uuidv4 } from 'uuid';

export class TaskQueue {
  private queue: Bull.Queue;
  private processing: Map<string, Bull.Job> = new Map();

  constructor() {
    this.queue = new Bull('agent-tasks', {
      redis: {
        host: config.redis.host,
        port: config.redis.port,
      },
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.queue.on('completed', (job, result) => {
      console.log(`Task ${job.id} completed`);
      this.processing.delete(job.id!);
    });

    this.queue.on('failed', (job, err) => {
      console.error(`Task ${job.id} failed:`, err.message);
      this.processing.delete(job.id!);
    });

    this.queue.on('error', (error) => {
      console.error('Queue error:', error);
    });
  }

  async enqueue(task: Omit<Task, 'id' | 'createdAt' | 'status'>): Promise<Task> {
    const taskWithDefaults: Task = {
      id: uuidv4(),
      description: task.description,
      priority: task.priority || 'normal',
      subtasks: task.subtasks || [],
      status: 'pending',
      createdAt: new Date(),
    };

    const job = await this.queue.add(taskWithDefaults, {
      priority: this.getPriorityValue(taskWithDefaults.priority),
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    });

    this.processing.set(job.id!, job);
    return taskWithDefaults;
  }

  private getPriorityValue(priority: TaskPriority): number {
    const priorities: Record<TaskPriority, number> = {
      urgent: 1,
      high: 2,
      normal: 3,
      low: 4,
    };
    return priorities[priority];
  }

  async getTaskStatus(taskId: string): Promise<TaskStatus | null> {
    const job = await this.queue.getJob(taskId);
    if (!job) return null;

    if (job.isCompleted()) return 'completed';
    if (job.isFailed()) return 'failed';
    if (job.isActive()) return 'running';
    if (job.isWaiting()) return 'pending';
    if (job.isDelayed()) return 'pending';
    return 'pending';
  }

  async cancelTask(taskId: string): Promise<boolean> {
    const job = await this.queue.getJob(taskId);
    if (!job) return false;

    await job.remove();
    this.processing.delete(taskId);
    return true;
  }

  async getAllTasks(): Promise<Bull.Job[]> {
    const [waiting, active, completed, failed] = await Promise.all([
      this.queue.getWaiting(),
      this.queue.getActive(),
      this.queue.getCompleted(),
      this.queue.getFailed(),
    ]);
    return [...waiting, ...active, ...completed, ...failed];
  }

  async processTask(
    processor: (task: Task) => Promise<void>
  ): Promise<void> {
    this.queue.process(async (job) => {
      const task = job.data as Task;
      await processor(task);
      return { success: true, taskId: task.id };
    });
  }

  async close(): Promise<void> {
    await this.queue.close();
  }
}

export const taskQueue = new TaskQueue();
