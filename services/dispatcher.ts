import { Message, LLMConfig, AgentId, ToolCall } from "../types";
import { AGENTS } from "../constants";

export interface StreamUpdate {
  content?: string;
  thought?: string; // For <think> blocks
  done: boolean;
  agentId: AgentId;
}

export class WorkerDispatcher {
  private currentModel: string | null = null;

  /**
   * Routes the user intent to the correct agent and returns the AgentID.
   * In a future V2, this could be an LLM call itself (Router Model).
   */
  private determineAgent(text: string): AgentId {
    const t = text.toLowerCase();
    
    // Coding & Infra
    if (t.match(/(code|function|react|typescript|bug|fix|deploy|docker|container|server)/)) return 'baldwincoder';
    
    // Security - Offensive
    if (t.match(/(hack|exploit|vulnerability|scan|attack|penetration|red team)/)) return 'redteam';
    
    // Security - Defensive
    if (t.match(/(log|audit|defend|firewall|rule|incident|soc|blue team)/)) return 'blueteam';
    
    // Default Orchestrator
    return 'baldwin';
  }

  /**
   * Force unloads a model from VRAM to prevent OOM on consumer hardware.
   * Uses Ollama's `keep_alive: 0` trick via the generate endpoint.
   */
  private async unloadModel(modelName: string, baseUrl: string): Promise<void> {
    try {
      // Strip /api/chat from the endpoint to get base URL
      const cleanBase = baseUrl.replace('/api/chat', '');
      console.log(`[Dispatcher] Unloading model from VRAM: ${modelName}`);
      
      await fetch(`${cleanBase}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelName,
          keep_alive: 0 
        })
      });
    } catch (e) {
      console.warn(`[Dispatcher] Failed to unload model ${modelName}`, e);
    }
  }

  /**
   * Main Dispatch Loop:
   * 1. Detect Intent -> Agent
   * 2. Select Model based on Binding
   * 3. Manage VRAM (Unload prev if needed)
   * 4. Stream Response
   */
  async *dispatch(
    userMessage: string, 
    history: Message[], 
    config: LLMConfig
  ): AsyncGenerator<StreamUpdate> {
    
    // 1. Identify Worker
    const agentId = this.determineAgent(userMessage);
    const agent = AGENTS[agentId];
    
    // 2. Resolve Model
    // Use the explicit map, or fall back to global model, or agent default
    const targetModel = config.agentModelMap?.[agentId] || 
                        agent.recommendedModel || 
                        config.modelName;

    // 3. VRAM Management
    // If we are switching models, explicitly unload the previous one to save VRAM
    if (this.currentModel && this.currentModel !== targetModel) {
        await this.unloadModel(this.currentModel, config.endpoint);
    }
    this.currentModel = targetModel;

    // 4. Construct Payload
    const messagesPayload = [
      { role: 'system', content: agent.systemPrompt },
      ...history
        .filter(m => m.role !== 'system')
        .map(m => ({
          role: m.role === 'model' ? 'assistant' : m.role,
          content: m.text
        })),
      { role: 'user', content: userMessage }
    ];

    try {
      const response = await fetch(config.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: targetModel,
          messages: messagesPayload,
          stream: true, // ENABLE STREAMING
          options: { 
            temperature: 0.7,
            num_ctx: 4096 
          }
        }),
      });

      if (!response.body) throw new Error("No response body from LLM");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        // Ollama sends multiple JSON objects in one chunk sometimes
        const lines = chunk.split('\n').filter(line => line.trim() !== '');

        for (const line of lines) {
          try {
            const json = JSON.parse(line);
            
            // Standard Ollama chat response structure
            if (json.message && json.message.content) {
              const content = json.message.content;
              yield { 
                content, 
                done: false, 
                agentId 
              };
            }
            
            if (json.done) {
              yield { content: '', done: true, agentId };
            }
          } catch (e) {
            console.warn("Error parsing NDJSON chunk", e);
          }
        }
      }

    } catch (error: any) {
        console.error("Dispatcher Error", error);
        throw error;
    }
  }
}

// Singleton instance
export const dispatcher = new WorkerDispatcher();