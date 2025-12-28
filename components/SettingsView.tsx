import React, { useState } from 'react';
import { Save, Server, Cpu, RefreshCw, AlertTriangle, Network } from 'lucide-react';
import { LLMConfig, DEFAULT_LLM_CONFIG } from '../types';

interface SettingsViewProps {
  config: LLMConfig;
  onSave: (config: LLMConfig) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ config, onSave }) => {
  const [localConfig, setLocalConfig] = useState<LLMConfig>(config);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleChange = (field: keyof LLMConfig, value: string) => {
    setLocalConfig(prev => ({ ...prev, [field]: value }));
    setStatus('idle');
  };

  const handleSave = () => {
    onSave(localConfig);
    setStatus('success');
    setTimeout(() => setStatus('idle'), 2000);
  };

  const handleReset = () => {
    setLocalConfig(DEFAULT_LLM_CONFIG);
    setStatus('idle');
  };

  return (
    <div className="max-w-3xl space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">Infrastructure Configuration</h2>
        <p className="text-gray-400 text-sm">Manage local inference engine and MCP connections.</p>
      </div>

      <div className="bg-brand-800/30 border border-brand-700 rounded-lg p-6 space-y-6">
        <div className="flex items-center gap-3 border-b border-brand-700 pb-4 mb-4">
          <Server className="text-brand-500" />
          <h3 className="text-lg font-medium text-gray-200">Local LLM Interface</h3>
        </div>

        {/* Warning Box */}
        <div className="bg-yellow-900/20 border border-yellow-700/50 rounded p-4 flex gap-3">
            <AlertTriangle className="text-yellow-500 shrink-0" size={20} />
            <div className="text-xs text-yellow-200/80 leading-relaxed">
                If using Ollama locally, ensure it is running with CORS enabled. 
                <br/>
                Run command: <code className="bg-black/30 px-1 rounded">OLLAMA_ORIGINS="*" ollama serve</code>
            </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-mono text-gray-400 mb-2">LLM Endpoint URL</label>
            <input 
              type="text" 
              value={localConfig.endpoint}
              onChange={(e) => handleChange('endpoint', e.target.value)}
              placeholder="http://127.0.0.1:11434/api/chat"
              className="w-full bg-brand-900 border border-brand-700 rounded p-3 text-gray-200 focus:border-brand-500 focus:outline-none font-mono text-sm transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-mono text-gray-400 mb-2">Model Name</label>
            <div className="relative">
                <Cpu className="absolute left-3 top-3 text-gray-500" size={16} />
                <input 
                type="text" 
                value={localConfig.modelName}
                onChange={(e) => handleChange('modelName', e.target.value)}
                placeholder="llama3"
                className="w-full bg-brand-900 border border-brand-700 rounded p-3 pl-10 text-gray-200 focus:border-brand-500 focus:outline-none font-mono text-sm transition-colors"
                />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-brand-800/30 border border-brand-700 rounded-lg p-6 space-y-6">
         <div className="flex items-center gap-3 border-b border-brand-700 pb-4 mb-4">
          <Network className="text-brand-400" />
          <h3 className="text-lg font-medium text-gray-200">MCP Gateway (Bun)</h3>
        </div>
        <div>
            <label className="block text-sm font-mono text-gray-400 mb-2">Backend URL</label>
            <input 
              type="text" 
              value={localConfig.mcpEndpoint || ''}
              onChange={(e) => handleChange('mcpEndpoint', e.target.value)}
              placeholder="http://127.0.0.1:3000/mcp"
              className="w-full bg-brand-900 border border-brand-700 rounded p-3 text-gray-200 focus:border-brand-500 focus:outline-none font-mono text-sm transition-colors"
            />
            <p className="text-xs text-gray-500 mt-1">Connects to your local Bun/Elysia backend for Docker, Search, and File System access.</p>
        </div>

        <div className="flex items-center gap-3 pt-4">
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 bg-brand-500 hover:bg-brand-400 text-white px-6 py-2 rounded-md font-medium transition-colors"
          >
            <Save size={18} />
            Save Configuration
          </button>
          
          <button 
            onClick={handleReset}
            className="flex items-center gap-2 bg-brand-800 hover:bg-brand-700 text-gray-300 px-4 py-2 rounded-md font-medium transition-colors border border-brand-700"
          >
            <RefreshCw size={18} />
            Reset Defaults
          </button>

          {status === 'success' && (
            <span className="text-brand-accent text-sm font-mono animate-pulse">Configuration Saved.</span>
          )}
        </div>
      </div>
    </div>
  );
};

export default SettingsView;