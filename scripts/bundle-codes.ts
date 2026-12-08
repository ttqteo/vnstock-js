import * as fs from "fs";
import * as path from "path";

const ROOT = path.resolve(__dirname, "..");
const PER_LINE = 24;

/**
 * Writes the symbol codes of data/symbols.json to src/data/bundled-codes.ts, the list the client
 * checks symbols against when the symbol dataset cannot be loaded or read from storage.
 */
export function bundleCodes(symbolsPath = path.join(ROOT, "data", "symbols.json")): number {
  const entries: { symbol: string }[] = JSON.parse(fs.readFileSync(symbolsPath, "utf-8"));
  const codes = Array.from(new Set(entries.map((e) => e.symbol))).sort();
  const lines: string[] = [];
  for (let i = 0; i < codes.length; i += PER_LINE) lines.push(codes.slice(i, i + PER_LINE).join(" "));
  const out =
    "// Generated from data/symbols.json by scripts/bundle-codes.ts (npm run update-symbols). Do not edit.\n" +
    "export const BUNDLED_CODES = `\n" +
    lines.join("\n") +
    "\n`;\n";
  fs.writeFileSync(path.join(ROOT, "src", "data", "bundled-codes.ts"), out, "utf-8");
  return codes.length;
}

if (require.main === module) {
  console.log(`Bundled ${bundleCodes()} symbol codes into src/data/bundled-codes.ts`);
}
