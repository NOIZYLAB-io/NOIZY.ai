#!/usr/bin/env node
/**
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 *
 *   NOIZY.AI MacStudio Receiver
 *   "Real-time AI Bridge: iPhone Voice → MacStudio Claude Code"
 *
 *   This script runs on MacStudio and:
 *   1. Polls NOIZY.AI relay for voice commands from iPhone
 *   2. Executes commands using Claude Code CLI
 *   3. Sends results back to iPhone via relay
 *
 *   SETUP:
 *     1. Install: npm install
 *     2. Configure: Set RELAY_URL (or use default noizy.ai)
 *     3. Run: node macstudio-receiver.js
 *     4. Keep running in background: pm2 start macstudio-receiver.js
 *
 *   GORUNFREE - Rob Plowman + Claude - December 2025
 *
 * ═══════════════════════════════════════════════════════════════════════════════════════════════
 */

const { spawn, exec } = require('child_process');
const readline = require('readline');

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const CONFIG = {
  RELAY_URL: process.env.RELAY_URL || 'https://noizy.ai',
  POLL_INTERVAL: parseInt(process.env.POLL_INTERVAL) || 1000, // 1 second
  CLAUDE_CODE_PATH: process.env.CLAUDE_CODE_PATH || 'claude', // Assumes claude is in PATH
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  MAX_RETRIES: 3,
  RETRY_DELAY: 2000
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// LOGGING
// ═══════════════════════════════════════════════════════════════════════════════════════════════

const log = {
  info: (...args) => console.log('\x1b[36m[INFO]\x1b[0m', new Date().toISOString(), ...args),
  success: (...args) => console.log('\x1b[32m[SUCCESS]\x1b[0m', new Date().toISOString(), ...args),
  warn: (...args) => console.log('\x1b[33m[WARN]\x1b[0m', new Date().toISOString(), ...args),
  error: (...args) => console.log('\x1b[31m[ERROR]\x1b[0m', new Date().toISOString(), ...args),
  cmd: (...args) => console.log('\x1b[35m[CMD]\x1b[0m', new Date().toISOString(), ...args),
  voice: (...args) => console.log('\x1b[34m[VOICE]\x1b[0m', new Date().toISOString(), ...args)
};

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// RELAY CLIENT
// ═══════════════════════════════════════════════════════════════════════════════════════════════

class RelayClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.lastTimestamp = 0;
    this.connected = false;
  }

  async fetch(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'NOIZY-MacStudio-Receiver/1.0',
          ...options.headers
        }
      });
      return await response.json();
    } catch (error) {
      log.error('Fetch error:', error.message);
      throw error;
    }
  }

  async checkStatus() {
    try {
      const result = await this.fetch('/api/relay/status');
      this.connected = true;
      return result;
    } catch (e) {
      this.connected = false;
      throw e;
    }
  }

  async pollForCommands() {
    try {
      const result = await this.fetch(`/api/relay/receive?since=${this.lastTimestamp}`);
      if (result.lastTimestamp) {
        this.lastTimestamp = result.lastTimestamp;
      }
      return result.commands || [];
    } catch (e) {
      return [];
    }
  }

  async acknowledgeCommand(messageId, result) {
    return await this.fetch('/api/relay/ack', {
      method: 'POST',
      body: JSON.stringify({ messageId, result })
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// CLAUDE CODE EXECUTOR
// ═══════════════════════════════════════════════════════════════════════════════════════════════

class ClaudeExecutor {
  constructor(claudePath) {
    this.claudePath = claudePath;
    this.available = false;
  }

  async checkAvailability() {
    return new Promise((resolve) => {
      exec(`which ${this.claudePath}`, (error) => {
        this.available = !error;
        resolve(this.available);
      });
    });
  }

  async executeCommand(command) {
    log.cmd(`Executing: "${command}"`);

    return new Promise((resolve) => {
      // Use Claude Code in non-interactive mode with the command
      const claude = spawn(this.claudePath, ['-p', command], {
        cwd: process.cwd(),
        env: { ...process.env, NO_COLOR: '1' },
        timeout: 60000 // 60 second timeout
      });

      let output = '';
      let errorOutput = '';

      claude.stdout.on('data', (data) => {
        output += data.toString();
      });

      claude.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      claude.on('close', (code) => {
        const result = {
          success: code === 0,
          output: output.trim() || errorOutput.trim() || 'Command executed',
          exitCode: code
        };
        log.success(`Command completed with exit code ${code}`);
        resolve(result);
      });

      claude.on('error', (error) => {
        log.error('Spawn error:', error.message);
        resolve({
          success: false,
          output: `Error: ${error.message}`,
          exitCode: -1
        });
      });
    });
  }

  // Alternative: Execute as a simple terminal command (fallback)
  async executeShellCommand(command) {
    return new Promise((resolve) => {
      exec(command, { timeout: 30000 }, (error, stdout, stderr) => {
        resolve({
          success: !error,
          output: stdout || stderr || (error ? error.message : 'Done'),
          exitCode: error ? error.code || 1 : 0
        });
      });
    });
  }
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// COMMAND PARSER — Interpret voice commands
// ═══════════════════════════════════════════════════════════════════════════════════════════════

function parseVoiceCommand(command) {
  const lower = command.toLowerCase().trim();

  // Direct Claude Code commands
  if (lower.startsWith('claude ') || lower.startsWith('ask claude ')) {
    const query = lower.replace(/^(claude|ask claude)\s+/i, '');
    return { type: 'claude', query };
  }

  // File operations
  if (lower.includes('open file') || lower.includes('show file')) {
    const match = lower.match(/(?:open|show)\s+file\s+(.+)/i);
    if (match) return { type: 'claude', query: `Show me the contents of ${match[1]}` };
  }

  if (lower.includes('create file')) {
    const match = lower.match(/create\s+file\s+(.+)/i);
    if (match) return { type: 'claude', query: `Create a new file called ${match[1]}` };
  }

  // Git operations
  if (lower.includes('git status')) {
    return { type: 'claude', query: 'Show the current git status' };
  }

  if (lower.includes('git commit')) {
    return { type: 'claude', query: 'Commit the current changes with an appropriate message' };
  }

  if (lower.includes('git push')) {
    return { type: 'claude', query: 'Push the latest commits to the remote repository' };
  }

  // Code analysis
  if (lower.includes('find bug') || lower.includes('fix bug')) {
    return { type: 'claude', query: 'Analyze the codebase and find any bugs or issues' };
  }

  if (lower.includes('run test') || lower.includes('run tests')) {
    return { type: 'claude', query: 'Run the test suite and report results' };
  }

  if (lower.includes('explain')) {
    const match = lower.match(/explain\s+(.+)/i);
    if (match) return { type: 'claude', query: `Explain ${match[1]}` };
  }

  // Shell commands (careful!)
  if (lower.startsWith('run ') || lower.startsWith('execute ')) {
    const cmd = lower.replace(/^(run|execute)\s+/i, '');
    return { type: 'shell', command: cmd };
  }

  // Default: Send to Claude Code
  return { type: 'claude', query: command };
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN RECEIVER LOOP
// ═══════════════════════════════════════════════════════════════════════════════════════════════

async function main() {
  console.log(`
  ╔═══════════════════════════════════════════════════════════════════════════════╗
  ║                                                                               ║
  ║   ███╗   ██╗ ██████╗ ██╗███████╗██╗   ██╗   █████╗ ██╗                        ║
  ║   ████╗  ██║██╔═══██╗██║╚══███╔╝╚██╗ ██╔╝  ██╔══██╗██║                        ║
  ║   ██╔██╗ ██║██║   ██║██║  ███╔╝  ╚████╔╝   ███████║██║                        ║
  ║   ██║╚██╗██║██║   ██║██║ ███╔╝    ╚██╔╝    ██╔══██║██║                        ║
  ║   ██║ ╚████║╚██████╔╝██║███████╗   ██║  ██╗██║  ██║██║                        ║
  ║   ╚═╝  ╚═══╝ ╚═════╝ ╚═╝╚══════╝   ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝                        ║
  ║                                                                               ║
  ║   MacStudio Voice Receiver — iPhone → Claude Code Bridge                      ║
  ║   GORUNFREE                                                                   ║
  ║                                                                               ║
  ╚═══════════════════════════════════════════════════════════════════════════════╝
  `);

  log.info('Starting MacStudio Receiver...');
  log.info(`Relay URL: ${CONFIG.RELAY_URL}`);
  log.info(`Poll Interval: ${CONFIG.POLL_INTERVAL}ms`);

  const relay = new RelayClient(CONFIG.RELAY_URL);
  const executor = new ClaudeExecutor(CONFIG.CLAUDE_CODE_PATH);

  // Check Claude Code availability
  const claudeAvailable = await executor.checkAvailability();
  if (claudeAvailable) {
    log.success(`Claude Code found at: ${CONFIG.CLAUDE_CODE_PATH}`);
  } else {
    log.warn('Claude Code CLI not found. Will use alternative execution.');
  }

  // Check relay connection
  try {
    const status = await relay.checkStatus();
    log.success('Connected to NOIZY.AI relay');
    log.info('Relay endpoints:', JSON.stringify(status.endpoints, null, 2));
  } catch (e) {
    log.error('Failed to connect to relay:', e.message);
    log.info('Will retry connection...');
  }

  log.info('\n🎤 Listening for voice commands from iPhone...\n');

  // Main polling loop
  let running = true;

  const poll = async () => {
    while (running) {
      try {
        const commands = await relay.pollForCommands();

        for (const cmd of commands) {
          log.voice(`Received from ${cmd.deviceId}: "${cmd.command}"`);

          // Parse the voice command
          const parsed = parseVoiceCommand(cmd.command);
          log.info(`Parsed as: ${parsed.type} - ${parsed.query || parsed.command}`);

          let result;

          if (parsed.type === 'claude' && claudeAvailable) {
            result = await executor.executeCommand(parsed.query);
          } else if (parsed.type === 'shell') {
            result = await executor.executeShellCommand(parsed.command);
          } else {
            // Fallback
            result = await executor.executeCommand(cmd.command);
          }

          // Send acknowledgement with result
          await relay.acknowledgeCommand(cmd.id, {
            output: result.output.substring(0, 1000), // Limit response size
            success: result.success,
            executedAt: new Date().toISOString()
          });

          log.success(`Response sent for command: ${cmd.id}`);
        }
      } catch (e) {
        if (e.message !== 'fetch failed') {
          log.error('Poll error:', e.message);
        }
      }

      await new Promise(resolve => setTimeout(resolve, CONFIG.POLL_INTERVAL));
    }
  };

  // Handle graceful shutdown
  process.on('SIGINT', () => {
    log.info('\nShutting down gracefully...');
    running = false;
    setTimeout(() => process.exit(0), 1000);
  });

  process.on('SIGTERM', () => {
    running = false;
    setTimeout(() => process.exit(0), 1000);
  });

  // Start polling
  await poll();
}

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// RUN
// ═══════════════════════════════════════════════════════════════════════════════════════════════

main().catch(error => {
  log.error('Fatal error:', error);
  process.exit(1);
});
