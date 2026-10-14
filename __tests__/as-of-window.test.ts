import Market from "../src/core/market/market";
import { buildAIContext } from "../src/core/stock/ai-context";

// The adapter reads `end` as inclusive, so asOf must reach it unshifted or the
// window would run one session past the date the caller asked for.
function recordingAdapter(): any {
  return { fetchQuoteHistory: jest.fn().mockResolvedValue([]) };
}

describe("asOf window", () => {
  it("market.index ends the window on the asOf session", async () => {
    const adapter = recordingAdapter();
    await new Market(adapter).index("VNINDEX", { asOf: "2026-10-01" });
    expect(adapter.fetchQuoteHistory.mock.calls[0][0].end).toBe("2026-10-01");
  });

  it("aiContext ends the window on the asOf session", async () => {
    const adapter = recordingAdapter();
    await buildAIContext(adapter, "FPT", { asOf: "2026-10-01" });
    expect(adapter.fetchQuoteHistory.mock.calls[0][0].end).toBe("2026-10-01");
  });
});
