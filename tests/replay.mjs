import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { observatory as O } from "../js/observatory/core.mjs";
import { definitions } from "../js/strategies/rules.mjs";
import {
  catalog,
  generate,
  provider,
  facts,
  question,
  explain,
  objectives,
  dayKey,
  daily,
  swing,
} from "../js/replay/market.mjs";
import { intent, fill, advance, clock } from "../js/replay/execution.mjs";
import {
  assess,
  coach,
  polarity,
  csvCell,
  weights,
} from "../js/replay/assessment.mjs";
import { restore, save, hash } from "../js/replay/store.mjs";
const context = { window: {} };
for (const file of [
  "indicators",
  "lessons",
  "academy-content",
  "expanded-content",
])
  runInNewContext(readFileSync("js/" + file + ".js", "utf8"), context);
const math = context.window.ATLAS_MATH;
const paths = new Set(),
  tasks = new Set(),
  linked = new Set();
const observe = (rows, n, s) => {
  const p = provider(rows, n),
    f = facts(p, s, definitions[s.strategy], math);
  return JSON.stringify([
    O.frames.map((tf) => p.frame(tf).at(-1)),
    f,
    coach(f, 0, 2),
  ]);
};
for (const s of catalog) {
  const rows = generate(s);
  assert.deepEqual(O.validate(rows), rows);
  assert.equal(hash(rows), hash(generate(s)));
  assert(context.window.ATLAS_DATA.lessons.some((l) => l.id === s.lesson));
  paths.add(hash(rows));
  linked.add(s.strategy);
  for (const [i, n] of s.points.entries()) {
    const prefix = rows.slice(0, n),
      attack = prefix.concat(
        rows.slice(n).map((b) => ({ ...b, h: 1e10, c: 1e9, v: 1e14 })),
      );
    assert(n >= s.start && n < rows.length);
    const ref = observe(prefix, n, s);
    assert.equal(observe(rows, n, s), ref);
    assert.equal(observe(attack, n, s), ref);
    const p = provider(attack, n),
      f = facts(p, s, definitions[s.strategy], math);
    assert(!f.missing);
    const explanation = explain(s, i, p, f);
    assert(
      objectives[s.level - 1] &&
        explanation.startsWith(question(s, i)) &&
        !/undefined|NaN|Infinity/.test(explanation),
    );
    if (f.tests[i] === null) {
      assert.equal(s.field, 9);
      assert.equal(f.rule.entry, "데이터 부족");
    } else assert.equal(typeof f.tests[i], "boolean");
    assert.equal(p.frame("60").at(-1).partial, true);
    assert(f.rule.end <= p.asOf);
    tasks.add([hash(prefix), question(s, i), s.strategy, i].join());
  }
}
assert.equal(paths.size, 102);
assert.equal(linked.size, 30);
assert(tasks.size >= 200);
console.log("Unique question + visible history + strategy:", tasks.size);
const sc = catalog[20],
  rows = generate(sc),
  n = sc.start;
for (const x of catalog.slice(21, 23)) {
  assert.deepEqual(generate(x).slice(0, n), rows.slice(0, n));
  assert.equal(observe(generate(x), n, x), observe(rows, n, sc));
}
const p = provider(rows, n),
  f = facts(p, sc, definitions[sc.strategy], math);
const d = {
  index: 0,
  trend: f.trend,
  drawings: [],
  answer: polarity(f.tests[0]),
  indicator: polarity(f.above),
  evidence: polarity(f.volume),
  counter: polarity(f.turn),
  rule: f.rule.entry,
  limit: "이탈 시 재검토",
  stop: 5,
  close: 10,
  target: 12,
  action: "관망",
};
assert.equal(
  Object.values(weights).reduce((a, b) => a + b),
  100,
);
assert.equal(assess(f, d, null, 0).score, 100);
assert.equal(assess(f, { ...d, counter: null }, null, 0).score, 90);
assert.equal(assess(f, d, null, 6), null);
assert.equal(assess(f, d, null, 2).score, 80);
assert.equal(
  assess(
    f,
    {
      ...d,
      drawings: [{ kind: "horizontal", points: [{ p: f.high * 1.002 }] }],
    },
    null,
    2,
  ).score,
  100,
);
assert.equal(
  assess(
    { ...f, turn: true },
    { ...d, trend: "판단 보류", counter: "예" },
    null,
    0,
  ).score,
  100,
);
assert.equal(assess(f, { ...d, note: "무관", pnl: 1e6 }, null, 1).score, 100);
assert.equal(csvCell(" =1+1"), '"\' =1+1"');
assert.equal(dayKey(Date.UTC(2026, 0, 1, 15)), "2026-01-02");
assert.equal(daily("2026-01-02"), daily("2026-01-02"));
const b = [1, 2, 4, 2, 1].map((h, t) => ({ h, t, end: t + 1 }));
assert(!swing(b.slice(0, 4)));
assert.equal(swing(b).confirmed, 5);
const plan = { qty: 2, fee: 10, slip: 20, stop: 95, target: 110 },
  pos = intent(plan, 100, 1);
const bar = { o: 100, l: 97, h: 105, c: 102, t: 1 };
const near = (x, y) => assert(Math.abs(x - y) < 1e-8, x + " != " + y);
const open = fill(pos, bar);
near(open.entry, 100.2);
near(open.mfe, 4.8);
near(open.mae, -3.2);
const exit = fill(open, { ...bar, t: 2, o: 104 }, true);
near(exit.sold, 103.792);
near(exit.cost, 0.407984);
near(exit.slippage, 0.816);
near(exit.pnl, 6.776016);
near(exit.r, 0.6776016);
near(fill(open, { ...bar, o: 90, l: 89 }).sold, 89.82);
near(fill(open, { ...bar, l: 90, h: 115 }).sold, 94.81);
near(fill(open, { ...bar, h: 115 }).sold, 109.78);
for (const v of [-1, NaN, Infinity])
  assert.throws(() => intent({ ...plan, fee: v }, 100, 1));
for (const v of [
  null,
  { ...bar, end: 2 },
  { ...bar, transformed: true },
  { ...bar, t: 0 },
])
  assert.throws(() => fill(pos, v));
const { fixture } = await import("./replay-fixture.mjs");
const valid = fixture(20);
const s = {
  ...valid.s,
  uid: "test",
  count: 1,
  overlay: "SMA",
  type: "일반",
  speed: 1,
  done: false,
  rev: 0,
  version: 1,
  mode: 1,
  id: 20,
  seed: sc.seed,
  name: "test",
  frames: ["1", "3", "5", "15"],
  n,
  max: n,
  start: n,
  points: sc.points,
  log: [],
  trades: [],
  hash: hash(rows),
  drawings: [],
};
advance(s, rows, rows.length);
assert.equal(s.n, n);
s.log.push(valid.d);
advance(s, rows, rows.length);
assert.equal(s.n, n + 120);
assert.equal(restore(s, null, math).length, rows.length);
assert.throws(() => restore({ ...s, hash: -1 }));
const storage = {
  getItem(k) {
    return this[k] ?? null;
  },
  setItem(k, v) {
    this[k] = v;
  },
};
save(s, storage);
const stale = { ...s };
save(s, storage);
assert.throws(() => save(stale, storage));
let calls = 0;
const c = clock(() => {
  calls++;
  return false;
});
c.start(100);
c.start(100);
await new Promise((ok) => setTimeout(ok, 50));
assert.equal(calls, 1);
assert(!c.running);
console.log(
  "PASS 102 paths, 204 checkpoints, 30 strategies, isolation, assessment, execution, session and clock",
);
if (process.argv.includes("--bench")) {
  const raw = O.synthetic(0, 123, 256);
  for (const count of [1000, 10000, 50000, 100000]) {
    const data = raw.slice(0, count);
    while (data.length < count)
      data.push({
        ...data.at(-1),
        t: Date.UTC(2025, 0, 6) + (data.length - raw.length) * 60000,
      });
    const times = [];
    for (let i = 0; i < 5; i++) {
      const start = performance.now(),
        p = provider(data, count);
      for (const tf of ["1", "5", "15", "60"])
        O.indicator("SMA", p.frame(tf), 20, math);
      times.push(performance.now() - start);
    }
    console.log(count, times.sort((x, y) => x - y)[2].toFixed(2), "ms");
  }
}
