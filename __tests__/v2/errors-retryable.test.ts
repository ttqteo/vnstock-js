import {
  ApiError,
  DataUnavailableError,
  InvalidParameterError,
  InvalidSymbolError,
  NetworkError,
  ParseError,
  RateLimitError,
  VnstockError,
} from "../../src/errors";

describe("retryable", () => {
  it("is true for failures that can pass later", () => {
    expect(new NetworkError("timeout").retryable).toBe(true);
    expect(new RateLimitError().retryable).toBe(true);
    expect(new ApiError("HTTP 502: Bad Gateway", 502).retryable).toBe(true);
    expect(new DataUnavailableError("symbols").retryable).toBe(true);
  });

  it("is false for failures that repeat on every call", () => {
    expect(new InvalidSymbolError("ABC").retryable).toBe(false);
    expect(new InvalidParameterError("range", "6m").retryable).toBe(false);
    expect(new ParseError("bad json").retryable).toBe(false);
    expect(new ApiError("HTTP 404: Not Found", 404).retryable).toBe(false);
  });

  it("follows the code on a bare VnstockError", () => {
    expect(new VnstockError("boom", "NETWORK_ERROR").retryable).toBe(true);
    expect(new VnstockError("boom", "API_ERROR").retryable).toBe(false);
  });

  it("goes into the JSON form", () => {
    expect(JSON.parse(JSON.stringify(new RateLimitError()))).toMatchObject({ code: "RATE_LIMIT", retryable: true });
    expect(JSON.parse(JSON.stringify(new InvalidSymbolError("ABC")))).toMatchObject({ code: "INVALID_SYMBOL", retryable: false });
  });
});
