import { NextResponse } from 'next/server';

const BASE_URL = 'https://prediction-markets-api.dflow.net';
const DEFAULT_LIMIT = 200;
const MAX_PAGES = 40;
const MAX_TRADE_PAGES = 20;

const API_KEY = process.env.DFLOW_API_KEY;
const METRIC_UPPER_BOUND = 1e18;

function requireApiKey() {
  if (!API_KEY) {
    throw new Error('DFLOW_API_KEY is not configured');
  }
}

function sanitizeMetric(value: unknown) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }

  if (numeric >= METRIC_UPPER_BOUND) {
    return 0;
  }

  return numeric;
}

async function dflowFetch(path: string) {
  requireApiKey();
  const response = await fetch(`${BASE_URL}${path}`, {
    headers: {
      accept: 'application/json',
      'x-api-key': API_KEY as string,
    },
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    const details = await response.text().catch(() => '');
    throw new Error(`DFlow API error ${response.status}: ${details}`);
  }

  return response.json();
}

async function fetchAllEvents() {
  const events: any[] = [];
  let cursor = 0;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const params = new URLSearchParams({
      limit: String(DEFAULT_LIMIT),
      withNestedMarkets: 'false',
    });

    if (cursor > 0) {
      params.set('cursor', String(cursor));
    }

    const data = await dflowFetch(`/api/v1/events?${params.toString()}`);
    const pageEvents = Array.isArray(data?.events) ? data.events : [];
    events.push(...pageEvents);

    if (data?.cursor == null || pageEvents.length < DEFAULT_LIMIT) {
      break;
    }

    cursor = data.cursor;
  }

  return events;
}

async function fetchAllMarkets() {
  let cursor = 0;
  let count = 0;
  const topMarkets: any[] = [];

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const params = new URLSearchParams({
      limit: String(DEFAULT_LIMIT),
    });

    if (cursor > 0) {
      params.set('cursor', String(cursor));
    }

    const data = await dflowFetch(`/api/v1/markets?${params.toString()}`);
    const markets = Array.isArray(data?.markets) ? data.markets : [];
    count += markets.length;

    for (const market of markets) {
      const volume = Number(market?.volume ?? 0);
      topMarkets.push({
        ticker: market?.ticker ?? 'UNKNOWN',
        title: market?.title ?? 'Unknown market',
        volume,
        openInterest: Number(market?.openInterest ?? 0),
        status: market?.status ?? 'unknown',
      });
    }

    if (data?.cursor == null || markets.length < DEFAULT_LIMIT) {
      break;
    }

    cursor = data.cursor;
  }

  topMarkets.sort((a, b) => b.volume - a.volume);

  return {
    count,
    topMarkets: topMarkets.slice(0, 10),
  };
}

async function fetchSeriesMap() {
  const data = await dflowFetch('/api/v1/series');
  const series = Array.isArray(data?.series) ? data.series : [];
  const map = new Map<string, any>();

  for (const item of series) {
    if (item?.ticker) {
      map.set(item.ticker, item);
    }
  }

  return map;
}

async function fetchOutcomeMintsCount() {
  const data = await dflowFetch('/api/v1/outcome_mints');
  const mints = Array.isArray(data?.mints) ? data.mints : [];
  return mints.length;
}

function buildDailyBuckets(days: number) {
  const now = new Date();
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const start = end - (days - 1) * 24 * 60 * 60 * 1000;
  const buckets = new Map<string, { volume: number; trades: number }>();

  for (let i = 0; i < days; i += 1) {
    const date = new Date(start + i * 24 * 60 * 60 * 1000);
    const key = date.toISOString().slice(0, 10);
    buckets.set(key, { volume: 0, trades: 0 });
  }

  return {
    buckets,
    startTs: Math.floor(start / 1000),
    endTs: Math.floor((end + 86400 * 1000) / 1000),
  };
}

function resolveTradePrice(trade: any) {
  const yesPrice = Number(trade?.yesPriceDollars ?? NaN);
  const noPrice = Number(trade?.noPriceDollars ?? NaN);

  if (trade?.takerSide === 'yes' && Number.isFinite(yesPrice)) {
    return yesPrice;
  }

  if (trade?.takerSide === 'no' && Number.isFinite(noPrice)) {
    return noPrice;
  }

  if (Number.isFinite(yesPrice)) {
    return yesPrice;
  }

  if (Number.isFinite(noPrice)) {
    return noPrice;
  }

  const price = Number(trade?.price ?? NaN);
  if (Number.isFinite(price)) {
    return price / 100;
  }

  return null;
}

async function fetchVolumeSeries(days = 30) {
  const { buckets, startTs, endTs } = buildDailyBuckets(days);
  let cursor: string | null = null;

  for (let page = 0; page < MAX_TRADE_PAGES; page += 1) {
    const params = new URLSearchParams({
      limit: '1000',
      minTs: String(startTs),
      maxTs: String(endTs),
    });

    if (cursor) {
      params.set('cursor', cursor);
    }

    const data = await dflowFetch(`/api/v1/trades?${params.toString()}`);
    const trades = Array.isArray(data?.trades) ? data.trades : [];

    for (const trade of trades) {
      const createdTime = Number(trade?.createdTime ?? 0);
      if (!createdTime) {
        continue;
      }

      const key = new Date(createdTime * 1000).toISOString().slice(0, 10);
      const bucket = buckets.get(key);
      if (!bucket) {
        continue;
      }

      const resolvedPrice = resolveTradePrice(trade);
      if (resolvedPrice === null || !Number.isFinite(resolvedPrice)) {
        continue;
      }

      const count = Number(trade?.count ?? 0);
      if (!Number.isFinite(count) || count <= 0) {
        continue;
      }

      bucket.volume += resolvedPrice * count;
      bucket.trades += 1;
    }

    if (!data?.cursor || trades.length === 0) {
      break;
    }

    cursor = data.cursor;
  }

  return Array.from(buckets.entries()).map(([date, values]) => ({
    date,
    volume: values.volume,
    trades: values.trades,
  }));
}

export async function GET() {
  try {
    const [events, marketStats, seriesMap, outcomeMints, volumeSeries] = await Promise.all([
      fetchAllEvents(),
      fetchAllMarkets(),
      fetchSeriesMap(),
      fetchOutcomeMintsCount(),
      fetchVolumeSeries(30),
    ]);

    const totals = {
      events: events.length,
      markets: marketStats.count,
      volume: 0,
      volume24h: 0,
      liquidity: 0,
      openInterest: 0,
      outcomeMints,
    };

    const categories = new Map<string, { volume: number; events: number }>();

    for (const event of events) {
      const volume = sanitizeMetric(event?.volume ?? 0);
      const volume24h = sanitizeMetric(event?.volume24h ?? 0);
      const liquidity = sanitizeMetric(event?.liquidity ?? 0);
      const openInterest = sanitizeMetric(event?.openInterest ?? 0);

      totals.volume += volume;
      totals.volume24h += volume24h;
      totals.liquidity += liquidity;
      totals.openInterest += openInterest;

      const series = seriesMap.get(event?.seriesTicker ?? '');
      const category = series?.category || 'Other';
      const current = categories.get(category) || { volume: 0, events: 0 };
      current.volume += volume;
      current.events += 1;
      categories.set(category, current);
    }

    const categoryList = Array.from(categories.entries())
      .map(([category, values]) => ({ category, ...values }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 8);

    return NextResponse.json({
      generatedAt: Date.now(),
      totals,
      volumeSeries,
      categories: categoryList,
      topMarkets: marketStats.topMarkets,
    });
  } catch (error) {
    console.error('DFlow overview error:', error);
    return NextResponse.json(
      { error: 'Failed to load DFlow overview', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
