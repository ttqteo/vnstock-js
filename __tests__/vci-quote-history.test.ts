import axios from "axios";
import { VciAdapter } from "../src/adapters/vci";
import { CHART_URL } from "../src/shared/constants";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

function unix(date: string, zone: string = ""): number {
  return new Date(date + "T00:00:00" + zone).getTime() / 1000;
}

// VCI's chart endpoint returns `countBack` bars ending at `to`, whatever `from` says.
function chartOf(dates: string[], zone: string = "") {
  return [
    {
      symbol: "FPT",
      t: dates.map((d) => unix(d, zone)),
      o: dates.map(() => 100000),
      h: dates.map(() => 100000),
      l: dates.map(() => 100000),
      c: dates.map(() => 100000),
      v: dates.map(() => 1),
    },
  ];
}

function mockChart(dates: string[]) {
  mockedAxios.request.mockImplementation(async (config: any) => ({
    data: config.url === CHART_URL ? chartOf(dates) : {},
    headers: {},
  }));
}

function chartRequest(): any {
  const call = mockedAxios.request.mock.calls.find((c: any) => c[0].url === CHART_URL);
  return call && (call[0] as any).data;
}

describe("VciAdapter.fetchQuoteHistory()", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("drops bars before start when countBack is not given", async () => {
    mockChart(["2026-09-29", "2026-09-30", "2026-10-01", "2026-10-02"]);
    const rows = await new VciAdapter().fetchQuoteHistory({
      symbols: ["FPT"],
      start: "2026-10-01",
      end: "2026-10-03",
      timeFrame: "1D",
    });
    expect(rows.map((r) => r.date)).toEqual(["2026-10-01", "2026-10-02"]);
  });

  it("asks for enough bars to reach a start older than a year", async () => {
    mockChart(["2020-01-02"]);
    await new VciAdapter().fetchQuoteHistory({
      symbols: ["FPT"],
      start: "2020-01-01",
      end: "2026-10-01",
      timeFrame: "1D",
    });
    // 2020-01-01 to 2026-10-01 holds about 1,700 sessions; the old fixed 365 cut it short.
    expect(chartRequest().countBack).toBeGreaterThan(1700);
  });

  it("includes the end session whatever the machine's time zone", async () => {
    // Measured live: daily bars are stamped 00:00 UTC and `to` is inclusive, so
    // reading `end` as local midnight east of UTC lands before the end bar.
    const days = ["2026-09-29", "2026-09-30", "2026-10-01", "2026-10-02"];
    mockedAxios.request.mockImplementation(async (config: any) => {
      if (config.url !== CHART_URL) return { data: {}, headers: {} };
      const kept = days.filter((d) => Date.parse(d + "T00:00:00Z") / 1000 <= config.data.to);
      return { data: chartOf(kept.slice(-config.data.countBack), "Z"), headers: {} };
    });
    const rows = await new VciAdapter().fetchQuoteHistory({
      symbols: ["FPT"],
      start: "2026-09-30",
      end: "2026-10-01",
      timeFrame: "1D",
    });
    expect(rows.map((r) => r.date)).toEqual(["2026-09-30", "2026-10-01"]);
  });

  it("keeps bars before start when the caller sets countBack", async () => {
    mockChart(["2026-09-29", "2026-09-30", "2026-10-01"]);
    const rows = await new VciAdapter().fetchQuoteHistory({
      symbols: ["FPT"],
      start: "2026-10-01",
      end: "2026-10-03",
      timeFrame: "1D",
      countBack: 10,
    });
    expect(chartRequest().countBack).toBe(10);
    expect(rows.length).toBe(3);
  });
});

describe("VciAdapter.fetchPriceBoard()", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  function mockBoard(refPrice: number, matchPrice: number) {
    mockedAxios.request.mockResolvedValue({
      data: [
        {
          listingInfo: { symbol: "VNM", refPrice, ceiling: 62000, floor: 54000 },
          matchPrice: { matchPrice },
          bidAsk: {},
        },
      ],
      headers: {},
    });
  }

  it("reports the change against the reference price", async () => {
    mockBoard(58000, 57500);
    const [item] = await new VciAdapter().fetchPriceBoard(["VNM"]);
    expect(item.priceChange).toBe(-0.5);
    expect(item.changePercent).toBe(-0.862);
  });

  it("reports no change before the first match of the session", async () => {
    mockBoard(58000, 0);
    const [item] = await new VciAdapter().fetchPriceBoard(["VNM"]);
    expect(item.priceChange).toBe(0);
    expect(item.changePercent).toBe(0);
  });
});
