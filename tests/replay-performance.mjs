import assert from "node:assert/strict";
import * as M from "../js/replay/market.mjs";
import { observatory as O } from "../js/observatory/core.mjs";
import { math } from "./replay-fixture.mjs";
const rows = O.synthetic(3, 12, 10),
  stream = M.stream(rows);
for (const n of [389, 390, 391, 393, 400, 1580, 1581, 123, 124]) {
  const current = stream(n),
    ref = M.provider(rows, n);
  for (const tf of O.frames) {
    assert.deepEqual(current.frame(tf), ref.frame(tf));
    for (const name of ["SMA", "EMA", "WMA"])
      assert.deepEqual(
        current.series(tf, name),
        Array.from(O.indicator(name, ref.frame(tf), 20, math)),
      );
  }
}
console.log("PASS incremental bars and overlays");
const old = stream(300);
const xs = old.series("1", "SMA").slice();
stream(410).series("1", "SMA");
assert.deepEqual(old.series("1", "SMA"), xs);
assert.equal(old.frame("1").length, 300);
if (process.argv.includes("--bench")) {
  const data = O.synthetic(0, 123, 256);
  while (data.length < 100000)
    data.push({
      ...data.at(-1),
      t: Date.UTC(2025, 0, 6) + (data.length - 99840) * 60000,
    });
  for (const n of [1000, 10000, 50000, 100000]) {
    const times = [[], []],
      step = M.stream(data);
    const frames = ["1", "5", "15", "60"];
    for (const tf of frames) step(n - 5).series(tf, "SMA");
    for (let i = n - 4; i <= n; i++) {
      const t0 = performance.now(),
        full = M.provider(data, i);
      const baseline = frames.map((tf) =>
        O.indicator("SMA", full.frame(tf), 20, math),
      );
      const t1 = performance.now(),
        inc = step(i);
      const updated = frames.map((tf) => inc.series(tf, "SMA"));
      const t2 = performance.now();
      times[0].push(t1 - t0);
      times[1].push(t2 - t1);
      for (let j = 0; j < 4; j++)
        assert.deepEqual(Array.from(baseline[j]), updated[j]);
    }
    console.log(n, ...times.map((a) => a.sort((a, b) => a - b)[2].toFixed(2)));
  }
}
