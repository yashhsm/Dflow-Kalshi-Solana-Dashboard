export interface DflowOverview {
  generatedAt: number;
  totals: {
    events: number;
    markets: number;
    volume: number;
    volume24h: number;
    liquidity: number;
    openInterest: number;
    outcomeMints: number;
  };
  volumeSeries: Array<{
    date: string;
    volume: number;
    trades: number;
  }>;
  categories: Array<{
    category: string;
    volume: number;
    events: number;
  }>;
  topMarkets: Array<{
    ticker: string;
    title: string;
    volume: number;
    openInterest: number;
    status: string;
  }>;
}

export async function getDflowOverview(): Promise<DflowOverview> {
  const response = await fetch('/api/dflow/overview', {
    cache: 'no-store',
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to fetch DFlow overview');
  }

  return response.json();
}
