# Implementation Plan: Sovereign PAI Orchestrator & Worker Dispatcher

## 1. Architectural Overview
The goal is to transition from a static keyword-router to a **Sovereign Orchestrator** (`Baldwin`) that manages a fleet of specialized local agents (`redteam`, `blueteam`, `baldwincoder`).

We will introduce a `WorkerDispatcher` class to handle:
1.  **Agent Resolution**: Determining which specialized model to call.
2.  **Context Switching**: Managing System Prompts and History per agent.
3.  **VRAM Management**: Explicitly managing Ollama model loading/unloading to prevent OOM on consumer hardware (M2 MacBook).
4.  **Streaming**: Upgrading the transport layer to support real-time token streaming.

## 2. Core Components

### A. Extended Types (`src/types.ts`)
- Update `AgentId` to include: `'redteam' | 'blueteam' | 'baldwincoder'`.
- Add `AgentCapability` enum: `SECURITY_OFFENSIVE`, `SECURITY_DEFENSIVE`, `CODING`, `ORCHESTRATION`.
- Add `ModelBinding`: Interface to map an Agent to a specific Ollama model slug (e.g., `redteam` -> `mistral-7b-instruct`).

### B. The `WorkerDispatcher` Service (`src/services/dispatcher.ts`)
This new service will act as the middleware between the UI and Ollama.

**Key Methods:**
- `dispatch(userPrompt: string, history: Message[]): Promise<ReadableStream>`
  - Analyzes intent using the Orchestrator (Baldwin).
  - Routes to the specific worker.
- `switchModel(targetModel: string): Promise<void>`
  - Checks currently loaded model via Ollama `/api/ps`.
  - If different, calls `/api/generate` with empty prompt and `keep_alive: 0` on the old model (VRAM cleanup).
  - Pre-loads the new model.

### C. Streaming Implementation
- Replace `fetch` with a `ReadableStream` reader loop.
- Parse `Uint8Array` chunks into text.
- Handle "Think" blocks streaming vs "Content" streaming.

## 3. Agent Definitions (`src/constants.ts`)

We will define the specialized system prompts:

| Agent | Role | System Prompt Focus | Recommended Model |
|-------|------|---------------------|-------------------|
| **Baldwin** | Orchestrator | High-level planning, delegation, summarization. | `llama3` (8B) |
| **RedTeam** | Offense | Vuln scanning, penetration testing logic. | `mistral` or `dolphin-mistral` |
| **BlueTeam** | Defense | Log analysis, hardening, incident response. | `llama3` or `vicuna` |
| **BaldwinCoder** | Dev | TypeScript, Bun, Docker, infrastructure code. | `codellama` or `deepseek-coder` |

## 4. UI Updates
- **ChatView**: Update to handle streaming state (`isStreaming`, partial tokens).
- **SettingsView**: Add a "Model Binding" matrix to allow the user to select which local model backs which agent.

## 5. Execution Strategy
1.  **Phase 1**: Update `constants.ts` and `types.ts` with new Agent definitions.
2.  **Phase 2**: Create `services/dispatcher.ts` with streaming and VRAM logic.
3.  **Phase 3**: Refactor `ChatView.tsx` to consume the dispatcher.
