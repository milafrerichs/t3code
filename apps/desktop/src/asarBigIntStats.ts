// oxlint-disable effecttsgo/node-builtin-import -- Patches the real fs module before Effect loads.
import type * as NodeFS from "node:fs";
import * as NodeModule from "node:module";

const STAT_FIELDS = [
  "dev",
  "mode",
  "nlink",
  "uid",
  "gid",
  "rdev",
  "blksize",
  "ino",
  "size",
  "blocks",
  "atimeMs",
  "mtimeMs",
  "ctimeMs",
  "birthtimeMs",
] as const;
const TIME_FIELDS = ["atime", "mtime", "ctime", "birthtime"] as const;

export function toBigIntStats(stats: NodeFS.Stats, prototype: object): NodeFS.BigIntStats {
  const fields: Record<string, bigint> = {};
  for (const field of STAT_FIELDS) fields[field] = BigInt(Math.trunc(stats[field]));
  for (const time of TIME_FIELDS) fields[`${time}Ns`] = fields[`${time}Ms`]! * 1_000_000n;
  return Object.assign(Object.create(prototype) as NodeFS.BigIntStats, fields);
}

type StatsResult = NodeFS.Stats | NodeFS.BigIntStats | undefined;
type StatCallback = (error: NodeJS.ErrnoException | null, stats?: StatsResult) => void;
type Variadic<R> = (...args: Array<unknown>) => R;

// Electron < 44 ignores { bigint: true } inside app.asar, and Effect's FileSystem.stat
// rejects number stats, so every packaged asset stat fails. Electron 44 fixed this.
export function installAsarBigIntStats(): void {
  const electronMajor = Number(process.versions.electron?.split(".")[0]);
  if (!(electronMajor < 44)) return;

  // A bundled namespace import is a read-only copy; patching must reach the real module.
  const realFS = process.getBuiltinModule("node:fs");
  const prototype = Object.getPrototypeOf(
    realFS.statSync(process.execPath, { bigint: true }),
  ) as object;
  const wantsBigInt = (options: unknown) =>
    typeof options === "object" && options !== null && "bigint" in options && !!options.bigint;
  const convert = (stats: StatsResult) =>
    stats && typeof stats.dev === "number"
      ? toBigIntStats(stats as NodeFS.Stats, prototype)
      : stats;

  const fs = realFS as unknown as Record<string, Variadic<unknown>>;
  const promises = realFS.promises as unknown as Record<string, Variadic<Promise<StatsResult>>>;
  for (const name of ["stat", "lstat"] as const) {
    const callbackStat = fs[name]!;
    fs[name] = (path, options, callback) =>
      wantsBigInt(options) && typeof callback === "function"
        ? callbackStat(path, options, (error: NodeJS.ErrnoException | null, stats?: StatsResult) =>
            (callback as StatCallback)(error, convert(stats)),
          )
        : callbackStat(path, options, callback);

    const syncStat = fs[`${name}Sync`]!;
    fs[`${name}Sync`] = (path, options) =>
      wantsBigInt(options)
        ? convert(syncStat(path, options) as StatsResult)
        : syncStat(path, options);

    const promiseStat = promises[name]!;
    promises[name] = (path, options) =>
      wantsBigInt(options) ? promiseStat(path, options).then(convert) : promiseStat(path, options);
  }
  NodeModule.syncBuiltinESMExports();
}
