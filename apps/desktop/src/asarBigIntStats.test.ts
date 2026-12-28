// oxlint-disable effecttsgo/node-builtin-import -- Compares against real fs stats.
import * as NodeFS from "node:fs";
import { describe, expect, it } from "vite-plus/test";

import { toBigIntStats } from "./asarBigIntStats.ts";

describe("toBigIntStats", () => {
  it("turns number stats into the BigIntStats Effect's FileSystem.stat requires", () => {
    const real = NodeFS.statSync(process.execPath, { bigint: true });
    const converted = toBigIntStats(NodeFS.statSync(process.execPath), Object.getPrototypeOf(real));

    expect(converted.isFile()).toBe(true);
    expect(converted.isDirectory()).toBe(false);
    for (const field of ["dev", "mode", "ino", "size", "mtimeMs"] as const) {
      expect(converted[field]).toBe(real[field]);
    }
    expect(converted.mtime.getTime()).toBe(real.mtime.getTime());
  });
});
