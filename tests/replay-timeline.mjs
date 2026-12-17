import assert from "node:assert/strict";
import { fixture, math } from "./replay-fixture.mjs";
import { catalog, provider, facts } from "../js/replay/market.mjs";
import * as E from "../js/replay/execution.mjs";
import { restore, drawingStamp } from "../js/replay/store.mjs";
import { assess, mean } from "../js/replay/assessment.mjs";
function scenario(legacy = false, action = "유지") {
  const { s, rows, d } = fixture();
  if (!legacy) Object.assign(s, { timelineVersion: 1, timeline: [] });
  for (const [index, n] of s.points.entries()) {
    E.advance(s, rows, n);
    const p = provider(rows, n);
    const snap = {
      ...d,
      n,
      index,
      action: index ? action : "가상 매수",
      close: rows[n - 1].c,
      at: p.asOf,
      f: facts(p, catalog[s.id], s.def, math),
    };
    snap.drawingStamp = drawingStamp(s, rows, n, []);
    snap.grade = assess(snap.f, snap, s.log.at(-1), s.mode);
    if (legacy) {
      if (!index)
        s.pos = E.intent(
          { qty: 1, stop: 1, target: 1000, fee: 2, slip: 1 },
          snap.close,
          snap.at,
        );
    } else E.decide(s, snap, rows.length);
    s.log.push(snap);
  }
  return { s, rows };
}
function check(s) {
  const copy = JSON.parse(JSON.stringify(s));
  restore(copy, null, math);
  return copy;
}
const legacy = scenario(true);
legacy.s.sell = true;
legacy.s.sellAt = legacy.s.n;
const pending = structuredClone(legacy.s);
E.advance(legacy.s, legacy.rows, legacy.s.n + 1);
const filled = structuredClone(legacy.s);
E.advance(legacy.s, legacy.rows, legacy.rows.length);
legacy.s.done = true;
legacy.s.score = mean(legacy.s.log.map((d) => d.grade.score));
const failures = [];
for (const [phase, state] of Object.entries({
  pending,
  filled,
  complete: legacy.s,
})) {
  try {
    check(state);
  } catch (e) {
    failures.push([phase, e.message]);
  }
}
assert.deepEqual(failures, []);
for (const [action, delay] of [
  ["유지", 0],
  ["유지", 3],
  ["가상 청산", 0],
]) {
  const { s, rows } = scenario(false, action);
  if (action === "유지") {
    E.advance(s, rows, s.n + delay);
    E.reserveExit(s, rows.length);
    assert.throws(() => E.reserveExit(s, rows.length));
  }
  check(s);
  assert.equal(s.log[1].action, action);
  if (!delay && action === "유지")
    assert.deepEqual(check(pending).timeline, s.timeline);
  const n = s.n;
  E.advance(s, rows, n + 1);
  assert.equal(s.trades[0].closed, rows[n].t);
  check(s);
  assert.throws(() => E.reserveExit(s, rows.length));
  for (const corrupt of [
    (x) => delete x.timeline,
    (x) => x.timelineVersion++,
    (x) => x.timeline.reverse(),
    (x) => x.timeline.splice(1, 1),
    (x) => x.timeline.push(x.timeline.at(-2)),
    (x) => x.timeline.at(-1).n++,
    (x) => (x.sellAt = n + 1),
    (x) => (x.trades[0].closed = rows[n + 1].t),
    ...["sold", "pnl", "r", "risk", "cost", "slippage"].map(
      (k) => (x) => x.trades[0][k]++,
    ),
  ]) {
    const bad = structuredClone(s);
    corrupt(bad);
    assert.throws(() => check(bad));
  }
  E.advance(s, rows, rows.length);
  E.complete(s);
  s.score = mean(s.log.map((d) => d.grade.score));
  check(s);
}
assert.throws(() => check({ ...pending, sellAt: pending.n - 1 }));
assert.throws(() => check({ ...pending, sellAt: undefined }));
assert.throws(() => E.reserveExit({ pos: { at: 1 }, n: 1 }, 3));
console.log(
  "PASS legacy pending, filled, complete, manual, direct, timeline and settlement integrity",
);

const { exposedHere, markViewed } = await import("../js/replay/store.mjs");
const { scored } = await import("../js/replay/assessment.mjs");
const copy = { ...legacy.s, imported: true, mode: 6 };
const storage = {
  getItem(k) {
    return this[k] ?? null;
  },
  setItem(k, v) {
    this[k] = v;
  },
};
assert(scored(legacy.s));
assert(!scored(copy));
assert(!exposedHere(20, 1, null, storage));
markViewed(copy, assert.fail, storage);
for (const id of [20, 21, 22]) assert(exposedHere(id, 1, null, storage));
assert(!exposedHere(20, 2, null, storage));
assert(!exposedHere(23, 1, null, storage));
assert.equal(
  Object.keys(storage).filter((k) => k.startsWith("chart-atlas.replay-view."))
    .length,
  1,
);
const held = E.fill(
  E.intent({ qty: 1, fee: 2, slip: 1, target: 110, stop: 95 }, 100, 1),
  { t: 1, o: 100, l: 98, h: 101, c: 100 },
);
for (const [o, l, h, reason] of [
  [100, 94, 101, "손절"],
  [100, 99, 111, "목표"],
  [90, 89, 101, "갭 청산"],
  [112, 99, 113, "갭 청산"],
  [100, 94, 111, "동시 도달 · 손절 우선"],
]) {
  const state = {
    n: 1,
    max: 1,
    points: [],
    pos: held,
    trades: [],
    timeline: [],
  };
  E.advance(state, [null, { t: 2, o, l, h, c: 100 }], 2);
  assert.equal(state.timeline[0].reason, reason);
  assert.equal(state.timeline[0].price, state.trades[0].sold);
}
console.log(
  "PASS imported views, official score isolation, stop, target and gap events",
);
