'use client';

import { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { DrawingData } from '@/types';

interface TriggerPanelProps {
  drawing?: DrawingData | null;
  onCreateTrigger: (config: {
    type: 'horizontal' | 'trendline';
    condition: 'cross_above' | 'cross_below';
    confirmation: 'instant' | 'candle_close' | 'sustained';
    price?: number;
    points?: Array<{ time: number; price: number }>;
    action: 'buy' | 'sell';
    amount: string;
    outputToken?: string;
    inputToken?: string;
  }) => void;
}

export function TriggerPanel({ drawing, onCreateTrigger }: TriggerPanelProps) {
  const { publicKey } = useWallet();
  
  const [condition, setCondition] = useState<'cross_above' | 'cross_below'>('cross_above');
  const [confirmation, setConfirmation] = useState<'instant' | 'candle_close' | 'sustained'>('instant');
  const [action, setAction] = useState<'buy' | 'sell'>('buy');
  const [amount, setAmount] = useState('0.1');

  const handleCreate = () => {
    if (!drawing) return;
    
    onCreateTrigger({
      type: drawing.type,
      condition,
      confirmation,
      action,
      amount,
      ...(drawing.type === 'horizontal' 
        ? { price: drawing.points[0].price }
        : { points: drawing.points }
      ),
    });
  };

  if (!drawing) {
    return (
      <div className="p-4 bg-gray-900 rounded-lg border border-gray-800">
        <p className="text-gray-400 text-center text-sm">Draw a line on the chart to create a trigger</p>
      </div>
    );
  }

  return (
    <div className="p-4 bg-gray-900 rounded-lg border border-gray-800 space-y-4">
      <h3 className="font-semibold text-white text-lg">Create Trigger</h3>
      
      <div className="text-sm text-gray-400 space-y-1">
        <p>Type: <span className="text-white capitalize">{drawing.type}</span></p>
        {drawing.type === 'horizontal' && (
          <p>Price: <span className="text-white">${drawing.points[0].price.toFixed(2)}</span></p>
        )}
        {drawing.type === 'trendline' && drawing.points.length === 2 && (
          <div>
            <p>Point 1: ${drawing.points[0].price.toFixed(2)}</p>
            <p>Point 2: ${drawing.points[1].price.toFixed(2)}</p>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">Condition</label>
        <select
          value={condition}
          onChange={(e) => setCondition(e.target.value as 'cross_above' | 'cross_below')}
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
        >
          <option value="cross_above">Cross Above</option>
          <option value="cross_below">Cross Below</option>
        </select>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">Confirmation</label>
        <select
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value as 'instant' | 'candle_close' | 'sustained')}
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
        >
          <option value="instant">Instant</option>
          <option value="candle_close">Candle Close</option>
          <option value="sustained">Sustained (3 candles)</option>
        </select>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">Action</label>
        <div className="flex gap-2">
          <button
            onClick={() => setAction('buy')}
            className={`flex-1 py-2 rounded text-sm font-medium ${
              action === 'buy' ? 'bg-green-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            Buy
          </button>
          <button
            onClick={() => setAction('sell')}
            className={`flex-1 py-2 rounded text-sm font-medium ${
              action === 'sell' ? 'bg-red-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            Sell
          </button>
        </div>
      </div>

      <div>
        <label className="block text-sm text-gray-400 mb-1">Amount (SOL)</label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          min="0.001"
          step="0.01"
          className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white text-sm"
          placeholder="0.1"
        />
      </div>

      <button
        onClick={handleCreate}
        disabled={!publicKey}
        className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-500 rounded font-medium text-white text-sm transition-colors"
      >
        {publicKey ? 'Create Trigger' : 'Connect Wallet'}
      </button>
    </div>
  );
}

