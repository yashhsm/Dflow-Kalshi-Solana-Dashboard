'use client';

import { useTriggerStore } from '@/lib/stores/triggerStore';

export function TriggerList() {
  const triggers = useTriggerStore((state) => state.triggers);
  const deleteTrigger = useTriggerStore((state) => state.deleteTrigger);
  const pauseTrigger = useTriggerStore((state) => state.pauseTrigger);
  const resumeTrigger = useTriggerStore((state) => state.resumeTrigger);

  if (triggers.length === 0) {
    return (
      <div className="p-4 bg-gray-900 rounded-lg border border-gray-800">
        <p className="text-gray-400 text-center text-sm">No active triggers</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-white font-semibold text-lg mb-2">Active Triggers</h3>
      {triggers.map((trigger) => (
        <div
          key={trigger.id}
          className={`p-3 rounded-lg border ${
            trigger.status === 'active' ? 'bg-gray-900 border-gray-800' :
            trigger.status === 'paused' ? 'bg-yellow-900/20 border-yellow-800' :
            trigger.status === 'triggered' ? 'bg-green-900/20 border-green-800' :
            'bg-gray-900/50 border-gray-800'
          }`}
        >
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-sm font-medium ${
                  trigger.action.type === 'buy' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {trigger.action.type.toUpperCase()}
                </span>
                <span className="text-gray-400 text-sm">
                  {trigger.type === 'horizontal' 
                    ? `@ $${trigger.price?.toFixed(2)}`
                    : 'Trendline'
                  }
                </span>
              </div>
              <div className="text-xs text-gray-500 mb-2">
                {trigger.condition.replace('_', ' ')} • {trigger.confirmation.replace('_', ' ')}
              </div>
              <div className="text-xs text-gray-500">
                Amount: {parseFloat(trigger.action.amount) / 1e9} SOL
              </div>
            </div>
            
            <div className="flex items-center gap-1 ml-2">
              {trigger.status === 'active' && (
                <button 
                  onClick={() => pauseTrigger(trigger.id)} 
                  className="p-1.5 hover:bg-gray-800 rounded text-yellow-400 text-sm"
                  title="Pause"
                >
                  ⏸
                </button>
              )}
              {trigger.status === 'paused' && (
                <button 
                  onClick={() => resumeTrigger(trigger.id)} 
                  className="p-1.5 hover:bg-gray-800 rounded text-green-400 text-sm"
                  title="Resume"
                >
                  ▶
                </button>
              )}
              <button 
                onClick={() => deleteTrigger(trigger.id)} 
                className="p-1.5 hover:bg-gray-800 rounded text-red-400 text-sm"
                title="Delete"
              >
                ✕
              </button>
            </div>
          </div>
          
          <div className="mt-2">
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              trigger.status === 'active' ? 'bg-blue-900 text-blue-300' :
              trigger.status === 'paused' ? 'bg-yellow-900 text-yellow-300' :
              trigger.status === 'triggered' ? 'bg-green-900 text-green-300' :
              'bg-gray-800 text-gray-400'
            }`}>
              {trigger.status}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

