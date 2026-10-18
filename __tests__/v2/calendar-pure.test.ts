import { isTradeDay, nextTradeDay, prevTradeDay, holidays } from "../../src/core/market/calendar";

const HOLIDAYS = { "2026": ["2026-09-02", "2026-04-30", "2026-05-01"], "2027": ["2027-01-01"] };

describe("pure calendar functions", () => {
  it("rejects weekends and holidays", () => {
    expect(isTradeDay(HOLIDAYS, "2026-10-14")).toBe(true);
    expect(isTradeDay(HOLIDAYS, "2026-10-17")).toBe(false);
    expect(isTradeDay(HOLIDAYS, "2026-10-18")).toBe(false);
    expect(isTradeDay(HOLIDAYS, "2026-09-02")).toBe(false);
  });

  it("steps over weekends and holidays", () => {
    expect(nextTradeDay(HOLIDAYS, "2026-04-29")).toBe("2026-05-04");
    expect(prevTradeDay(HOLIDAYS, "2026-05-04")).toBe("2026-04-29");
    expect(nextTradeDay(HOLIDAYS, "2026-12-31")).toBe("2027-01-04");
  });

  it("lists holidays per year", () => {
    expect(holidays(HOLIDAYS, 2027)).toEqual(["2027-01-01"]);
    expect(holidays(HOLIDAYS, 2030)).toEqual([]);
  });

  it("works with an empty holiday table", () => {
    expect(isTradeDay({}, "2026-09-02")).toBe(true);
  });
});
