import { observatory as O } from "../observatory/core.mjs";
import { definitions, evaluateDefinition } from "../strategies/rules.mjs";
import { byId } from "../strategies/catalog.mjs";

export const fields = [
  "추세",
  "지지·저항",
  "돌파",
  "눌림목",
  "캔들",
  "지표",
  "시장 국면",
  "다중 시간봉",
  "위험관리",
  "종합 전략",
];
export const modes = [
  "가이드",
  "블라인드",
  "작도",
  "지표",
  "전략",
  "종합 판단",
  "자유 실습",
];
export const levels = [
  "Observer",
  "Analyst",
  "Technician",
  "Strategist",
  "Master Analyst",
];
const regimes = [0, 5, 8, 6, 13, 17, 15, 7, 18, 12];
const studies = [
  "완만한 매수 유입",
  "거래 위축",
  "저점 재시험",
  "장중 급락",
  "반등 소진",
  "가격 압축",
  "거래량 급증",
  "매물 소화",
  "양방향 충격",
  "고변동 반전",
];
export const strategies = Object.keys(definitions).filter(
  (id) => definitions[id].frame === "15",
);
const pools = [
  [0, 1, 2, 3, 4],
  [11, 14, 19, 20, 23],
  [5, 6, 7, 8, 9],
  [10, 11, 12, 13, 14],
  [20, 21, 22, 23, 24],
  [15, 16, 17, 18, 19],
  [2, 3, 7, 16, 28],
  [1, 4, 10, 18, 27],
  [25, 26, 27, 28, 29],
  [6, 12, 15, 22, 29],
];
export const catalog = Array.from({ length: 102 }, (_, id) => {
  const field = id === 100 ? 0 : id === 101 ? 8 : Math.floor(id / 10),
    variant = id >= 100 ? 9 : id % 10,
    twin = field === 2 && variant < 3;
  const strategy = strategies[pools[field][twin ? 0 : Math.floor(variant / 2)]];
  const start = 6 * 390 + 90;
  return {
    id,
    version: 1,
    field,
    variant,
    twin,
    level: twin ? 2 : 1 + Math.floor(variant / 2),
    seed: 260000 + (twin ? 20 : id),
    regime: id === 100 ? 1 : id === 101 ? 19 : regimes[field],
    study:
      id === 100
        ? "하락 추세 속 반등"
        : id === 101
          ? "갭 하락 후 유동성 위축"
          : studies[variant],
    strategy,
    lesson: byId(strategy).lessonIds[0],
    start,
    points: [start, start + 120],
    window: id >= 100 ? 25 : twin ? 10 : 6 + variant * 2,
  };
});
export function generate(s) {
  const rows = O.synthetic(s.regime, s.seed, 8),
    start = s.start;
  let price = rows[start - 91].c;
  for (let i = start - 90; i < rows.length; i++) {
    const b = rows[i],
      x = i - start,
      k = s.twin && x < 0 ? 0 : s.variant;
    const wave = Math.sin(x / 17),
      noise = b.c - b.o;
    const shift = [
      0.018,
      -0.006,
      x % 90 < 45 && x >= 0 ? -0.045 : 0.032,
      x >= 0 && x < 13 ? -0.36 : 0.009,
      x < 35 ? 0.032 : -0.023,
      0.004 * wave,
      0.041 * wave,
      x < 0 ? -0.025 : 0.025,
      Math.sign(Math.sin(x / 9)) * 0.11,
      -0.07 * wave,
    ][k];
    const branch =
      s.id === 100
        ? x < 20
          ? 0.052
          : -0.038
        : s.id === 101
          ? x < 0
            ? -0.075
            : 0.018
          : s.twin && x >= 0
            ? [0.044, -0.066, 0][k]
            : shift;
    const gap =
      i % 390 === 0 ? [0, -0.3, 0.6, -1, 1, 0, 0.4, -0.7, 1.6, -1.8][k] : 0;
    const o = price + gap,
      c = Math.max(
        3,
        o + branch + noise * (k === 5 ? 0.18 : k >= 8 ? 1.9 : 0.8),
      );
    Object.assign(b, {
      o,
      c,
      h: Math.max(o, c) + b.h - Math.max(b.o, b.c),
      l: Math.min(o, c) - (Math.min(b.o, b.c) - b.l),
      v: Math.round(
        b.v *
          (s.id === 101 ? 0.2 : 1) *
          [1, 0.35, 1.4, 3, 0.7, 0.6, 4, 1.2, 2, 2.5][k],
      ),
    });
    price = c;
  }
  return rows;
}
export const dayKey = (now = Date.now()) =>
  new Date(now + 32400000).toISOString().slice(0, 10);
export const daily = (day) =>
  catalog[(Date.parse(day) / 86400000 + 26) % catalog.length];
export function provider(rows, count) {
  if (!Number.isInteger(count) || count < 1 || count > rows.length)
    throw Error("시점 오류");
  const raw = rows.slice(0, count),
    asOf = raw.at(-1).t + 60000,
    cache = new Map();
  return {
    raw,
    asOf,
    frame(tf) {
      if (!cache.has(tf)) cache.set(tf, O.aggregate(raw, tf, asOf));
      return cache.get(tf);
    },
  };
}
export const stateText = (v) =>
  v === true ? "충족" : v === false ? "미충족" : "데이터 부족";
export function ruleAt(p, def, math) {
  if (!def) return { entry: "평가 불가", reason: "OHLCV 규칙 없음" };
  const bars = p.frame(def.frame);
  const i = bars.length - 1 - Number(bars.at(-1).partial);
  if (i < 0) return { entry: "데이터 부족", reason: "확정 봉 없음" };
  const out = evaluateDefinition(def, bars, i, math);
  return {
    end: bars[i].end,
    ...Object.fromEntries(
      ["entry", "exit", "invalidation", "risk"].map((k) => [
        k,
        out[k] ? stateText(out[k].result) : "미설정",
      ]),
    ),
  };
}
export function swing(b) {
  for (let i = b.length - 3; i >= 2; i--) {
    const w = b.slice(i - 2, i + 3);
    if (
      w.every((x) => !x.partial) &&
      w.every((x) => x === b[i] || x.h < b[i].h)
    )
      return { t: b[i].t, confirmed: b[i + 2].end, h: b[i].h };
  }
}
export function facts(p, s, def, math) {
  const b = p.frame("15").filter((x) => !x.partial),
    last = b.at(-1);
  const rule = ruleAt(p, def, math);
  if (b.length < 26) return { rule, missing: true };
  const w = b.slice(-s.window),
    prior = b.slice(-s.window - 1, -1);
  const high = Math.max(...prior.map((x) => x.h)),
    low = Math.min(...prior.map((x) => x.l));
  const sma = O.indicator("SMA", b, 20, math).at(-1),
    rsi = O.indicator("RSI", b, 14, math).at(-1);
  const change = last.c / prior[0].c - 1;
  const trend = change > 0.004 ? "상승" : change < -0.004 ? "하락" : "횡보";
  const upper = p
    .frame("60")
    .filter((x) => !x.partial)
    .at(-1);
  const volume = w.some((x) => x.v == null)
    ? null
    : last.v > w.reduce((n, x) => n + x.v, 0) / w.length;
  const tests = [
    [last.c > prior[0].c, last.c > sma],
    [last.l <= low, last.h >= high],
    [last.c > high, last.c < low],
    [last.l < sma, last.c > sma],
    [
      last.c > last.o,
      last.h - Math.max(last.o, last.c) > Math.abs(last.c - last.o),
    ],
    [rsi == null ? null : rsi >= 50, volume],
    [last.h - last.l > (high - low) / s.window, Math.abs(change) > 0.004],
    [upper ? upper.c > upper.o : null, p.frame("60").at(-1).partial],
    [last.o < prior.at(-1).c, low < last.c * 0.99],
    [
      rule.entry === "데이터 부족" ? null : rule.entry === "충족",
      rule.risk === "미설정" || rule.risk === "데이터 부족"
        ? null
        : rule.risk === "충족",
    ],
  ];
  return {
    rule,
    high,
    low,
    sma,
    rsi,
    volume,
    trend,
    change,
    last,
    upper,
    pivot: swing(b),
    tests: tests[s.field],
    above: last.c > sma,
    turn: Math.sign(change) !== Math.sign(last.c - sma),
  };
}
export const prompts = [
  ["N봉 전보다 종가 상승", "종가가 SMA20 초과"],
  ["직전 N봉 최저가 이하로 저가 도달", "직전 N봉 최고가 이상으로 고가 도달"],
  ["직전 N봉 최고가를 종가로 돌파", "직전 N봉 최저가를 종가로 하향 이탈"],
  ["저가가 SMA20 미만", "종가가 SMA20 초과"],
  ["양봉", "윗꼬리가 몸통보다 김"],
  ["RSI14가 50 이상", "거래량이 현재 포함 N봉 평균 초과"],
  [
    "고저 폭이 직전 N봉 전체 가격 폭의 1/N 초과",
    "N봉 종가 변화율 절댓값이 0.4% 초과",
  ],
  ["마지막 확정 60분봉이 양봉", "현재 60분봉 미확정"],
  ["시가가 직전 종가 미만", "직전 N봉 저점이 현재 종가보다 1% 넘게 낮음"],
  ["진입 규칙 충족", "위험 규칙 충족"],
];
export const question = (s, i) => prompts[s.field][i].replaceAll("N", s.window);

// Each stream belongs to one immutable source. Snapshots use copy-on-append:
// retaining an old provider must never reveal a later frame or indicator.
export function stream(rows) {
  let prior = null;
  return (count) => {
    if (!Number.isInteger(count) || count < 1 || count > rows.length)
      throw Error("시점 오류");
    if (prior?.count === count) return prior.view;
    const previous = prior && prior.count < count ? prior.states : null;
    const asOf = rows[count - 1].t + 60000,
      raw = rows.slice(0, count);
    const states = new Map();
    // Hold only materialized values, never a chain of old provider closures.

    function frame(tf) {
      if (states.has(tf)) return states.get(tf).bars;
      const old = previous?.get(tf);
      const delta = O.aggregate(old ? raw.slice(old.count) : raw, tf, asOf);
      let bars = delta,
        stable = 0;
      if (old) {
        const last = old.bars.at(-1),
          first = delta[0];
        stable = old.bars.length;
        if (first.t === last.t) {
          stable--;
          first.o = last.o;
          first.h = Math.max(first.h, last.h);
          first.l = Math.min(first.l, last.l);
          first.v =
            last.v === null || first.v === null ? null : last.v + first.v;
          first.observations += last.observations;
          first.partial =
            first.end > asOf || first.observations !== first.expected;
        }
        bars = old.bars.slice(0, stable).concat(delta);
      }
      states.set(tf, { count, bars, stable, series: new Map() });
      return bars;
    }
    function series(tf, name) {
      const bars = frame(tf),
        state = states.get(tf);
      if (state.series.has(name)) return state.series.get(name).values;
      if (!["SMA", "EMA", "WMA"].includes(name)) throw Error("지표 미지원");
      const old = previous?.get(tf)?.series.get(name);
      const from = old ? state.stable : 0,
        values = old ? old.values.slice(0, from) : [];
      // Carry the unrounded rolling sum across a partial-bar replacement.
      const sums = old ? old.sums.slice(0, from) : [];
      let sum = sums.at(-1) ?? 0;
      for (let i = from; i < bars.length; i++) {
        sum += bars[i].c;
        if (i >= 20) sum -= bars[i - 20].c;
        sums.push(sum);
        if (i < 19) values.push(null);
        else if (name === "EMA" && i >= 20)
          values.push((2 / 21) * bars[i].c + (1 - 2 / 21) * values[i - 1]);
        else if (name === "WMA") {
          let weighted = 0;
          for (let j = 0; j < 20; j++) weighted += bars[i - 19 + j].c * (j + 1);
          values.push(weighted / 210);
        } else values.push(sum / 20);
      }
      state.series.set(name, { values, sums });
      return values;
    }
    const view = { raw, asOf, frame, series };
    prior = { count, states, view };
    return view;
  };
}

export const objectives = [
  "질문에 필요한 사실 한 가지를 표에서 먼저 찾으세요.",
  "SMA20과 RSI14를 비교하고 추세와 일치하는지 판단하세요.",
  "직전 고점과 저점을 작도하고 장중 이탈과 종가 돌파를 구분하세요.",
  "확정 60분봉과 15분봉의 방향이 다를 때 어느 근거를 우선할지 기록하세요.",
  "시장 구조와 전략의 충돌을 검토하고 관망 또는 무효화 기준을 위험 계획에 기록하세요.",
];
// Explanation is generated only in review from decision-time observations.
export function explain(sc, index, p, f) {
  const bars = p.frame("15").filter((b) => !b.partial),
    b = bars.at(-1),
    n = sc.window;
  const prior = bars.at(-2),
    delta = b.c - bars.at(-n - 1).c;
  const pairs = [
    [
      [delta, 0],
      [b.c, f.sma],
    ],
    [
      [b.l, f.low],
      [b.h, f.high],
    ],
    [
      [b.c, f.high],
      [b.c, f.low],
    ],
    [
      [b.l, f.sma],
      [b.c, f.sma],
    ],
    [
      [b.c, b.o],
      [b.h - Math.max(b.o, b.c), Math.abs(b.o - b.c)],
    ],
    [
      [f.rsi, 50],
      [b.v, bars.slice(-n).reduce((sum, x) => sum + x.v, 0) / n],
    ],
    [
      [b.h - b.l, (f.high - f.low) / n],
      [Math.abs(f.change) * 100, 0.4],
    ],
    [
      [f.upper?.c, f.upper?.o],
      [p.frame("60").at(-1).partial ? "미확정" : "확정"],
    ],
    [
      [b.o, prior.c],
      [f.low, b.c * 0.99],
    ],
    [[f.rule.entry], [f.rule.risk ?? "미설정"]],
  ];
  return (
    question(sc, index) +
    " · " +
    pairs[sc.field][index]
      .map((x) =>
        typeof x === "number" ? Number(x.toPrecision(8)) : (x ?? "자료 부족"),
      )
      .join(" / ") +
    " (판단 당시, 비교는 반올림 전 기준)"
  );
}
