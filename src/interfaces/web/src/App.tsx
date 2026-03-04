import { useEffect, useState } from 'react';
import { useStore } from './store';
import { Activity, Users, ListTodo, MessageSquare, Send, Bot, CheckCircle, Clock, AlertCircle } from 'lucide-react';

function App() {
  const { connected, activeView, setActiveView, connect, agents, tasks, messages } = useStore();
  const [taskDescription, setTaskDescription] = useState('');
  const [taskPriority, setTaskPriority] = useState('normal');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    connect();
    return () => useStore.getState().disconnect();
  }, []);

  const handleSubmitTask = async () => {
    if (!taskDescription.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: taskDescription, priority: taskPriority }),
      });
      if (res.ok) {
        setTaskDescription('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const stats = {
    total: agents.length,
    idle: agents.filter(a => a.status === 'idle').length,
    busy: agents.filter(a => a.status === 'busy').length,
    thinking: agents.filter(a => a.status === 'thinking').length,
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'agents', label: 'Agents', icon: Users },
    { id: 'tasks', label: 'Tasks', icon: ListTodo },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
  ];

  return (
    <div className="app">
      <div className="sidebar">
        <div className="logo">
          <Bot size={24} />
          Agent Fabric
        </div>
        <nav>
          {navItems.map(item => (
            <div
              key={item.id}
              className={`nav-item ${activeView === item.id ? 'active' : ''}`}
              onClick={() => setActiveView(item.id as any)}
            >
              <item.icon size={18} />
              {item.label}
            </div>
          ))}
        </nav>
        <div style={{ marginTop: 'auto', padding: '16px', fontSize: '12px', color: '#666' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? '#22c55e' : '#ef4444' }} />
            {connected ? 'Connected' : 'Disconnected'}
          </div>
        </div>
      </div>

      <div className="main">
        {activeView === 'dashboard' && (
          <>
            <div className="header">
              <h1>Dashboard</h1>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Agents</h3>
                <div className="value">{stats.total}</div>
              </div>
              <div className="stat-card">
                <h3>Idle</h3>
                <div className="value success">{stats.idle}</div>
              </div>
              <div className="stat-card">
                <h3>Busy</h3>
                <div className="value warning">{stats.busy}</div>
              </div>
              <div className="stat-card">
                <h3>Thinking</h3>
                <div className="value">{stats.thinking}</div>
              </div>
            </div>

            <div className="task-form">
              <h3 style={{ marginBottom: '12px' }}>Submit New Task</h3>
              <textarea
                placeholder="What would you like the agents to do?"
                value={taskDescription}
                onChange={e => setTaskDescription(e.target.value)}
              />
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <select
                  className="priority-select"
                  value={taskPriority}
                  onChange={e => setTaskPriority(e.target.value)}
                >
                  <option value="low">Low</option>
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                <button onClick={handleSubmitTask} disabled={submitting || !taskDescription.trim()}>
                  <Send size={16} style={{ marginRight: 8 }} />
                  Submit Task
                </button>
              </div>
            </div>

            <h3 style={{ marginBottom: '16px' }}>Recent Tasks</h3>
            <div className="task-list">
              {tasks.slice(-5).reverse().map(task => (
                <div key={task.id} className="task-item">
                  <div className="task-info">
                    <h4>{task.description}</h4>
                    <div className="task-meta">
                      {task.priority} • {new Date(task.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className={`status-badge ${task.status}`}>{task.status}</span>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="empty-state">No tasks yet</div>
              )}
            </div>
          </>
        )}

        {activeView === 'agents' && (
          <>
            <div className="header">
              <h1>Agents</h1>
            </div>
            <div className="agents-grid">
              {agents.map(agent => (
                <div key={agent.id} className="agent-card">
                  <div className="agent-header">
                    <span className="agent-name">{agent.name}</span>
                    <span className={`status-badge ${agent.status}`}>{agent.status}</span>
                  </div>
                  <span className="agent-role">{agent.role}</span>
                  <div style={{ marginTop: '12px', fontSize: '12px', color: '#666' }}>
                    Tools: {agent.tools.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {activeView === 'tasks' && (
          <>
            <div className="header">
              <h1>Tasks</h1>
            </div>
            <div className="task-list">
              {tasks.map(task => (
                <div key={task.id} className="task-item">
                  <div className="task-info">
                    <h4>{task.description}</h4>
                    <div className="task-meta">
                      {task.priority} • {new Date(task.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className={`status-badge ${task.status}`}>{task.status}</span>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="empty-state">No tasks yet</div>
              )}
            </div>
          </>
        )}

        {activeView === 'messages' && (
          <>
            <div className="header">
              <h1>Messages</h1>
            </div>
            <div className="messages-list">
              {messages.map(msg => (
                <div key={msg.id} className="message-item">
                  <div className="message-header">
                    <span>{msg.channel || msg.fromAgentId}</span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div style={{ fontSize: '13px' }}>
                    {typeof msg.payload === 'string' ? msg.payload : JSON.stringify(msg.payload)}
                  </div>
                </div>
              ))}
              {messages.length === 0 && (
                <div className="empty-state">No messages yet</div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
