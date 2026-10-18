import { Bar } from "../types";
import { QuoteHistory } from "../models/normalized";

/** Temporary: v1 history rows into Bar until the source returns Bar (removed in Task 9). Units unchanged. */
export function historyToBars(rows: QuoteHistory[]): Bar[] {
  return rows.map((r) => ({
    time: r.date,
    open: r.open,
    high: r.high,
    low: r.low,
    close: r.close,
    volume: r.volume,
    value: r.value ?? null,
  }));
}
