import { createClient } from "./client";

/** Default client: no proxy, in-memory caches. Use createClient() to configure. */
export const vn = createClient();
export { createClient };
export type { Client, ClientOptions } from "./client";
export { memoryStorage } from "./storage";
export type { Storage } from "./storage";
export type { Bar, Quote, BookLevel, Interval, Range, Exchange } from "./types";
export * from "./errors";
