import * as fs from "fs";
import * as os from "os";
import * as path from "path";
import { Storage } from "../storage";

export type { Storage } from "../storage";

export function defaultDir(): string {
  return path.join(os.homedir(), ".vnstock-js");
}

function fallbackDir(): string {
  return path.join(os.tmpdir(), "vnstock-js");
}

/**
 * Storage in one JSON file per key. Nothing touches the disk until the first write; writes go
 * to a temp file then rename, and a directory that cannot be created falls back to the OS temp
 * directory (serverless hosts have no writable home).
 * @example
 * const storage = fileStorage(); // ~/.vnstock-js
 */
export function fileStorage(dir: string = defaultDir()): Storage {
  let resolved: string | null = null;
  function ensureDir(): string {
    if (resolved) return resolved;
    try {
      fs.mkdirSync(dir, { recursive: true });
      resolved = dir;
    } catch {
      resolved = fallbackDir();
      fs.mkdirSync(resolved, { recursive: true });
    }
    return resolved;
  }
  const fileFor = (base: string, key: string) => path.join(base, encodeURIComponent(key) + ".json");
  // Reads and removes look in both places, since an earlier write may have fallen back.
  const candidates = (key: string) => [fileFor(resolved || dir, key), fileFor(fallbackDir(), key)];
  return {
    async get(key) {
      for (const file of candidates(key)) {
        try {
          return fs.readFileSync(file, "utf8");
        } catch {
          // try the next location
        }
      }
      return null;
    },
    async set(key, value) {
      const file = fileFor(ensureDir(), key);
      const tmp = file + "." + process.pid + ".tmp";
      fs.writeFileSync(tmp, value);
      fs.renameSync(tmp, file);
    },
    async remove(key) {
      for (const file of candidates(key)) {
        try {
          fs.unlinkSync(file);
        } catch {
          // already gone
        }
      }
    },
  };
}
