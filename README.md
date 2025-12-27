# Dflow-Kalshi Solana Dashboard

A read-only analytics dashboard for Kalshi prediction markets on Solana, powered by DFlow. It aggregates market metadata, liquidity, and volume trends into a single visual overview.

## Features

- 30-day volume trend chart from trade prints
- Category breakdown by series
- Top markets by volume table
- Summary KPIs for volume, liquidity, open interest, and outcome tokens
- Server-side aggregation to keep API keys off the client

## Tech Stack

- Next.js 16 (App Router)
- TypeScript
- Tailwind CSS v4
- DFlow Prediction Market Metadata API

## Getting Started

### Install

```bash
npm install
```

### Environment Variables

Create `.env.local` in the project root:

```env
DFLOW_API_KEY=your_dflow_api_key
```

You can copy `.env.example` and fill in the value.

### Run Dev Server

```bash
npm run dev
```

Open http://localhost:3000

### Build

```bash
npm run build
```

## Data Sources

Server-side aggregation lives in `app/api/dflow/overview` and pulls from:

- `https://prediction-markets-api.dflow.net/api/v1/events`
- `https://prediction-markets-api.dflow.net/api/v1/markets`
- `https://prediction-markets-api.dflow.net/api/v1/series`
- `https://prediction-markets-api.dflow.net/api/v1/outcome_mints`
- `https://prediction-markets-api.dflow.net/api/v1/trades`

All data is read-only; no trading or order execution occurs.

## Deployment (Vercel)

1) Import the repo
2) Set `DFLOW_API_KEY` in Vercel project settings
3) Deploy

## License

MIT
