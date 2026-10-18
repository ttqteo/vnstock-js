import * as fs from "fs";
import * as path from "path";
import vnstock from "../src";
import { init } from "../src/data";
import { calendar } from "../src/core/market";
import { PriceBoardItem } from "../src/models/normalized";
import { buildForeignSnapshot } from "./foreign-snapshot";

const GROUPS = ["HOSE", "HNX", "UPCOM"];
const BATCH = 500;
const MIN_ROWS = 50;

function ictToday(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().substring(0, 10);
}

async function main(): Promise<void> {
  await init();
  const date = process.argv[2] || ictToday();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Date must be YYYY-MM-DD, got " + date);
  if (!calendar.isTradeDay(date)) {
    console.log("Not a trading day: " + date);
    return;
  }
  const items: PriceBoardItem[] = [];
  for (const group of GROUPS) {
    const listed = await vnstock.stock.listing.symbolsByGroup(group);
    const symbols = listed.map((s) => s.symbol);
    for (let i = 0; i < symbols.length; i += BATCH) {
      items.push(...(await vnstock.stock.trading.priceBoard(symbols.slice(i, i + BATCH))));
    }
  }
  const snap = buildForeignSnapshot(date, items);
  if (snap.rows.length < MIN_ROWS) {
    throw new Error("Only " + snap.rows.length + " symbols with foreign flow, refusing to write");
  }
  const [y, m, d] = date.split("-");
  const file = path.join(__dirname, "..", "data", "foreign", y, m, d + ".json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(snap) + "\n");
  console.log("Wrote " + file + " (" + snap.rows.length + " symbols)");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
