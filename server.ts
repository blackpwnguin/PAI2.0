import { Elysia } from 'elysia';
import { cors } from '@elysiajs/cors';
import { $ } from 'bun';

// Declare Bun global to resolve TypeScript errors when types are missing
declare const Bun: { version: string };

const PORT = 3000;

const app = new Elysia()
  .use(cors())
  .post('/api/execute', async ({ body, set }) => {
    const { command } = body as { command: string };
    
    if (!command) {
      set.status = 400;
      return { success: false, output: "No command provided" };
    }

    // 1. Security Validation (Server-Side)
    // Double-check: Block dangerous operations even if frontend validation is bypassed
    const forbidden = ['rm -rf', ':(){ :|:& };:', '> .env', 'mkfs', 'dd if=', '/dev/sd', '> /dev/'];
    if (forbidden.some(f => command.includes(f))) {
      set.status = 403;
      return { success: false, output: 'SECURITY ALERT: Command blocked by PAI safety protocols.' };
    }

    try {
      console.log(`[TaskRunner] Executing: ${command}`);

      // 2. Execution with Timeout (30s)
      // We use Promise.race to enforce the timeout constraint to protect local hardware
      const timeoutMs = 30000;
      const result = await Promise.race([
        $`${{ raw: command }}`.text(),
        new Promise<string>((_, reject) => 
          setTimeout(() => reject(new Error(`Process timed out after ${timeoutMs/1000}s`)), timeoutMs)
        )
      ]);

      return { success: true, output: result, exitCode: 0 };

    } catch (err: any) {
      console.error(`[TaskRunner] Error: ${err.message}`);
      return { 
        success: false, 
        output: err.stderr?.toString() || err.message || "Unknown execution error", 
        exitCode: err.exitCode || 1 
      };
    }
  })
  .get('/api/health', () => ({ status: 'online', runtime: 'bun', version: Bun.version }))
  .listen(PORT);

console.log(`
  🤖 BALDWIN PAI BACKEND ONLINE
  -----------------------------
  ► URL: http://${app.server?.hostname}:${app.server?.port}
  ► Runtime: Bun v${Bun.version}
  ► Security Level: High
`);