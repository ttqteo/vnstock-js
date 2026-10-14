import { createEasyMode } from "../src/simple";

function easyWithBoard(items: any[]) {
  const vnstock: any = {
    stock: { trading: { priceBoard: jest.fn().mockResolvedValue(items) } },
  };
  return createEasyMode(vnstock);
}

const VNM = {
  symbol: "VNM",
  companyName: "Vinamilk",
  exchange: "HSX",
  price: 57.5,
  referencePrice: 58,
  priceChange: -0.5,
  changePercent: -0.862,
  totalVolume: 216000,
};

describe("easy mode change", () => {
  it("quickQuote carries the percent change from the price board", async () => {
    const q = await easyWithBoard([VNM]).quickQuote("VNM");
    expect(q && q.change).toBe(-0.862);
  });

  it("compareSymbols carries the percent change from the price board", async () => {
    const rows = await easyWithBoard([VNM]).compareSymbols(["VNM"]);
    expect(rows[0].change).toBe(-0.862);
  });
});
