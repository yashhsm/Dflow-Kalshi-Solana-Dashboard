import { TOKENS, JupiterOrderResponse, JupiterExecuteResponse, TriggerAction } from '@/types';

const JUPITER_ULTRA_API = 'https://api.jup.ag/ultra/v1';

export async function getOrder(
  inputMint: string,
  outputMint: string,
  amount: string,
  taker: string
): Promise<JupiterOrderResponse> {
  const url = new URL(`${JUPITER_ULTRA_API}/order`);
  url.searchParams.set('inputMint', inputMint);
  url.searchParams.set('outputMint', outputMint);
  url.searchParams.set('amount', amount);
  url.searchParams.set('taker', taker);

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const apiKey = process.env.NEXT_PUBLIC_JUPITER_API_KEY;
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  const response = await fetch(url.toString(), { headers });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get order: ${error}`);
  }

  return response.json();
}

export async function executeOrder(
  signedTransaction: string,
  requestId: string
): Promise<JupiterExecuteResponse> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };

  const apiKey = process.env.NEXT_PUBLIC_JUPITER_API_KEY;
  if (apiKey) {
    headers['x-api-key'] = apiKey;
  }

  const response = await fetch(`${JUPITER_ULTRA_API}/execute`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      signedTransaction,
      requestId,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to execute order: ${error}`);
  }

  return response.json();
}

export function buildTriggerOrder(action: TriggerAction, walletAddress: string): Promise<JupiterOrderResponse> {
  return getOrder(
    action.inputMint,
    action.outputMint,
    action.amount,
    walletAddress
  );
}

export function solToLamports(sol: number): string {
  return Math.floor(sol * 1e9).toString();
}

export function buildBuyAction(amountLamports: string, outputMint: string = TOKENS.USDC.mint): TriggerAction {
  return {
    type: 'buy',
    inputMint: TOKENS.SOL.mint,
    outputMint,
    amount: amountLamports,
  };
}

export function buildSellAction(amountLamports: string, inputMint: string = TOKENS.USDC.mint): TriggerAction {
  return {
    type: 'sell',
    inputMint,
    outputMint: TOKENS.SOL.mint,
    amount: amountLamports,
  };
}

