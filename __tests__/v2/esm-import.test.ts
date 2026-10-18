import { buildSync } from "esbuild";
import { execFileSync } from "child_process";
import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { pathToFileURL } from "url";

// Bundles the root entry the way tsup does for dist/index.mjs, so the ESM build has no `require`.
const outfile = path.join(__dirname, "..", "..", "node_modules", ".cache", "vnstock-esm-test", "index.mjs");

beforeAll(() => {
  buildSync({
    entryPoints: ["src/index.ts"],
    bundle: true,
    format: "esm",
    platform: "node",
    packages: "external",
    outfile,
    logLevel: "silent",
  });
});

function runModule(script: string): string {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "vnstock-esm-"));
  try {
    const code = `const m = await import(${JSON.stringify(pathToFileURL(outfile).href)});\n${script}`;
    return execFileSync(process.execPath, ["--input-type=module", "-e", code], {
      env: { ...process.env, HOME: home, USERPROFILE: home },
      encoding: "utf8",
    }).trim();
  } finally {
    fs.rmSync(home, { recursive: true, force: true });
  }
}

describe("ESM root entry", () => {
  it("imports without touching require", () => {
    expect(runModule("console.log(typeof m.watchlist, typeof m.RealtimeClient);")).toBe("object function");
  });

  it("keeps the file watchlist working", () => {
    const out = runModule("await m.watchlist.create('t'); await m.watchlist.add('t', 'FPT'); console.log(JSON.stringify(await m.watchlist.list('t')));");
    expect(out).toBe('["FPT"]');
  });

  it("falls back to the global WebSocket for realtime", () => {
    const out = runModule(
      [
        "globalThis.WebSocket = class { constructor(url) { globalThis.wsUrl = url; } close() {} };",
        "const c = new m.RealtimeClient({ url: 'wss://example.test/rt' });",
        "c.connect(); c.disconnect();",
        "console.log(globalThis.wsUrl); process.exit(0);",
      ].join("\n")
    );
    expect(out).toBe("wss://example.test/rt");
  });
});
