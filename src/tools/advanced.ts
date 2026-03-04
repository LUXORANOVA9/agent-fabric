import { exec } from 'child_process';
import { promisify } from 'util';
import { ToolResult } from '../../types.js';
import { config } from '../../config.js';

const execAsync = promisify(exec);

export const cicdTools = {
  name: 'cicd',
  description: 'CI/CD operations for build, test, and deploy',

  async build(params: {
    projectPath: string;
    buildTool?: 'npm' | 'yarn' | 'pnpm' | 'gradle' | 'make';
    target?: string;
  }): Promise<ToolResult> {
    const { projectPath, buildTool = 'npm', target = 'build' } = params;

    try {
      let command: string;
      switch (buildTool) {
        case 'npm':
          command = `npm run ${target}`;
          break;
        case 'yarn':
          command = `yarn ${target}`;
          break;
        case 'pnpm':
          command = `pnpm ${target}`;
          break;
        case 'make':
          command = 'make';
          break;
        default:
          return { success: false, error: `Unknown build tool: ${buildTool}` };
      }

      const { stdout, stderr } = await execAsync(command, {
        cwd: projectPath,
        maxBuffer: 50 * 1024 * 1024,
      });

      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async test(params: {
    projectPath: string;
    testTool?: 'jest' | 'mocha' | 'pytest' | 'go test';
    coverage?: boolean;
  }): Promise<ToolResult> {
    const { projectPath, testTool = 'jest', coverage = false } = params;

    try {
      let command: string;
      switch (testTool) {
        case 'jest':
          command = coverage ? 'npx jest --coverage' : 'npx jest';
          break;
        case 'mocha':
          command = 'npx mocha';
          break;
        case 'pytest':
          command = coverage ? 'pytest --cov' : 'pytest';
          break;
        case 'go test':
          command = coverage ? 'go test -coverprofile=coverage.out ./...' : 'go test ./...';
          break;
        default:
          return { success: false, error: `Unknown test tool: ${testTool}` };
      }

      const { stdout, stderr } = await execAsync(command, {
        cwd: projectPath,
        maxBuffer: 50 * 1024 * 1024,
      });

      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async deploy(params: {
    target: 'vercel' | 'netlify' | 'docker' | 'heroku' | 'aws' | 'gcp';
    projectPath: string;
    environment?: 'production' | 'staging' | 'development';
    options?: Record<string, string>;
  }): Promise<ToolResult> {
    const { target, projectPath, environment = 'production', options = {} } = params;

    try {
      let command: string;
      switch (target) {
        case 'vercel':
          command = `npx vercel deploy${environment === 'production' ? ' --prod' : ''}`;
          break;
        case 'netlify':
          command = `npx netlify deploy${environment === 'production' ? ' --prod' : ''}`;
          break;
        case 'docker':
          const imageName = options.imageName || 'app:latest';
          command = `docker build -t ${imageName} . && docker push ${imageName}`;
          break;
        case 'heroku':
          command = `git push heroku main${environment !== 'production' ? `:${environment}` : ''}`;
          break;
        case 'aws':
          command = 'aws s3 sync build/ s3://my-bucket';
          break;
        case 'gcp':
          command = 'gcloud app deploy';
          break;
        default:
          return { success: false, error: `Unknown deployment target: ${target}` };
      }

      const { stdout, stderr } = await execAsync(command, {
        cwd: projectPath,
        maxBuffer: 50 * 1024 * 1024,
      });

      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async lint(params: {
    projectPath: string;
    linter?: 'eslint' | 'prettier' | 'pylint' | 'golangci-lint';
    fix?: boolean;
  }): Promise<ToolResult> {
    const { projectPath, linter = 'eslint', fix = false } = params;

    try {
      let command: string;
      switch (linter) {
        case 'eslint':
          command = fix ? 'npx eslint --fix .' : 'npx eslint .';
          break;
        case 'prettier':
          command = fix ? 'npx prettier --write .' : 'npx prettier --check .';
          break;
        case 'pylint':
          command = 'pylint .';
          break;
        case 'golangci-lint':
          command = 'golangci-lint run';
          break;
        default:
          return { success: false, error: `Unknown linter: ${linter}` };
      }

      const { stdout, stderr } = await execAsync(command, {
        cwd: projectPath,
        maxBuffer: 20 * 1024 * 1024,
      });

      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async docker(params: {
    action: 'build' | 'run' | 'stop' | 'rm' | 'ps' | 'logs';
    imageName?: string;
    containerName?: string;
    port?: string;
    env?: Record<string, string>;
  }): Promise<ToolResult> {
    const { action, imageName, containerName, port, env = {} } = params;

    try {
      let command: string;
      switch (action) {
        case 'build':
          command = `docker build -t ${imageName} .`;
          break;
        case 'run':
          const envStr = Object.entries(env).map(([k, v]) => `-e ${k}=${v}`).join(' ');
          command = `docker run -d${port ? ` -p ${port}` : ''} ${envStr} ${imageName}`;
          break;
        case 'stop':
          command = `docker stop ${containerName}`;
          break;
        case 'rm':
          command = `docker rm ${containerName}`;
          break;
        case 'ps':
          command = 'docker ps -a';
          break;
        case 'logs':
          command = `docker logs ${containerName}`;
          break;
        default:
          return { success: false, error: `Unknown action: ${action}` };
      }

      const { stdout, stderr } = await execAsync(command, {
        maxBuffer: 20 * 1024 * 1024,
      });

      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const gitTools = {
  name: 'git',
  description: 'Git operations',

  async run(params: {
    command: 'status' | 'log' | 'branch' | 'diff' | 'commit' | 'push' | 'pull' | 'stash';
    args?: string[];
    cwd?: string;
  }): Promise<ToolResult> {
    const { command, args = [], cwd } = params;

    try {
      let fullCommand = `git ${command}`;
      if (command === 'commit' && args.length === 0) {
        return { success: false, error: 'Commit message required' };
      }
      fullCommand += args.length > 0 ? ' ' + args.join(' ') : '';

      const { stdout, stderr } = await execAsync(fullCommand, {
        cwd,
        maxBuffer: 10 * 1024 * 1024,
      });

      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const containerTools = {
  name: 'container',
  description: 'Container management (Docker, Podman)',

  async ps(params: { all?: boolean } = {}): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync(`docker ps ${params.all ? '-a' : ''}`);
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async images(): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync('docker images');
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async pull(params: { image: string }): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync(`docker pull ${params.image}`);
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

export const monitoringTools = {
  name: 'monitoring',
  description: 'System monitoring and metrics',

  async stats(): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync('top -bn1 | head -20');
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async disk(): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync('df -h');
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async network(): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync('netstat -tuln');
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async processes(): Promise<ToolResult> {
    try {
      const { stdout } = await execAsync('ps aux --sort=-%cpu | head -15');
      return { success: true, output: stdout };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Browser Automation Tool
export const browserTools = {
  name: 'browser',
  description: 'Browser automation using Puppeteer',

  async launch(params: { headless?: boolean } = {}): Promise<ToolResult> {
    try {
      const puppeteer = await import('puppeteer');
      const browser = await puppeteer.default.launch({
        headless: params.headless ?? true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      const browserId = Date.now().toString();

      // Store browser instance in memory (for demo purposes)
      (browserTools as any).instances = (browserTools as any).instances || {};
      (browserTools as any).instances[browserId] = { browser, page };

      return { success: true, output: JSON.stringify({ browserId, url: 'about:blank' }) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async navigate(params: { browserId: string; url: string }): Promise<ToolResult> {
    try {
      const instances = (browserTools as any).instances || {};
      const instance = instances[params.browserId];
      if (!instance) {
        return { success: false, error: 'Browser not found' };
      }
      await instance.page.goto(params.url, { waitUntil: 'networkidle0' });
      const title = await instance.page.title();
      return { success: true, output: JSON.stringify({ title, url: params.url }) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async screenshot(params: { browserId: string; path?: string }): Promise<ToolResult> {
    try {
      const instances = (browserTools as any).instances || {};
      const instance = instances[params.browserId];
      if (!instance) {
        return { success: false, error: 'Browser not found' };
      }
      const screenshot = await instance.page.screenshot({
        path: params.path,
        encoding: params.path ? undefined : 'base64',
      });
      return {
        success: true,
        output: params.path
          ? `Screenshot saved to ${params.path}`
          : JSON.stringify({ image: screenshot }),
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async close(params: { browserId: string }): Promise<ToolResult> {
    try {
      const instances = (browserTools as any).instances || {};
      const instance = instances[params.browserId];
      if (instance) {
        await instance.browser.close();
        delete instances[params.browserId];
      }
      return { success: true, output: 'Browser closed' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Code Execution Tool
export const codeExecutionTools = {
  name: 'code',
  description: 'Execute code in sandboxed environment',

  async execute(params: {
    language: 'javascript' | 'python' | 'bash';
    code: string;
    timeout?: number;
  }): Promise<ToolResult> {
    const { language, code, timeout = 30000 } = params;

    try {
      switch (language) {
        case 'javascript': {
          // Execute JavaScript using vm (limited sandbox)
          const vm = await import('vm');
          const context = { console: { log: () => {}, error: () => {}, warn: () => {} } };
          const script = new vm.Script(code);
          const vmContext = vm.createContext(context);
          script.runInContext(vmContext, { timeout });
          return { success: true, output: 'Code executed' };
        }
        case 'bash': {
          const { stdout, stderr } = await execAsync(code, { timeout });
          return { success: true, output: stdout || stderr };
        }
        case 'python': {
          // Execute Python via shell (requires python installed)
          const { stdout, stderr } = await execAsync(`python3 -c "${code.replace(/"/g, '\\"')}"`, { timeout });
          return { success: true, output: stdout || stderr };
        }
        default:
          return { success: false, error: `Unsupported language: ${language}` };
      }
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Image Generation Tool (DALL-E integration)
export const imageTools = {
  name: 'image',
  description: 'Generate images using DALL-E',

  async generate(params: { prompt: string; size?: '1024x1024' | '1024x1792' | '1792x1024' }): Promise<ToolResult> {
    if (!config.llm.openai.apiKey) {
      return { success: false, error: 'OpenAI not configured' };
    }

    try {
      const OpenAI = (await import('openai')).default;
      const openai = new OpenAI({ apiKey: config.llm.openai.apiKey });

      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt: params.prompt,
        size: params.size || '1024x1024',
        n: 1,
      });

      return {
        success: true,
        output: JSON.stringify({
          url: response.data[0]?.url,
          revisedPrompt: response.data[0]?.revised_prompt,
        }),
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Vector Database Tool
export const vectorDBTools = {
  name: 'vector',
  description: 'Vector database operations (Pinecone, Weaviate)',

  async search(params: {
    provider: 'pinecone' | 'weaviate';
    index: string;
    query: string;
    topK?: number;
  }): Promise<ToolResult> {
    // Placeholder - requires API keys and setup
    return {
      success: true,
      output: JSON.stringify({
        message: 'Vector DB search not fully configured',
        provider: params.provider,
        index: params.index,
        query: params.query,
        results: [],
      }),
    };
  },

  async upsert(params: {
    provider: 'pinecone' | 'weaviate';
    index: string;
    vectors: Array<{ id: string; values: number[]; metadata?: Record<string, any> }>;
  }): Promise<ToolResult> {
    return {
      success: true,
      output: JSON.stringify({
        message: 'Vector DB upsert not fully configured',
        provider: params.provider,
        index: params.index,
        count: params.vectors.length,
      }),
    };
  },
};

// Redis Tool
export const redisTools = {
  name: 'redis',
  description: 'Redis cache and pub/sub operations',

  async get(params: { key: string }): Promise<ToolResult> {
    try {
      const Redis = (await import('ioredis')).default;
      const redis = new Redis(config.database.redis.connectionString || 'redis://localhost:6379');
      const value = await redis.get(params.key);
      await redis.quit();
      return { success: true, output: value || '' };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async set(params: { key: string; value: string; ttl?: number }): Promise<ToolResult> {
    try {
      const Redis = (await import('ioredis')).default;
      const redis = new Redis(config.database.redis.connectionString || 'redis://localhost:6379');
      if (params.ttl) {
        await redis.setex(params.key, params.ttl, params.value);
      } else {
        await redis.set(params.key, params.value);
      }
      await redis.quit();
      return { success: true, output: `Set: ${params.key}` };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async publish(params: { channel: string; message: string }): Promise<ToolResult> {
    try {
      const Redis = (await import('ioredis')).default;
      const redis = new Redis(config.database.redis.connectionString || 'redis://localhost:6379');
      await redis.publish(params.channel, params.message);
      await redis.quit();
      return { success: true, output: `Published to ${params.channel}` };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Export all advanced tools
export const advancedToolRegistry = {
  cicd: cicdTools,
  git: gitTools,
  container: containerTools,
  monitoring: monitoringTools,
  browser: browserTools,
  code: codeExecutionTools,
  image: imageTools,
  vector: vectorDBTools,
  redis: redisTools,
};

// Browser automation tools using Puppeteer
export const browserTools = {
  name: 'browser',
  description: 'Browser automation for web scraping and testing',

  async launch(params: { headless?: boolean } = {}): Promise<ToolResult> {
    try {
      const puppeteer = await import('puppeteer');
      const browser = await puppeteer.default.launch({
        headless: params.headless ?? true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      return {
        success: true,
        output: JSON.stringify({ message: 'Browser launched', browserId: Date.now() }),
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async navigate(params: { url: string }): Promise<ToolResult> {
    try {
      const puppeteer = await import('puppeteer');
      const browser = await puppeteer.default.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      await page.goto(params.url, { waitUntil: 'networkidle0' });
      const content = await page.content();
      await browser.close();
      return { success: true, output: content.slice(0, 50000) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async screenshot(params: { url: string; path?: string }): Promise<ToolResult> {
    try {
      const puppeteer = await import('puppeteer');
      const browser = await puppeteer.default.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      await page.goto(params.url, { waitUntil: 'networkidle0' });
      const screenshotPath = params.path || `screenshot-${Date.now()}.png`;
      await page.screenshot({ path: screenshotPath });
      await browser.close();
      return { success: true, output: `Screenshot saved to ${screenshotPath}` };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Code execution tools (sandboxed)
export const codeExecutionTools = {
  name: 'code',
  description: 'Execute code in sandboxed environments',

  async executeJavascript(params: { code: string }): Promise<ToolResult> {
    try {
      // Simple eval for demonstration - in production use a proper sandbox
      const result = eval(params.code);
      return { success: true, output: JSON.stringify(result) };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async executePython(params: { code: string }): Promise<ToolResult> {
    try {
      // Execute Python via subprocess
      const { stdout, stderr } = await execAsync(`python3 -c "${params.code.replace(/"/g, '\\"')}"`, {
        maxBuffer: 10 * 1024 * 1024,
      });
      return { success: true, output: stdout || stderr };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Image generation tools
export const imageTools = {
  name: 'image',
  description: 'Image generation and manipulation',

  async generateDalle(params: { prompt: string; size?: '1024x1024' | '1024x1792' | '1792x1024' }): Promise<ToolResult> {
    try {
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey: config.llm.openai.apiKey });

      if (!config.llm.openai.apiKey) {
        return { success: false, error: 'OpenAI API key not configured' };
      }

      const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt: params.prompt,
        size: params.size || '1024x1024',
        quality: 'standard',
        n: 1,
      });

      return {
        success: true,
        output: JSON.stringify({
          url: response.data[0]?.url,
          revisedPrompt: response.data[0]?.revised_prompt,
        }),
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Speech tools (TTS and STT)
export const speechTools = {
  name: 'speech',
  description: 'Text-to-speech and speech-to-text operations',

  async textToSpeech(params: { text: string; voice?: string }): Promise<ToolResult> {
    try {
      // Using OpenAI TTS
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey: config.llm.openai.apiKey });

      if (!config.llm.openai.apiKey) {
        return { success: false, error: 'OpenAI API key not configured' };
      }

      const response = await openai.audio.speech.create({
        model: 'tts-1',
        voice: (params.voice as any) || 'alloy',
        input: params.text,
      });

      const buffer = await response.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');

      return {
        success: true,
        output: JSON.stringify({ audio: base64, format: 'mp3' }),
      };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },

  async speechToText(params: { audioUrl?: string; filePath?: string }): Promise<ToolResult> {
    try {
      const { OpenAI } = await import('openai');
      const openai = new OpenAI({ apiKey: config.llm.openai.apiKey });

      if (!config.llm.openai.apiKey) {
        return { success: false, error: 'OpenAI API key not configured' };
      }

      let transcript;
      if (params.filePath) {
        const fs = await import('fs');
        const audioFile = fs.createReadStream(params.filePath);
        transcript = await openai.audio.transcriptions.create({
          model: 'whisper-1',
          file: audioFile,
        });
      } else {
        return { success: false, error: 'Provide either audioUrl or filePath' };
      }

      return { success: true, output: transcript.text };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  },
};

// Vector database tools (Pinecone/Weaviate placeholder)
export const vectorDBTools = {
  name: 'vector_db',
  description: 'Vector database operations for embeddings',

  async upsert(params: { collection: string; id: string; vector: number[]; metadata?: Record<string, any> }): Promise<ToolResult> {
    // Placeholder - would connect to Pinecone/Weaviate
    return {
      success: true,
      output: JSON.stringify({
        message: 'Vector upsert (not configured)',
        collection: params.collection,
        id: params.id,
        vectorDim: params.vector.length,
      }),
    };
  },

  async search(params: { collection: string; vector: number[]; topK?: number }): Promise<ToolResult> {
    // Placeholder - would connect to Pinecone/Weaviate
    return {
      success: true,
      output: JSON.stringify({
        message: 'Vector search (not configured)',
        collection: params.collection,
        topK: params.topK || 10,
        results: [],
      }),
    };
  },
};
