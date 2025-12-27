// Trigger types matching SKILL.md specification

export interface TriggerAction {
  type: 'buy' | 'sell';
  inputMint: string;    // Token to sell (SOL for buys)
  outputMint: string;   // Token to receive (SOL for sells)
  amount: string;       // In lamports/smallest unit
}

export interface Trigger {
  id: string;
  type: 'horizontal' | 'trendline' | 'indicator';
  condition: 'cross_above' | 'cross_below' | 'touch';
  confirmation: 'instant' | 'candle_close' | 'sustained';
  action: TriggerAction;
  status: 'active' | 'triggered' | 'paused' | 'cancelled';
  createdAt: number;
  triggeredAt?: number;
  // For horizontal triggers
  price?: number;
  // For trendline triggers
  points?: Array<{ time: number; price: number }>;
  trendlineParams?: {
    slope: number;
    intercept: number;
  };
  // For sustained confirmation
  requiredCandles?: number;
}

export interface DrawingData {
  id: string;
  type: 'horizontal' | 'trendline';
  points: Array<{
    time: number;   // Unix timestamp (seconds)
    price: number;
  }>;
  style?: {
    color: string;
    lineWidth: number;
  };
}

export interface CreateTriggerInput {
  triggerType: 'horizontal' | 'trendline';
  condition: 'cross_above' | 'cross_below';
  confirmation: 'instant' | 'candle_close' | 'sustained';
  price?: number;
  points?: Array<{ time: number; price: number }>;
  action: 'buy' | 'sell';
  amount: string;
  outputToken?: string;
  inputToken?: string;
}

export interface PriceData {
  price: number;
  timestamp: number;
}

export interface JupiterOrderResponse {
  transaction: string;  // base64 encoded
  requestId: string;
  inAmount: string;
  outAmount: string;
  slippageBps: number;
  routePlan?: any;
}

export interface JupiterExecuteResponse {
  status: 'Success' | 'Failed';
  signature?: string;
  inputAmount?: string;
  outputAmount?: string;
  error?: string;
}

// Token constants
export const TOKENS = {
  SOL: {
    mint: 'So11111111111111111111111111111111111111112',
    decimals: 9,
    symbol: 'SOL'
  },
  USDC: {
    mint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    decimals: 6,
    symbol: 'USDC'
  },
  USDT: {
    mint: 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB',
    decimals: 6,
    symbol: 'USDT'
  }
} as const;

