import assert from "node:assert/strict";
import { intent, fill } from "../js/replay/execution.mjs";
const plan = { stop: 95, target: 110, fee: 10, slip: 20, qty: 2 };
assert.throws(() => intent(plan, 100, 1, "short"));
const p = intent(plan, 100, 1, "long");
const bar = { t: 1, o: 100, l: 99, h: 103, c: 102 };
const held = fill(p, bar);
assert.equal(held.entered, 1);
assert.equal(fill(held, { ...bar, t: 2, l: 90, h: 112 }).sold, 95 * 0.998);
assert.equal(fill(held, { ...bar, t: 2, o: 90, l: 88 }).sold, 90 * 0.998);
const exit = fill(held, { ...bar, t: 2, o: 102 }, true);
assert(
  Math.abs(exit.r - (2 * (102 * 0.998 * 0.999 - 100 * 1.002 * 1.001)) / 10) <
    1e-10,
);
console.log("PASS direction, gap, stop precedence, R");
