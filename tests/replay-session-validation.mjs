import assert from "node:assert/strict";
import { fixture, math } from "./replay-fixture.mjs";
import { restore, save, seal, drawingStamp } from "../js/replay/store.mjs";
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

// Record property order is immaterial. Array order, every value and every key matter.
const reordered = structuredClone(s);
reordered.trades[0] = Object.fromEntries(
  Object.entries(reordered.trades[0]).reverse(),
);
verify(reordered);
reordered.trades[0].pnl += 1;
assert.throws(() => verify(reordered));

console.log(
  "PASS session, timeline, settlement, grades, conflicts and record key order",
);

import { definitions } from "../js/strategies/rules.mjs";
import { catalog, stream, facts } from "../js/replay/market.mjs";
import { record, assess, mean } from "../js/replay/assessment.mjs";
let settled = 0;
for (const sc of catalog) {
  const { s, rows, d } = fixture(sc.id),
    at = stream(rows);
  record(s, "start");
  for (const [index, n] of s.points.entries()) {
    advance(s, rows, n);
    assert.equal(n, s.n);
    const p = at(n),
      close = rows[n - 1].c;
    const snap = {
      ...d,
      index,
      n,
      close,
      at: p.asOf,
      f: facts(p, sc, s.def, math),
      action:
        s.def.side === "short" ? "관망" : s.pos ? "가상 청산" : "가상 매수",
    };
    snap.drawingStamp = drawingStamp(s, rows, n, snap.drawings);
    snap.grade = assess(snap.f, snap, s.log.at(-1), s.mode);
    s.log.push(snap);
    record(s, "submit");
    if (snap.action === "가상 매수")
      s.pos = intent(
        { qty: 1, stop: 1, target: 1000, slip: 1, fee: 2 },
        close,
        p.asOf,
        s.def.side,
      );
    if (snap.action === "가상 청산") s.sell = true;
  }
  record(s, "reveal");
  advance(s, rows, rows.length);
  s.done = true;
  record(s, "complete");
  s.score = mean(s.log.map((d) => d.grade.score));
  seal(s, rows);
  assert.equal(
    restore(JSON.parse(JSON.stringify(s)), null, math).length,
    rows.length,
  );
  settled += s.trades.length;
}
assert.equal(
  settled,
  catalog.filter((sc) => definitions[sc.strategy].side === "long").length,
);
console.log(
  "PASS completed session round trips",
  catalog.length,
  "settlements",
  settled,
);
