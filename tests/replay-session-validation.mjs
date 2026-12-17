import assert from "node:assert/strict";
import { fixture, math } from "./replay-fixture.mjs";
import { restore, save, hash } from "../js/replay/store.mjs";
import { intent, advance } from "../js/replay/execution.mjs";
const { s, d, rows } = fixture();
s.log.push(d);
function verify(data) {
  return restore(JSON.parse(JSON.stringify(data)), null, math);
}
assert.equal(verify(s).length, rows.length);
for (const patch of [
  { def: null },
  { strategyVersion: 0 },
  { seed: 0 },
  { mode: 11 },
  { frames: [] },
  { done: true },
  { n: 1 },
  { pos: {} },
  { score: 88 },
  { sell: true },
  { log: [], n: s.n + 1, max: s.n + 1 },
])
  assert.throws(() => verify({ ...s, ...patch }), JSON.stringify(patch));
for (const patch of [
  { close: d.close + 1 },
  { at: d.at + 1 },
  { confidence: 101 },
  { metric: 5 },
  { qty: 0 },
  { fee: -1 },
  { slip: 999 },
  { grade: { ...d.grade, score: -1 } },
  { index: 1 },
  { f: { ...d.f, trend: "오류" } },
])
  assert.throws(() => verify({ ...s, log: [{ ...d, ...patch }] }));
const storage = {
  getItem(k) {
    return this[k] ?? null;
  },
  setItem(k, v) {
    this[k] = v;
  },
};
save(s, storage);
const stale = structuredClone(s);
save(s, storage);
assert.throws(() => save(stale, storage));
d.action = "가상 매수";
d.grade.score -= 5;
d.grade.checks.재검토 = false;
s.pos = intent(
  { qty: 1, stop: 1, target: 1000, fee: 2, slip: 1 },
  d.close,
  d.at,
);
advance(s, rows, s.n + 1);
verify(s);
s.sell = true;
s.sellAt = s.n;
advance(s, rows, s.n + 1);
verify(s);
for (const k of [
  "entered",
  "closed",
  "qty",
  "fee",
  "slip",
  "risk",
  "pnl",
  "sold",
  "entry",
  "r",
  "mfe",
  "mae",
  "slippage",
  "cost",
]) {
  const bad = structuredClone(s);
  bad.trades[0][k]++;
  assert.throws(() => verify(bad), k);
}
console.log("PASS session, timeline, settlement, grades and conflicts");
