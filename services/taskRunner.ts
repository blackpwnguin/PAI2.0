import { LLMConfig } from '../types';

/**
 * CLIENT-SIDE TASK RUNNER
 * Bridges the React Frontend to the Bun Backend (server.ts)
 */

export class TaskRunner {
  // 1. Safety First: Client-side validation
  validateCommand(cmd: string): boolean {
    const forbidden = [
      'rm -rf', 
      ':(){ :|:& };:', // Fork bomb
      '> .env',        // Env overwrites
      'mkfs',          // Formatting
      'dd if='
    ];
    return !forbidden.some(f => cmd.includes(f));
  }

  // 2. Execution Bridge
  async executeCommand(cmd: string, config: LLMConfig): Promise<string> {
    if (!this.validateCommand(cmd)) {
      throw new Error("SECURITY ALERT: Unsafe command blocked by PAI safety protocols.");
    }

    try {
      // Connect to the local Bun backend
      if (config.mcpEndpoint) {
          // config.mcpEndpoint should be 'http://localhost:3000/api'
          const response = await fetch(`${config.mcpEndpoint}/execute`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ command: cmd })
          });
          
          if (!response.ok) {
             const errData = await response.json().catch(() => ({ output: response.statusText }));
             throw new Error(errData.output || "Backend execution failed");
          }
          
          const data = await response.json();
          return data.output;
      }
      
      throw new Error("No Backend Endpoint Configured");

    } catch (error: any) {
      // 3. Graceful Fallback
      // If the backend is offline (connection refused), we simulate the response
      // so the UI doesn't look broken during development/demos.
      if (error.message.includes('NetworkError') || error.message.includes('Failed to fetch')) {
          console.warn("[TaskRunner] Backend offline. Falling back to simulation mode.");
          await new Promise(resolve => setTimeout(resolve, 1000));
          
          if (cmd.includes('docker restart')) return "Container 'laravel_app' restarted successfully.\n[SIMULATION MODE]";
          if (cmd.includes('ls')) return "src\npublic\npackage.json\nbun.lockb\nREADME.md\n[SIMULATION MODE]";
          if (cmd.includes('ping')) return "PING 8.8.8.8 (8.8.8.8): 56 data bytes\n64 bytes from 8.8.8.8: icmp_seq=0 ttl=115 time=14.2 ms\n[SIMULATION MODE]";
          
          return `[SIMULATION MODE]\nBackend unreachable. Command '${cmd}' would have executed.`;
      }

      throw new Error(`Execution Failed: ${error.message}`);
    }
  }
}

export const taskRunner = new TaskRunner();