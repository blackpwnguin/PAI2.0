import { Message, LLMConfig, AgentId, ToolCall } from "../types";
import { AGENTS } from "../constants";

// Simple Router based on keywords
const determineAgent = (text: string): AgentId => {
  const t = text.toLowerCase();
  if (t.includes('code') || t.includes('function') || t.includes('react') || t.includes('typescript')) return 'lovelace';
  if (t.includes('docker') || t.includes('deploy') || t.includes('server') || t.includes('logs')) return 'turing';
  if (t.includes('search') || t.includes('find') || t.includes('hugging') || t.includes('repo')) return 'curie';
  return 'baldwin';
};

interface ParsedResponse {
  text: string;
  thought?: string;
  toolCalls?: ToolCall[];
}

// Parses <think> tags and [TOOL: ...] patterns
const parseResponse = (raw: string): ParsedResponse => {
  let text = raw;
  let thought = undefined;
  const toolCalls: ToolCall[] = [];

  // Extract Thoughts
  const thinkMatch = text.match(/<think>([\s\S]*?)<\/think>/);
  if (thinkMatch) {
    thought = thinkMatch[1].trim();
    text = text.replace(thinkMatch[0], '').trim();
  }

  // Extract Tool Calls (Simulated format: [TOOL: name, args="..."])
  const toolRegex = /\[TOOL:\s*([a-zA-Z0-9_]+)(?:,\s*args="([^"]*)")?\]/g;
  let match;
  while ((match = toolRegex.exec(text)) !== null) {
    toolCalls.push({
      tool: match[1],
      args: match[2] || '',
      status: 'pending' // Initial status
    });
  }
  // Remove tool calls from visible text
  text = text.replace(toolRegex, '').trim();

  return { text, thought, toolCalls };
};

// SIMULATED MCP EXECUTOR
// In a real app, this would fetch(config.mcpEndpoint, ...)
export const executeTool = async (toolName: string, args: string): Promise<string> => {
    await new Promise(resolve => setTimeout(resolve, 1500)); // Fake latency

    switch(toolName.toLowerCase()) {
        case 'docker_ps':
            return `CONTAINER ID   IMAGE          COMMAND                  STATUS\n8f3a2b1c4d5e   postgres:14    "docker-entrypoint..."   Up 2 days\n1a2b3c4d5e6f   redis:latest   "docker-entrypoint..."   Up 2 days\n`;
        case 'search_github':
            return JSON.stringify([
                { name: "blackpwnguin/Personal-AI", stars: 12, lang: "TypeScript" },
                { name: "blackpwnguin/dotfiles", stars: 45, lang: "Shell" },
                { name: "blackpwnguin/mcp-server", stars: 8, lang: "Go" }
            ], null, 2);
        case 'search_huggingface':
            return JSON.stringify({
                results: [
                    { id: "meta-llama/Meta-Llama-3-8B", downloads: 500000 },
                    { id: "mistralai/Mistral-7B-v0.1", downloads: 850000 }
                ]
            }, null, 2);
        case 'web_search':
            return `Results for "${args}":\n1. Documentation for Bun v1.1.20\n2. React 19 Release Notes\n3. Ollama API Reference`;
        default:
            return `Tool execution successful: ${toolName} executed with args: ${args}`;
    }
};

export const sendMessageToLocalLLM = async (
  currentMessage: string, 
  history: Message[], 
  config: LLMConfig
): Promise<Partial<Message>> => {
  
  // 1. Route to Agent
  const agentId = determineAgent(currentMessage);
  const agent = AGENTS[agentId];

  // 2. Prepare Payload
  const messagesPayload = [
    { role: 'system', content: agent.systemPrompt },
    ...history
      .filter(m => m.role !== 'system')
      .map(m => ({
        role: m.role === 'model' ? 'assistant' : m.role,
        content: m.text
      })),
    { role: 'user', content: currentMessage }
  ];

  try {
    const response = await fetch(config.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: config.modelName,
        messages: messagesPayload,
        stream: false,
        options: { temperature: 0.7 }
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    let rawContent = "Error: No content received.";

    // Handle Ollama
    if (data.message && data.message.content) {
      rawContent = data.message.content;
    } 
    // Handle OpenAI
    else if (data.choices && data.choices[0] && data.choices[0].message) {
      rawContent = data.choices[0].message.content;
    }

    // 3. Parse Logic (CoT & Tools)
    const { text, thought, toolCalls } = parseResponse(rawContent);

    return {
      text,
      agentId,
      thought,
      toolCalls
    };

  } catch (error: any) {
    console.error("LLM Request Failed", error);
    
    // Distinguish between network/CORS errors and actual HTTP error responses
    // 'Failed to fetch' usually means the network request was blocked or the server is down
    if (
      (error.name === 'TypeError' && error.message === 'Failed to fetch') ||
      error.message.includes('NetworkError') ||
      error.message.includes('Connection refused')
    ) {
        throw new Error("CORS_OR_OFFLINE");
    }
    
    throw error;
  }
};