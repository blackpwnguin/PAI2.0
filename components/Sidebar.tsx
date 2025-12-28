import React from 'react';
import { View } from '../types';
import { 
  LayoutDashboard, 
  MessageSquare, 
  ListTodo, 
  Activity, 
  Settings, 
  Cpu 
} from 'lucide-react';

interface SidebarProps {
  currentView: View;
  onChangeView: (view: View) => void;
  modelName?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, modelName = 'Unknown' }) => {
  const navItems = [
    { view: View.DASHBOARD, label: 'Mission Control', icon: LayoutDashboard },
    { view: View.CHAT, label: 'Baldwin Chat', icon: MessageSquare },
    { view: View.TASKS, label: 'Active Tasks', icon: ListTodo },
    { view: View.LOGS, label: 'System Logs', icon: Activity },
    { view: View.SETTINGS, label: 'Configuration', icon: Settings },
  ];

  return (
    <div className="w-64 bg-brand-900 border-r border-brand-700 h-screen flex flex-col fixed left-0 top-0">
      <div className="p-6 flex items-center gap-3 border-b border-brand-700">
        <div className="bg-brand-500 p-2 rounded-lg">
            <Cpu className="text-white w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-white tracking-wider">BALDWIN</h1>
          <p className="text-xs text-brand-400 font-mono">INFRA: ONLINE</p>
        </div>
      </div>

      <nav className="flex-1 py-6 px-3 space-y-2">
        {navItems.map((item) => (
          <button
            key={item.view}
            onClick={() => onChangeView(item.view)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-md transition-all duration-200 ${
              currentView === item.view
                ? 'bg-brand-800 text-brand-400 border border-brand-700 shadow-lg'
                : 'text-gray-400 hover:bg-brand-800/50 hover:text-gray-200'
            }`}
          >
            <item.icon size={18} />
            <span className="font-medium text-sm">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-brand-700">
        <div className="bg-black/40 rounded p-3 text-xs font-mono text-gray-500">
          <p>Runtime: Bun v1.1.20</p>
          <p className="truncate">Model: {modelName}</p>
          <p>Mem: 14GB / 32GB</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;