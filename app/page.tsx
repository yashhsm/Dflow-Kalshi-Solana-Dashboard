'use client';

import { useEffect, useMemo, useState } from 'react';
import { DflowOverview, getDflowOverview } from '@/lib/api/dflow';

const compact = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 2,
});

function formatCompact(value: number) {
  if (!Number.isFinite(value)) {
    return '—';
  }

  return compact.format(value);
}

function formatUsd(value: number) {
  if (!Number.isFinite(value)) {
    return '—';
  }

  return usdCompact.format(value);
}

function formatDateTime(timestamp?: number) {
  if (!timestamp) return '—';
  return new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function VolumeChart({ data }: { data: DflowOverview['volumeSeries'] }) {
  if (!data || data.length === 0) {
    return <div className="h-52 flex items-center justify-center text-sm text-muted">No volume data yet.</div>;
  }

  const width = 600;
  const height = 220;
  const maxValue = Math.max(...data.map((item) => item.volume), 1);
  const points = data.map((item, index) => {
    const x = (index / Math.max(data.length - 1, 1)) * width;
    const y = height - (item.volume / maxValue) * height;
    return { x, y };
  });

  const linePath = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)},${point.y.toFixed(2)}`)
    .join(' ');
  const areaPath = `${linePath} L${width},${height} L0,${height} Z`;

  return (
    <div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-52">
        <defs>
          <linearGradient id="volumeFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgba(30, 168, 150, 0.5)" />
            <stop offset="100%" stopColor="rgba(30, 168, 150, 0)" />
          </linearGradient>
        </defs>
        <path d={areaPath} fill="url(#volumeFill)" />
        <path d={linePath} fill="none" stroke="rgba(15, 127, 114, 0.95)" strokeWidth="2" />
      </svg>
      <div className="flex items-center justify-between text-xs text-muted mt-2">
        <span>{data[0]?.date}</span>
        <span>{data[data.length - 1]?.date}</span>
      </div>
    </div>
  );
}

function CategoryBars({ data }: { data: DflowOverview['categories'] }) {
  if (!data || data.length === 0) {
    return <div className="text-sm text-muted">No category data available.</div>;
  }

  const maxValue = Math.max(...data.map((item) => item.volume), 1);
  const colors = ['#1ea896', '#7ab6d6', '#f2b705', '#101317'];

  return (
    <div className="space-y-4">
      {data.map((item, index) => {
        const width = Math.min((item.volume / maxValue) * 100, 100);
        return (
          <div key={item.category}>
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">{item.category}</span>
              <span className="text-muted">{formatUsd(item.volume)}</span>
            </div>
            <div className="h-2 mt-2 rounded-full bg-[#f1ece3]">
              <div
                className="h-2 rounded-full"
                style={{ width: `${width}%`, background: colors[index % colors.length] }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MarketTable({ data }: { data: DflowOverview['topMarkets'] }) {
  if (!data || data.length === 0) {
    return <div className="text-sm text-muted">No market data yet.</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-[0.2em] text-muted border-b border-[var(--pm-border)]">
            <th className="py-3 pr-4">Market</th>
            <th className="py-3 pr-4">Volume</th>
            <th className="py-3 pr-4">Open Interest</th>
            <th className="py-3">Status</th>
          </tr>
        </thead>
        <tbody>
          {data.map((market) => (
            <tr key={market.ticker} className="border-b border-[var(--pm-border)] last:border-b-0">
              <td className="py-3 pr-4">
                <div className="font-medium text-[15px] leading-snug">{market.title}</div>
                <div className="text-xs text-muted">{market.ticker}</div>
              </td>
              <td className="py-3 pr-4 font-medium">{formatUsd(market.volume)}</td>
              <td className="py-3 pr-4 text-muted">{formatUsd(market.openInterest)}</td>
              <td className="py-3">
                <span className="px-2 py-1 text-xs rounded-full border border-[var(--pm-border)] bg-white">
                  {market.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Home() {
  const [data, setData] = useState<DflowOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getDflowOverview()
      .then((payload) => {
        if (active) {
          setData(payload);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err?.message || 'Failed to load dashboard');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const metrics = useMemo(() => {
    if (!data) return [];

    return [
      { label: 'Total Markets', value: formatCompact(data.totals.markets), hint: 'Across Kalshi outcomes' },
      { label: 'Outcome Tokens', value: formatCompact(data.totals.outcomeMints), hint: 'Minted YES/NO tokens' },
      { label: 'Total Volume', value: formatUsd(data.totals.volume), hint: 'All-time notional' },
      { label: 'Volume 24h', value: formatUsd(data.totals.volume24h), hint: 'Last 24 hours' },
      { label: 'Liquidity (TVL)', value: formatUsd(data.totals.liquidity), hint: 'Event liquidity' },
      { label: 'Open Interest', value: formatUsd(data.totals.openInterest), hint: 'Outstanding exposure' },
    ];
  }, [data]);

  return (
    <main className="dashboard-bg dashboard-shell min-h-screen">
      <div className="dashboard-orb orb-a" />
      <div className="dashboard-orb orb-b" />
      <div className="dashboard-orb orb-c" />

      <div className="relative z-10">
        <header className="max-w-6xl mx-auto px-6 pt-12 pb-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between reveal">
            <div>
              <div className="flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-muted">
                <span className="px-3 py-1 rounded-full border border-[var(--pm-border)] bg-white">
                  Dflow-Kalshi Solana Dashboard
                </span>
                <span className="hidden sm:inline">Powered by DFlow &amp; Kalshi</span>
              </div>
              <h1
                className="mt-6 text-4xl md:text-6xl leading-[1.05]"
                style={{ fontFamily: 'var(--pm-font-display)' }}
              >
                Market pulse for every Kalshi outcome on Solana.
              </h1>
              <p className="mt-4 text-muted text-base md:text-lg max-w-2xl">
                Real-time aggregation of prediction market liquidity, volume, and category momentum across the
                DFlow ecosystem. No trades executed, read-only analytics only.
              </p>
            </div>
            <div className="panel rounded-2xl px-5 py-4 reveal reveal-delay-1">
              <div className="text-xs uppercase tracking-[0.25em] text-muted">Last updated</div>
              <div className="mt-2 text-lg font-semibold">
                {data ? formatDateTime(data.generatedAt) : 'Loading...'}
              </div>
              <div className="mt-3 text-xs text-muted">30 day volume window</div>
            </div>
          </div>
        </header>

        <section className="max-w-6xl mx-auto px-6 pb-10">
          {error ? (
            <div className="panel rounded-2xl p-6 text-sm text-red-700 border-red-200 bg-white">
              {error}
            </div>
          ) : null}

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 reveal reveal-delay-1">
            {metrics.length === 0
              ? Array.from({ length: 6 }).map((_, index) => (
                  <div key={`metric-skeleton-${index}`} className="panel rounded-2xl p-5 h-[120px]" />
                ))
              : metrics.map((metric) => (
                  <div key={metric.label} className="panel rounded-2xl p-5">
                    <div className="text-xs uppercase tracking-[0.2em] text-muted">{metric.label}</div>
                    <div className="mt-3 text-2xl font-semibold">{metric.value}</div>
                    <div className="mt-2 text-sm text-muted">{metric.hint}</div>
                  </div>
                ))}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-12 grid gap-6 lg:grid-cols-[1.4fr_1fr] reveal reveal-delay-2">
          <div className="panel rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-muted">Solana Market Volume</div>
                <h2 className="text-2xl font-semibold mt-2">30-day trading notional</h2>
              </div>
              <div className="text-sm text-muted">
                {data ? formatUsd(data.volumeSeries.reduce((sum, item) => sum + item.volume, 0)) : '—'}
              </div>
            </div>
            <div className="mt-6">
              <VolumeChart data={data?.volumeSeries ?? []} />
            </div>
          </div>
          <div className="panel rounded-3xl p-6">
            <div className="text-xs uppercase tracking-[0.2em] text-muted">Category Momentum</div>
            <h2 className="text-2xl font-semibold mt-2">Top series categories</h2>
            <p className="mt-2 text-sm text-muted">Ranked by all-time volume across events.</p>
            <div className="mt-6">
              <CategoryBars data={data?.categories ?? []} />
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-20 grid gap-6 lg:grid-cols-[1.2fr_0.8fr] reveal reveal-delay-3">
          <div className="panel rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-muted">Market Leaders</div>
                <h2 className="text-2xl font-semibold mt-2">Top markets by volume</h2>
              </div>
              <div className="text-xs text-muted">Read-only snapshot</div>
            </div>
            <div className="mt-6">
              <MarketTable data={data?.topMarkets ?? []} />
            </div>
          </div>

          <div className="panel rounded-3xl p-6 flex flex-col gap-6">
            <div>
              <div className="text-xs uppercase tracking-[0.2em] text-muted">System Health</div>
              <h2 className="text-2xl font-semibold mt-2">DFlow prediction fabric</h2>
              <p className="mt-2 text-sm text-muted">
                Kalshi outcomes routed through DFlow Aggregator v4 on Solana. All data sourced from the prediction
                market metadata API.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Tracked events</span>
                <span className="font-medium">{data ? formatCompact(data.totals.events) : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Active markets</span>
                <span className="font-medium">{data ? formatCompact(data.totals.markets) : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Live liquidity</span>
                <span className="font-medium">{data ? formatUsd(data.totals.liquidity) : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Open interest</span>
                <span className="font-medium">{data ? formatUsd(data.totals.openInterest) : '—'}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">24h volume</span>
                <span className="font-medium">{data ? formatUsd(data.totals.volume24h) : '—'}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--pm-border)] bg-white px-4 py-4 text-xs text-muted">
              Data updates every 60 seconds. Volume figures are estimated from trade prints and event totals.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
