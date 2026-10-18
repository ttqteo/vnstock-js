/**
 * Loads a Node built-in from both builds. `require` comes first so CommonJS
 * callers (and jest module mocks) see the usual module; the ESM bundle
 * (dist/*.mjs) has no `require`, so Node >= 20.16 is reached through
 * `process.getBuiltinModule`.
 */
export function nodeBuiltin(name: string): any {
  try {
    return require(name);
  } catch (e) {
    const p: any = typeof process !== "undefined" ? process : undefined;
    if (p && typeof p.getBuiltinModule === "function") return p.getBuiltinModule(name);
    throw e;
  }
}
