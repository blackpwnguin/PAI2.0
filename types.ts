import { LucideIcon } from 'lucide-react';

export enum View {
  DASHBOARD = 'DASHBOARD',
  CHAT = 'CHAT',
  TASKS = 'TASKS',
  LOGS = 'LOGS',
  SETTINGS = 'SETTINGS'
}

// Updated Agent IDs to match the Sovereign PAI fleet
export type AgentId = 'baldwin' | 'redteam' | 'blueteam' | 'baldwincoder' | 'lovelace' | 'turing' | 'curie';

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  color: string;
  systemPrompt: string;
  iconName: string; // Storing string name to avoid circular deps with components
  recommendedModel?: string; // Default model recommendation
  capabilities?: string[];
}

export interface ToolCall {
  tool: string;
  args: string;
  status: 'pending' | 'running' | 'complete' | 'failed';
  output?: string; // Result of the tool execution
}

export interface TaskRequest {
  id: string;
  command: string;
  status: 'idle' | 'awaiting_approval' | 'executing' | 'success' | 'failed';
  output?: string;
  timestamp: Date;
}

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system';
  text: string;
  timestamp: Date;
  isStreaming?: boolean;
  
  // Multi-Agent & CoT properties
  agentId?: AgentId;
  thought?: string; // Content inside <think> tags
  toolCalls?: ToolCall[];
}

export interface Task {
  id: string;
  title: string;
  status: 'pending' | 'in-progress' | 'completed';
  tag?: string;
}

export interface SystemMetric {
  name: string;
  value: number; // 0-100
  history: { time: string; value: number }[];
}

export interface ServiceStatus {
  name: string;
  status: 'online' | 'offline' | 'degraded';
  details: string;
  uptime: string;
}

export interface LLMConfig {
  endpoint: string;
  modelName: string; // Primary model (Baldwin)
  mcpEndpoint?: string;
  // Map specific agents to specific local models (e.g. baldwincoder -> deepseek-coder)
  agentModelMap?: Partial<Record<AgentId, string>>;
}

export const DEFAULT_LLM_CONFIG: LLMConfig = {
  endpoint: 'http://127.0.0.1:11434/api/chat',
  modelName: 'llama3',
  mcpEndpoint: 'http://127.0.0.1:3000/api',
  agentModelMap: {
    baldwin: 'llama3',
    baldwincoder: 'codellama',
    redteam: 'mistral',
    blueteam: 'llama3'
  }
};