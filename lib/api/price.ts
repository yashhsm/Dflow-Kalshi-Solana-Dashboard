import { PriceData, TOKENS } from '@/types';

// Use Next.js API route to avoid CORS issues
export async function getSolPrice(): Promise<PriceData> {
  const response = await fetch('/api/price', {
    cache: 'no-store', // Always fetch fresh data
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Failed to fetch SOL price');
  }

  const data = await response.json();
  
  if (data.error) {
    throw new Error(data.message || data.error);
  }

  return {
    price: data.price,
    timestamp: data.timestamp || Date.now(),
  };
}

export async function getPriceWithInfo(): Promise<{
  price: PriceData;
  confidence: number;
  buyPrice: number;
  sellPrice: number;
}> {
  // Use the same API route
  const priceData = await getSolPrice();
  const price = priceData.price;
  
  // Calculate approximate buy/sell prices with 0.1% spread
  const buyPrice = price * (1 - 0.001);
  const sellPrice = price * (1 + 0.001);

  return {
    price: priceData,
    confidence: 1.0, // Jupiter API doesn't provide confidence in our current implementation
    buyPrice,
    sellPrice,
  };
}

