import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import ChatView from './components/ChatView';
import TasksView from './components/TasksView';
import SettingsView from './components/SettingsView';
import { View, LLMConfig, DEFAULT_LLM_CONFIG } from './types';

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.DASHBOARD);
  
  // Load config from localStorage or use default
  const [llmConfig, setLlmConfig] = useState<LLMConfig>(() => {
    const saved = localStorage.getItem('baldwin_llm_config');
    return saved ? JSON.parse(saved) : DEFAULT_LLM_CONFIG;
  });

  const handleSaveConfig = (newConfig: LLMConfig) => {
    setLlmConfig(newConfig);
    localStorage.setItem('baldwin_llm_config', JSON.stringify(newConfig));
  };

  const renderContent = () => {
    switch (currentView) {
      case View.DASHBOARD:
        return <DashboardView />;
      case View.CHAT:
        return <ChatView config={llmConfig} />;
      case View.TASKS:
        return <TasksView />;
      case View.LOGS:
        return (
            <div className="text-center py-20">
                <h3 className="text-xl text-gray-400">System Logs</h3>
                <p className="text-gray-600">Full log viewer implementation in progress...</p>
            </div>
        );
      case View.SETTINGS:
        return <SettingsView config={llmConfig} onSave={handleSaveConfig} />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="flex min-h-screen bg-brand-900 text-gray-200 font-sans">
      <Sidebar 
        currentView={currentView} 
        onChangeView={setCurrentView} 
        modelName={llmConfig.modelName}
      />
      
      <main className="ml-64 flex-1 p-8 overflow-y-auto">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;