import { nodeBuiltin } from "../shared/node-builtin";

export interface WatchlistStorage {
  read(): Promise<string | null>;
  write(json: string): Promise<void>;
}

/**
 * No filesystem work at construction on purpose. `index.ts` instantiates
 * Watchlist at import time, so touching the disk (or even loading `fs`, which
 * the ESM build cannot `require`) would crash every import, including
 * serverless ones with no writable home directory, for callers that never use
 * the watchlist.
 */
class NodeFileStorage implements WatchlistStorage {
  private dir: string | null = null;
  private filePath: string | null = null;

  private get fs(): any {
    return nodeBuiltin("fs");
  }

  private get path(): any {
    return nodeBuiltin("path");
  }

  private get os(): any {
    return nodeBuiltin("os");
  }

  private resolve(): string {
    if (this.filePath) return this.filePath;
    var home: string;
    try {
      home = this.os.homedir();
    } catch (e) {
      home = this.os.tmpdir();
    }
    this.dir = this.path.join(home, ".vnstock-js");
    this.filePath = this.path.join(this.dir, "watchlist.json");
    return this.filePath as string;
  }

  /** Falls back to the temp directory when home is missing or read-only. */
  private ensureDir(): void {
    try {
      if (!this.fs.existsSync(this.dir)) this.fs.mkdirSync(this.dir, { recursive: true });
      return;
    } catch (e) {
      // fall through to tmpdir
    }
    this.dir = this.path.join(this.os.tmpdir(), "vnstock-js");
    this.filePath = this.path.join(this.dir, "watchlist.json");
    if (!this.fs.existsSync(this.dir)) this.fs.mkdirSync(this.dir, { recursive: true });
  }

  async read(): Promise<string | null> {
    var p = this.resolve();
    try {
      if (!this.fs.existsSync(p)) return null;
      var content = this.fs.readFileSync(p, "utf8");
      JSON.parse(content);
      return content;
    } catch (e) {
      return null;
    }
  }

  async write(json: string): Promise<void> {
    this.resolve();
    this.ensureDir();
    var target = this.filePath as string;
    var tmp = target + ".tmp";
    this.fs.writeFileSync(tmp, json, "utf8");
    this.fs.renameSync(tmp, target);
  }
}

class BrowserNoopStorage implements WatchlistStorage {
  private warned = false;

  async read(): Promise<string | null> {
    this.warn();
    return null;
  }

  async write(_json: string): Promise<void> {
    this.warn();
  }

  private warn() {
    if (this.warned) return;
    this.warned = true;
    if (typeof console !== "undefined" && console.warn) {
      console.warn(
        "[vnstock-js] Watchlist persistence is not available in browser. " +
          "Inject custom storage via vnstock.watchlist.setStorage(adapter)."
      );
    }
  }
}

export function defaultStorage(): WatchlistStorage {
  var isNode =
    typeof process !== "undefined" &&
    process.versions != null &&
    process.versions.node != null;
  return isNode ? new NodeFileStorage() : new BrowserNoopStorage();
}
