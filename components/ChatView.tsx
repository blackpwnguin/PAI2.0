import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, ChevronDown, ChevronRight, Terminal, Globe, Code2, Cpu, AlertTriangle, CheckCircle2, Sparkles, Play, XCircle } from 'lucide-react';
import { Message, LLMConfig, AgentId, ToolCall, TaskRequest } from '../types';
import { AGENTS } from '../constants';
import { executeTool } from '../services/llm';
import { dispatcher } from '../services/dispatcher';
import { taskRunner } from '../services/taskRunner';

interface ChatViewProps {
  config: LLMConfig;
}

// Helper to render the correct icon for the agent
const AgentIcon: React.FC<{ iconName: string; className?: string }> = ({ iconName, className }) => {
  switch (iconName) {
    case 'Code2': return <Code2 className={className} />;
    case 'Terminal': return <Terminal className={className} />;
    case 'Globe': return <Globe className={className} />;
    case 'ShieldCheck': return <CheckCircle2 className={className} />;
    case 'AlertTriangle': return <AlertTriangle className={className} />;
    default: return <Cpu className={className} />;
  }
};

const ChatView: React.FC<ChatViewProps> = ({ config }) => {
  const [input, setInput] = useState('');
  const [expandedThoughts, setExpandedThoughts] = useState<Record<string, boolean>>({});
  const [activeModelName, setActiveModelName] = useState<string>(config.modelName);
  
  // Track status of shell commands found in chat
  const [commandStates, setCommandStates] = useState<Record<string, TaskRequest['status']>>({});
  const [commandOutputs, setCommandOutputs] = useState<Record<string, string>>({});

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'model',
      agentId: 'baldwin',
      text: `Baldwin Mission Control initialized.\nMonitoring local infrastructure.\n\nAgents Online:\n- Red Team (Offense)\n- Blue Team (Defense)\n- Baldwin Coder (Dev)\n\nHow can we assist you, Sam?`,
      timestamp: new Date()
    }
  ]);
  
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(scrollToBottom, [messages, isStreaming, commandStates]);

  const toggleThought = (msgId: string) => {
    setExpandedThoughts(prev => ({ ...prev, [msgId]: !prev[msgId] }));
  };

  // Auto-execute tools when they arrive with 'pending' status
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg?.role === 'model' && lastMsg.toolCalls && !isStreaming) {
        const pendingTools = lastMsg.toolCalls.filter(t => t.status === 'pending');
        if (pendingTools.length > 0) {
            handleToolExecution(lastMsg.id, pendingTools);
        }
    }
  }, [messages, isStreaming]);

  const handleToolExecution = async (msgId: string, tools: ToolCall[]) => {
      // 1. Update UI to show running
      setMessages(prev => prev.map(m => {
          if (m.id === msgId && m.toolCalls) {
              return {
                  ...m,
                  toolCalls: m.toolCalls.map(t => 
                    t.status === 'pending' ? { ...t, status: 'running' as const } : t
                  )
              };
          }
          return m;
      }));

      // 2. Execute all tools
      const updates = await Promise.all(tools.map(async (tool) => {
          try {
             const output = await executeTool(tool.tool, tool.args);
             return { ...tool, status: 'complete' as const, output };
          } catch (e) {
             return { ...tool, status: 'failed' as const, output: 'Execution Failed' };
          }
      }));

      // 3. Update message with results
      setMessages(prev => prev.map(m => {
          if (m.id === msgId && m.toolCalls) {
              const newCalls = m.toolCalls.map(t => {
                  const update = updates.find(u => u.tool === t.tool && u.args === t.args);
                  return update || t;
              });
              return { ...m, toolCalls: newCalls };
          }
          return m;
      }));
  };

  const handleRunCommand = async (cmdId: string, cmd: string) => {
    setCommandStates(prev => ({ ...prev, [cmdId]: 'executing' }));
    try {
      const output = await taskRunner.executeCommand(cmd, config);
      setCommandOutputs(prev => ({ ...prev, [cmdId]: output }));
      setCommandStates(prev => ({ ...prev, [cmdId]: 'success' }));
    } catch (e: any) {
      setCommandOutputs(prev => ({ ...prev, [cmdId]: e.message }));
      setCommandStates(prev => ({ ...prev, [cmdId]: 'failed' }));
    }
  };

  const renderMessageContent = (msg: Message) => {
    if (!msg.text) return null;

    // Split text by markdown code blocks: ```bash ... ```
    // Regex matches: (pre-text) (```lang content ```) (post-text)
    const parts = msg.text.split(/(```(?:bash|sh|shell)[\s\S]*?```)/g);

    return parts.map((part, idx) => {
      const match = part.match(/```(?:bash|sh|shell)([\s\S]*?)```/);
      
      if (match) {
        const cmd = match[1].trim();
        const cmdId = `${msg.id}-${idx}`;
        const status = commandStates[cmdId] || 'idle';
        const output = commandOutputs[cmdId];

        return (
          <div key={idx} className="my-3 rounded-md overflow-hidden border border-brand-700 bg-black/40">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2 bg-brand-900/80 border-b border-brand-800">
               <div className="flex items-center gap-2 text-xs font-mono text-gray-400">
                 <Terminal size={12} />
                 <span>shell_script</span>
               </div>
               {status === 'idle' && (
                 <button 
                   onClick={() => handleRunCommand(cmdId, cmd)}
                   className="flex items-center gap-1.5 px-2 py-1 bg-brand-600 hover:bg-brand-500 text-white text-[10px] rounded uppercase font-bold tracking-wider transition-colors"
                 >
                   <Play size={10} fill="currentColor" /> Run
                 </button>
               )}
               {status === 'executing' && (
                 <span className="flex items-center gap-1.5 text-brand-400 text-[10px] uppercase font-bold">
                    <Loader2 size={10} className="animate-spin" /> Executing
                 </span>
               )}
               {status === 'success' && (
                 <span className="flex items-center gap-1.5 text-brand-accent text-[10px] uppercase font-bold">
                    <CheckCircle2 size={10} /> Done
                 </span>
               )}
               {status === 'failed' && (
                 <span className="flex items-center gap-1.5 text-red-500 text-[10px] uppercase font-bold">
                    <XCircle size={10} /> Failed
                 </span>
               )}
            </div>
            
            {/* Command Code */}
            <div className="p-3 font-mono text-sm text-gray-300 bg-black/20 overflow-x-auto whitespace-pre">
               {cmd}
            </div>

            {/* Output Panel */}
            {output && (
              <div className={`p-3 border-t font-mono text-xs whitespace-pre-wrap ${
                status === 'failed' 
                  ? 'border-red-900/50 bg-red-900/10 text-red-200' 
                  : 'border-brand-700 bg-brand-900/50 text-gray-400'
              }`}>
                <div className="mb-1 opacity-50 uppercase tracking-widest text-[8px]">Output Stream</div>
                {output}
              </div>
            )}
          </div>
        );
      }
      
      // Regular text
      if (!part.trim()) return null;
      return <div key={idx} className="whitespace-pre-wrap">{part}</div>;
    });
  };

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    // 1. Add User Message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsStreaming(true);

    // 2. Add Placeholder Bot Message
    const botMsgId = (Date.now() + 1).toString();
    const botMsg: Message = {
      id: botMsgId,
      role: 'model',
      text: '', 
      timestamp: new Date(),
      agentId: 'baldwin',
      isStreaming: true
    };
    setMessages(prev => [...prev, botMsg]);

    try {
      const stream = dispatcher.dispatch(userMsg.text, messages, config);
      let fullBuffer = "";
      
      for await (const chunk of stream) {
        // Update active model for UI if agent changes
        if (chunk.agentId) {
            const agent = AGENTS[chunk.agentId];
            const model = config.agentModelMap?.[chunk.agentId] || agent.recommendedModel || config.modelName;
            setActiveModelName(model);
        }

        fullBuffer += (chunk.content || "");
        
        // Dynamic Parsing for <think> blocks during stream
        let thoughtContent = undefined;
        let mainText = fullBuffer;

        const thinkMatch = fullBuffer.match(/<think>([\s\S]*?)(?:<\/think>|$)/);
        if (thinkMatch) {
            thoughtContent = thinkMatch[1].trim();
            mainText = fullBuffer.replace(thinkMatch[0], '').trim();
        }

        setMessages(prev => prev.map(m => {
          if (m.id === botMsgId) {
            return {
              ...m,
              agentId: chunk.agentId || m.agentId,
              text: mainText,
              thought: thoughtContent
            };
          }
          return m;
        }));
      }

    } catch (error: any) {
      let errorText = `System Error: ${error.message}`;
      if (error.message === "CORS_OR_OFFLINE") {
        errorText = `🔴 CONNECTION FAILED\n\n1. Is Ollama running?\n2. Did you set CORS origins?\n\nIf you see 'address already in use', STOP the background Ollama app and run:\n> OLLAMA_ORIGINS="*" ollama serve`;
      }
      
      // Update the placeholder with error
      setMessages(prev => prev.map(m => {
          if (m.id === botMsgId) {
              return { ...m, text: errorText, role: 'system' };
          }
          return m;
      }));
    } finally {
      setIsStreaming(false);
      setMessages(prev => prev.map(m => m.id === botMsgId ? { ...m, isStreaming: false } : m));
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-brand-800/30 border border-brand-700 rounded-lg overflow-hidden relative">
      
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 pb-20">
        {messages.map((msg) => {
          const agent = msg.agentId ? AGENTS[msg.agentId] : AGENTS['baldwin'];
          const isModel = msg.role === 'model';
          const isSystem = msg.role === 'system';

          return (
            <div 
              key={msg.id} 
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-lg ${
                msg.role === 'user' ? 'bg-brand-500' : 
                isSystem ? 'bg-red-500' : agent.color
              }`}>
                {msg.role === 'user' ? <User size={16} className="text-white" /> : 
                 isSystem ? <AlertTriangle size={16} className="text-white" /> : 
                 <AgentIcon iconName={agent.iconName} className="text-white w-4 h-4" />}
              </div>
              
              <div className={`flex flex-col max-w-[85%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                {/* Agent Name Badge */}
                {isModel && (
                  <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 mb-1 ml-1 flex items-center gap-1">
                    {agent.name} <span className="text-gray-600 font-normal">via {agent.role}</span>
                  </span>
                )}

                {/* Thinking Process Accordion */}
                {isModel && msg.thought && (
                  <div className="mb-2 w-full max-w-xl">
                    <button 
                      onClick={() => toggleThought(msg.id)}
                      className="flex items-center gap-2 text-xs text-gray-500 hover:text-gray-300 transition-colors w-full bg-black/20 rounded px-2 py-1 mb-1 border border-transparent hover:border-brand-700"
                    >
                      {expandedThoughts[msg.id] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                      <span className="font-mono">Thinking Process...</span>
                    </button>
                    {expandedThoughts[msg.id] && (
                      <div className="text-xs text-gray-400 font-mono bg-black/40 p-3 rounded border-l-2 border-brand-500 italic leading-relaxed animate-fade-in">
                        {msg.thought}
                        {msg.isStreaming && <span className="inline-block w-1.5 h-3 ml-1 bg-brand-500 animate-pulse"/>}
                      </div>
                    )}
                  </div>
                )}

                {/* MCP Tool Calls */}
                {isModel && msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="flex flex-col gap-2 mb-2 w-full max-w-xl">
                    {msg.toolCalls.map((tool, idx) => (
                      <div key={idx} className="bg-black/30 border border-brand-700 rounded overflow-hidden">
                        <div className="flex items-center justify-between px-3 py-2 bg-brand-900/50 border-b border-brand-800">
                             <div className="flex items-center gap-2 text-xs font-mono">
                                <Terminal size={12} className="text-brand-400" />
                                <span className="font-bold text-gray-300">{tool.tool}</span>
                                <span className="text-gray-500 truncate max-w-[150px]">args="{tool.args}"</span>
                             </div>
                             <div className="flex items-center gap-1">
                                {tool.status === 'running' && <Loader2 size={12} className="animate-spin text-brand-400" />}
                                {tool.status === 'complete' && <CheckCircle2 size={12} className="text-brand-accent" />}
                                <span className={`text-[10px] uppercase ${
                                    tool.status === 'running' ? 'text-brand-400' :
                                    tool.status === 'complete' ? 'text-brand-accent' : 'text-gray-600'
                                }`}>
                                    {tool.status}
                                </span>
                             </div>
                        </div>
                        {tool.status === 'complete' && tool.output && (
                            <div className="p-3 bg-black/50 text-xs font-mono text-gray-300 overflow-x-auto whitespace-pre">
                                {tool.output}
                            </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Main Message Bubble */}
                {msg.text && (
                    <div className={`rounded-lg px-4 py-3 text-sm leading-relaxed shadow-sm w-full ${
                    msg.role === 'user' 
                        ? 'bg-brand-500 text-white' 
                        : isSystem
                        ? 'bg-red-900/20 text-red-200 border border-red-800 font-mono'
                        : 'bg-brand-800 border border-brand-700 text-gray-200'
                    }`}>
                      {/* Render text with Shell Block support */}
                      {renderMessageContent(msg)}
                      
                      {msg.isStreaming && !msg.thought && <span className="inline-block w-1.5 h-3 ml-1 bg-brand-400 animate-pulse"/>}
                    </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Footer / Input Area */}
      <div className="absolute bottom-0 left-0 right-0 bg-brand-900/90 backdrop-blur-sm border-t border-brand-700 p-4">
        {/* Active Model Indicator */}
        <div className="absolute top-[-24px] right-4 bg-black/60 backdrop-blur text-[10px] font-mono text-gray-400 px-2 py-1 rounded-t border-t border-l border-r border-brand-800 flex items-center gap-1.5">
           <Sparkles size={10} className="text-brand-400" />
           Active Model: <span className="text-brand-200">{activeModelName}</span>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={isStreaming}
            placeholder={isStreaming ? "Baldwin is thinking..." : "Dispatch command to Mission Control..."}
            className="flex-1 bg-brand-800 text-white placeholder-gray-500 border border-brand-700 rounded-md px-4 py-2 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 font-mono text-sm disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={isStreaming}
            className="bg-brand-500 hover:bg-brand-400 text-white px-4 py-2 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isStreaming ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatView;