# vnstock-js for agents

Vietnam stock market data for JavaScript and TypeScript. This file is for coding agents: the rules
that keep answers correct, then copyable recipes. Every `ts` block here is type-checked in CI.

## Rules

- **Money is dong.** Stock prices, turnover, market cap, foreign flows and financial statements are
  in dong: `127000` is 127,000 VND. Never multiply or divide by 1000 to "fix" units.
- **Indices are points.** `vn.index('VNINDEX')` returns levels such as `1705.91`.
- **Price change percent is a percent number**: `changePct: 0.95` means 0.95%.
- **Financial ratios are fractions**: `roe: 0.15` means 15%, so filter with `{ roe: { gt: 0.15 } }`.
- **The parameter is always `symbol`**, case-insensitive. `HSX` means `HOSE`.
- **Time is ICT (UTC+7).** Daily bars carry `time: "2026-10-16"`, intraday bars
  `time: "2026-10-16T09:15:00+07:00"`. Bars have `time`, never `date`.
- **Ranges**: `1d 5d 1mo 3mo 6mo ytd 1y 2y 5y max`, or `{ from, to }` with `YYYY-MM-DD`.
  `6m` is not a range; it is `6mo`.
- **Intervals**: `1m 5m 15m 30m 1h 1d 1w 1mo`.
- **No init.** Import `vn` and call it; symbols and holidays load on first use.
- **Browsers need a proxy.** Mount `nextHandler()` (or `workerHandler()`, `expressHandler()`) from
  `vnstock-js/proxy` and use `createClient({ proxy: '/api/vnstock' })`.
- **Errors carry `code` and usually `hint`.** Show the hint to the user: an unknown symbol says
  `Did you mean "FPT"?`, a v1-style range says which range to use.
- **Foreign flow is the current session only** until flow history ships.
- **Screening needs a universe**: `group` (VN30, HNX30...) or `exchange` (HOSE, HNX, UPCOM).
- Indicators live in `vnstock-js/indicators`, take `Bar[]` and make no network calls.

## Recipes

### Price and history

```ts
import { vn } from 'vnstock-js'
import { sma, rsi } from 'vnstock-js/indicators'

const fpt = vn.stock('FPT')
const quote = await fpt.price()
const bars = await fpt.history('6mo')
const lastSma20 = sma(bars, { period: 20 }).at(-1)?.sma
const lastRsi = rsi(bars).at(-1)?.rsi

console.log(`${quote.symbol} ${quote.price} dong (${quote.changePct}%), SMA20 ${lastSma20}, RSI ${lastRsi}`)
```

### Market overview

```ts
import { vn } from 'vnstock-js'

const m = await vn.market({ exchange: 'HOSE' })
const health = await vn.index('VNINDEX').health()

console.log(`${m.index.symbol} ${m.index.close} points, turnover ${m.liquidity.value} dong`)
console.log(`advancing ${m.breadth.advancing}, declining ${m.breadth.declining}, foreign net ${m.foreign.netValue} dong`)
console.log(`market status ${health.status}, ${health.distributionCount} distribution days`)
```

For an LLM, `vn.market({ asOf })` and `vn.stock(s).context()` return structured context, and
`vn.stock(s).prompt()` returns it as text with prices printed as `125.8k`.

### Screening

```ts
import { vn } from 'vnstock-js'

const rows = await vn.screen({
  group: 'VN30',
  where: { pe: { lt: 15 }, roe: { gt: 0.15 } },
  sort: '-roe',
  limit: 10,
})
for (const r of rows) console.log(r.symbol, r.pe, r.roe, r.marketCap)
```

### Portfolio

Available from 2.0.0 (`vn.portfolio({ positions, cash })`). Until then, value positions with
`vn.prices(symbols)` and multiply quantity by `price` (dong).

### Backtest

Available from 2.0.0 (`vn.stock(s).backtest(signal, opts)`). Until then, compute signals with
`vnstock-js/indicators` (for example `turtleSignals(bars)`) over `history('2y')`.
