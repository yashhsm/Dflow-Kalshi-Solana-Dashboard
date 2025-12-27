import { NextResponse } from 'next/server';

const JUPITER_PRICE_API = 'https://api.jup.ag/price/v2';
const SOL_MINT = 'So11111111111111111111111111111111111111112';

export async function GET() {
  try {
    const response = await fetch(`${JUPITER_PRICE_API}?ids=${SOL_MINT}`, {
      next: { revalidate: 1 }, // Revalidate every 1 second
    });

    if (!response.ok) {
      throw new Error(`Jupiter API returned ${response.status}`);
    }

    const data = await response.json();
    
    if (!data || !data.data) {
      throw new Error('Invalid response format from Jupiter API');
    }
    
    const priceData = data.data[SOL_MINT];

    if (!priceData) {
      throw new Error('SOL price data not found in response');
    }

    const price = parseFloat(priceData.price);
    
    if (isNaN(price) || price <= 0) {
      throw new Error('Invalid price value received');
    }

    return NextResponse.json({
      price,
      timestamp: Date.now(),
    });
  } catch (error) {
    console.error('Error fetching SOL price:', error);
    return NextResponse.json(
      { error: 'Failed to fetch SOL price', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

