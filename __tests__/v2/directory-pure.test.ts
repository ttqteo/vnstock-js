import { search, getBySymbol, getByExchange, getByIndustry } from "../../src/core/listing/directory";
import { SymbolInfo } from "../../src/models/normalized";

const sym = (symbol: string, exchange: string, companyName: string, industry: string, vn30 = false): SymbolInfo =>
  ({ symbol, exchange, companyName, companyNameEn: companyName, industry, industryEn: industry, vn30 }) as any;

const DATA: SymbolInfo[] = [
  sym("FPT", "HSX", "FPT Corp", "Technology", true),
  sym("FPTS", "HNX", "FPT Securities", "Financial services"),
  sym("VCB", "HSX", "Vietcombank", "Banks", true),
  sym("ACB", "HSX", "Asia Commercial Bank", "Banks"),
  sym("SHS", "HNX", "Saigon Hanoi Securities", "Financial services"),
];

describe("pure directory functions", () => {
  it("ranks an exact symbol first, then prefixes", () => {
    expect(search(DATA, "fpt").map((s) => s.symbol)).toEqual(["FPT", "FPTS"]);
  });

  it("matches names and industries and honours the limit", () => {
    expect(search(DATA, "bank").map((s) => s.symbol)).toEqual(["VCB", "ACB"]);
    expect(search(DATA, "securities", { limit: 1 })).toHaveLength(1);
  });

  it("finds by symbol case-insensitively", () => {
    expect(getBySymbol(DATA, "vcb")?.companyName).toBe("Vietcombank");
    expect(getBySymbol(DATA, "XYZ")).toBeNull();
  });

  it("treats HOSE and HSX as the same exchange", () => {
    expect(getByExchange(DATA, "HOSE").map((s) => s.symbol)).toEqual(["FPT", "VCB", "ACB"]);
    expect(getByExchange(DATA, "HSX").map((s) => s.symbol)).toEqual(["FPT", "VCB", "ACB"]);
    expect(getByExchange(DATA, "hnx").map((s) => s.symbol)).toEqual(["FPTS", "SHS"]);
  });

  it("filters by industry substring", () => {
    expect(getByIndustry(DATA, "financial").map((s) => s.symbol)).toEqual(["FPTS", "SHS"]);
  });
});
