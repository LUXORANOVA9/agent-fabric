import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

interface Agent {
  id: string;
  name: string;
  type: string;
  role: string;
  status: string;
  capabilities: string[];
  tools: string[];
}

interface Task {
  id: string;
  description: string;
  status: string;
  priority: string;
  createdAt: string;
}

interface Message {
  id: string;
  type: string;
  fromAgentId: string;
  toAgentId?: string;
  channel?: string;
  payload: any;
  timestamp: string;
}

interface AppState {
  socket: Socket | null;
  connected: boolean;
  agents: Agent[];
  tasks: Task[];
  messages: Message[];
  activeView: 'dashboard' | 'agents' | 'tasks' | 'messages';

  connect: () => void;
  disconnect: () => void;
  setActiveView: (view: 'dashboard' | 'agents' | 'tasks' | 'messages') => void;

  setAgents: (agents: Agent[]) => void;
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  addMessage: (message: Message) => void;
}

export const useStore = create<AppState>((set, get) => ({
  socket: null,
  connected: false,
  agents: [],
  tasks: [],
  messages: [],
  activeView: 'dashboard',

  connect: () => {
    const socket = io();

    socket.on('connect', () => {
      set({ connected: true });
    });

    socket.on('disconnect', () => {
      set({ connected: false });
    });

    socket.on('message', (message: Message) => {
      set(state => ({
        messages: [...state.messages.slice(-99), message]
      }));
    });

    socket.on('task:created', (task: Task) => {
      set(state => ({
        tasks: [...state.tasks, task]
      }));
    });

    // Fetch initial data
    fetch('/api/agents')
      .then(r => r.json())
      .then(agents => set({ agents }));

    fetch('/api/tasks')
      .then(r => r.json())
      .then(tasks => set({ tasks }));

    fetch('/api/messages')
      .then(r => r.json())
      .then(messages => set({ messages }));

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null, connected: false });
    }
  },

  setActiveView: (view) => set({ activeView: view }),

  setAgents: (agents) => set({ agents }),
  setTasks: (tasks) => set({ tasks }),
  addTask: (task) => set(state => ({ tasks: [...state.tasks, task] })),
  addMessage: (message) => set(state => ({
    messages: [...state.messages.slice(-99), message]
  })),
}));
