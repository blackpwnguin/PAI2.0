import React, { useState } from 'react';
import { INITIAL_TASKS } from '../constants';
import { Task } from '../types';
import { CheckCircle2, Circle, Clock, Tag } from 'lucide-react';

const TasksView: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);

  const toggleStatus = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        return { 
          ...t, 
          status: t.status === 'completed' ? 'pending' : 'completed' 
        };
      }
      return t;
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white mb-1">Active Tasks</h2>
        <p className="text-gray-400 text-sm">Priority queue managed by Baldwin</p>
      </div>

      <div className="bg-brand-800/30 border border-brand-700 rounded-lg overflow-hidden">
        {tasks.map((task) => (
          <div 
            key={task.id}
            className={`flex items-center justify-between p-4 border-b border-brand-700 last:border-0 hover:bg-brand-800/50 transition-colors cursor-pointer group`}
            onClick={() => toggleStatus(task.id)}
          >
            <div className="flex items-center gap-4">
              <button className={`transition-colors ${
                task.status === 'completed' ? 'text-brand-accent' : 
                task.status === 'in-progress' ? 'text-brand-400' : 'text-gray-600 group-hover:text-gray-400'
              }`}>
                {task.status === 'completed' ? <CheckCircle2 size={24} /> : 
                 task.status === 'in-progress' ? <Clock size={24} /> : <Circle size={24} />}
              </button>
              
              <div className={task.status === 'completed' ? 'opacity-50 line-through decoration-brand-700' : ''}>
                <h3 className="text-gray-200 font-medium">{task.title}</h3>
                {task.tag && (
                    <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
                        <Tag size={10} />
                        {task.tag}
                    </div>
                )}
              </div>
            </div>

            <div className="text-xs font-mono">
              <span className={`px-2 py-1 rounded border ${
                task.status === 'completed' ? 'bg-green-900/20 border-green-900 text-green-400' :
                task.status === 'in-progress' ? 'bg-blue-900/20 border-blue-900 text-blue-400' :
                'bg-gray-800 border-gray-700 text-gray-500'
              }`}>
                {task.status.toUpperCase()}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TasksView;