import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { catalog, generate, provider, facts } from "../js/replay/market.mjs";
import { hash } from "../js/replay/store.mjs";
import { definitions, validateDefinition } from "../js/strategies/rules.mjs";
import { assess } from "../js/replay/assessment.mjs";
const context = { window: {} };
runInNewContext(readFileSync("js/indicators.js", "utf8"), context);
export const math = context.window.ATLAS_MATH;
export function fixture(id = 20) {
  const sc = catalog[id],
    rows = generate(sc),
    n = sc.start;
  const s = {
    uid: "fixture",
    count: 1,
    layout: "단일",
    overlay: "SMA",
    type: "일반",
    speed: 1,
    done: false,
    rev: 0,
    version: 1,
    mode: 1,
    id,
    seed: sc.seed,
    name: "test",
    frames: ["15", "60", "5", "D"],
    n,
    max: n,
    start: n,
    points: sc.points.slice(),
    log: [],
    trades: [],
    hash: hash(rows),
    drawings: [],
    def: validateDefinition({ ...definitions[sc.strategy], name: "test" }),
    strategy: sc.strategy,
    strategyVersion: 1,
    created: 1,
    hints: 0,
    retry: false,
    daily: null,
    custom: false,
  };
  const p = provider(rows, n);
  const d = {
    index: 0,
    n,
    at: p.asOf,
    close: rows[n - 1].c,
    qty: 1,
    fee: 2,
    slip: 1,
    stop: 1,
    target: 1000,
    confidence: 50,
    metric: "SMA20",
    action: "관망",
    note: "",
    condition: "",
    drawings: [],
    f: facts(p, sc, s.def, math),
    frames: s.frames.slice(),
    overlay: s.overlay,
    answer: "예",
  };
  d.grade = assess(d.f, d, null, s.mode);
  return { s, rows, d };
}
