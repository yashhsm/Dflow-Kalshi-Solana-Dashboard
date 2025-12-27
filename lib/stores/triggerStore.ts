import { create } from 'zustand';
import { Trigger, CreateTriggerInput } from '@/types';
import { solToLamports, buildBuyAction, buildSellAction } from '@/lib/api/jupiter';

interface TriggerStore {
  triggers: Trigger[];
  addTrigger: (triggerData: Omit<CreateTriggerInput, 'triggerType' | 'condition' | 'confirmation' | 'action' | 'amount'> & {
    type: 'horizontal' | 'trendline';
    condition: 'cross_above' | 'cross_below';
    confirmation: 'instant' | 'candle_close' | 'sustained';
    action: 'buy' | 'sell';
    amount: string;
    outputToken?: string;
    inputToken?: string;
  }) => void;
  deleteTrigger: (id: string) => void;
  pauseTrigger: (id: string) => void;
  resumeTrigger: (id: string) => void;
  updateTriggerStatus: (id: string, status: Trigger['status'], triggeredAt?: number) => void;
  getTrigger: (id: string) => Trigger | undefined;
}

export const useTriggerStore = create<TriggerStore>((set, get) => ({
  triggers: [],
  
  addTrigger: (triggerData) => {
    const amountLamports = solToLamports(parseFloat(triggerData.amount));
    
    let action;
    if (triggerData.action === 'buy') {
      action = buildBuyAction(amountLamports, triggerData.outputToken);
    } else {
      action = buildSellAction(amountLamports, triggerData.inputToken);
    }

    const newTrigger: Trigger = {
      id: crypto.randomUUID(),
      type: triggerData.type,
      condition: triggerData.condition,
      confirmation: triggerData.confirmation,
      price: triggerData.price,
      points: triggerData.points,
      action,
      status: 'active',
      createdAt: Date.now(),
      requiredCandles: triggerData.confirmation === 'sustained' ? 3 : undefined,
    };

    // Calculate trendline params if it's a trendline
    if (triggerData.type === 'trendline' && triggerData.points && triggerData.points.length === 2) {
      const [p1, p2] = triggerData.points;
      const slope = (p2.price - p1.price) / ((p2.time - p1.time) * 1000); // Convert to ms
      const intercept = p1.price - slope * (p1.time * 1000);
      newTrigger.trendlineParams = { slope, intercept };
    }

    set((state) => ({
      triggers: [...state.triggers, newTrigger],
    }));
  },
  
  deleteTrigger: (id) => set((state) => ({
    triggers: state.triggers.filter((t) => t.id !== id),
  })),
  
  pauseTrigger: (id) => set((state) => ({
    triggers: state.triggers.map((t) => 
      t.id === id ? { ...t, status: 'paused' as const } : t
    ),
  })),
  
  resumeTrigger: (id) => set((state) => ({
    triggers: state.triggers.map((t) => 
      t.id === id ? { ...t, status: 'active' as const } : t
    ),
  })),
  
  updateTriggerStatus: (id, status, triggeredAt) => set((state) => ({
    triggers: state.triggers.map((t) => 
      t.id === id ? { ...t, status, triggeredAt } : t
    ),
  })),

  getTrigger: (id) => {
    const state = get();
    return state.triggers.find((t) => t.id === id);
  },
}));

