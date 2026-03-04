# Agent Fabric

A multi-agent AI system with parallel execution, tiered LLM routing, and full interface (API + CLI + Web).

## Features

- **10+ Parallel Agents** - Coordinator, Planner, Researcher, Coder, Executor, FileAgent, APIAgent, DatabaseAgent, MemoryAgent, CICDAgent, Analyst, Creative, Generalist
- **Tiered LLM Routing** - Fast models for simple tasks, powerful models for complex reasoning
- **Hybrid Communication** - Pub/sub message bus for agent-to-agent communication
- **Full Interface** - REST API, CLI, and WebSocket support

## Quick Start

```bash
# Install dependencies
cd agent-fabric
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your API keys

# Start the API server
npm run api
```

## Configuration

Set these environment variables in `.env`:

- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` - At least one LLM provider
- `REDIS_HOST` / `REDIS_PORT` - Task queue backend

## Usage

### CLI

```bash
# Check status
npm run cli -- status

# List agents
npm run cli -- agents

# Submit a task
npm run cli -- task "Build a web app"

# Ask a question
npm run cli -- ask "What is the weather today?"

# Interactive mode
npm run cli -- interactive
```

### API

```bash
# Health check
curl http://localhost:5000/health

# Submit task
curl -X POST http://localhost:5000/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"description": "Hello world", "priority": "normal"}'

# List agents
curl http://localhost:5000/api/agents
```

## Architecture

```
┌─────────────────────────────────────┐
│         Orchestration Layer          │
│  - Task Queue (Bull + Redis)       │
│  - Agent Registry                  │
└────────────────┬────────────────────┘
                 │
    ┌────────────┼────────────┐
    ▼            ▼            ▼
┌────────┐  ┌────────┐  ┌────────┐
│Manager │  │Manager │  │Manager │
│Agents  │  │Agents  │  │Agents  │
└───┬────┘  └───┬────┘  └───┬────┘
    │           │           │
    └───────────┴───────────┘
            Workers
```

## License

MIT
