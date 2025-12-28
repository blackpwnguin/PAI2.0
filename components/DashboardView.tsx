import React from 'react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Activity, Server, Database, ShieldCheck, AlertCircle } from 'lucide-react';
import { ServiceStatus } from '../types';
import { INITIAL_SERVICES, GENERATE_MOCK_METRICS } from '../constants';

const DashboardView: React.FC = () => {
  const metrics = GENERATE_MOCK_METRICS();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">System Status</h2>
        <p className="text-gray-400 text-sm">Real-time infrastructure telemetry</p>
      </div>

      {/* Service Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {INITIAL_SERVICES.map((service, idx) => (
          <div key={idx} className="bg-brand-800/50 border border-brand-700 rounded-lg p-4">
            <div className="flex justify-between items-start mb-2">
              <span className="font-mono text-sm text-gray-400">{service.name}</span>
              {service.status === 'online' ? (
                <ShieldCheck className="text-brand-accent w-4 h-4" />
              ) : (
                <AlertCircle className="text-brand-danger w-4 h-4" />
              )}
            </div>
            <div className="flex items-baseline gap-2">
              <span className={`text-lg font-bold ${
                service.status === 'online' ? 'text-white' : 'text-gray-500'
              }`}>
                {service.status.toUpperCase()}
              </span>
            </div>
            <div className="mt-2 text-xs text-gray-500 font-mono flex justify-between">
              <span>{service.details}</span>
              <span>{service.uptime}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Load */}
        <div className="lg:col-span-2 bg-brand-800/50 border border-brand-700 rounded-lg p-5">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
              <Activity size={16} className="text-brand-400" />
              System Load (CPU vs Memory)
            </h3>
            <span className="text-xs bg-brand-700 px-2 py-1 rounded text-gray-300">Live</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <defs>
                  <linearGradient id="colorCpu" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorMem" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="time" stroke="#64748b" tick={{fontSize: 12}} />
                <YAxis stroke="#64748b" tick={{fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f1f5f9' }}
                  itemStyle={{ color: '#e2e8f0' }}
                />
                <Area type="monotone" dataKey="cpu" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCpu)" name="CPU %" />
                <Area type="monotone" dataKey="memory" stroke="#10b981" fillOpacity={1} fill="url(#colorMem)" name="Mem %" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Network / MCP Activity */}
        <div className="bg-brand-800/50 border border-brand-700 rounded-lg p-5">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-semibold text-gray-200 flex items-center gap-2">
              <Server size={16} className="text-purple-400" />
              Docker MCP IO
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.5} />
                <XAxis dataKey="time" hide />
                <YAxis stroke="#64748b" tick={{fontSize: 12}} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f1f5f9' }}
                />
                <Line type="step" dataKey="network" stroke="#a855f7" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* Quick Logs */}
      <div className="bg-black/30 border border-brand-700 rounded-lg p-4 font-mono text-sm h-48 overflow-y-auto">
        <div className="text-gray-500 mb-2 sticky top-0 bg-brand-900/90 py-1 border-b border-brand-700">System Logs</div>
        <div className="space-y-1">
          <div className="text-green-400">[10:42:01] INFO  Core Skill loaded successfully</div>
          <div className="text-blue-400">[10:42:05] INFO  Docker MCP connected to 3 containers</div>
          <div className="text-gray-400">[10:42:15] DEBUG Polling tasks...</div>
          <div className="text-gray-400">[10:43:00] DEBUG Metric snapshot saved</div>
          <div className="text-red-400">[10:44:12] WARN  Voice server handshake failed: connection refused</div>
          <div className="text-blue-400">[10:45:00] INFO  Baldwin agent initialized ready state</div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;