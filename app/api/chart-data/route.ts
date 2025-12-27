import { NextResponse } from 'next/server';

const COINGECKO_API = 'https://api.coingecko.com/api/v3/coins/solana/ohlc';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const days = searchParams.get('days') || '7';
    const vsCurrency = searchParams.get('vs_currency') || 'usd';

    const response = await fetch(
      `${COINGECKO_API}?vs_currency=${vsCurrency}&days=${days}`,
      {
        next: { revalidate: 300 }, // Cache for 5 minutes
      }
    );

    if (!response.ok) {
      throw new Error(`CoinGecko API returned ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error('Invalid data format from CoinGecko');
    }

    // Transform data to match lightweight-charts format
    // CoinGecko returns time in milliseconds, lightweight-charts expects Unix timestamp in seconds
    const candles = data
      .map(([time, open, high, low, close]: number[]) => ({
        time: Math.floor(time / 1000) as number, // Convert milliseconds to seconds (Unix timestamp)
        open: Number(open),
        high: Number(high),
        low: Number(low),
        close: Number(close),
      }))
      .filter((candle) => 
        // Validate data - ensure all values are valid numbers
        !isNaN(candle.time) && 
        !isNaN(candle.open) && 
        !isNaN(candle.high) && 
        !isNaN(candle.low) && 
        !isNaN(candle.close) &&
        candle.high >= candle.low && // High should be >= low
        candle.open > 0 && 
        candle.close > 0
      )
      .sort((a, b) => a.time - b.time); // Ensure ascending order by time

    return NextResponse.json({ candles });
  } catch (error) {
    console.error('Error fetching chart data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch chart data', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

