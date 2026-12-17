import { catalog, generate, modes, daily, facts, provider } from "./market.mjs";
import { assess, mean, observation, wasExposed } from "./assessment.mjs";
import { advance, decide, reserveExit, complete } from "./execution.mjs";
import { definitions, validateDefinition } from "../strategies/rules.mjs";
import { validateDrawings } from "../observatory/drawings.mjs";
import { observatory as O } from "../observatory/core.mjs";
const prefix = "chart-atlas.replay.1.";
// Non-cryptographic integrity check. Imported copies are always practice.
export function hash(data) {
  let h = 2166136261;
  for (const c of JSON.stringify(data))
    h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
export function save(s, storage = localStorage) {
  const key = prefix + s.uid,
    old = storage.getItem(key);
  if (old !== null) {
    const { data, check } = JSON.parse(old);
    if (hash(data) !== check || data.rev !== s.rev || data.done)
      throw Error("다른 탭 변경 또는 손상 · 원본 보존");
  } else if (s.rev) throw Error("기록을 찾지 못했습니다.");
  const next = { ...s, rev: s.rev + 1, updated: Date.now() };
  const encoded = JSON.stringify({ data: next, check: hash(next) });
  storage.setItem(key, encoded);
  if (storage.getItem(key) !== encoded)
    throw Error("저장 확인 실패 · 다른 탭을 확인하세요");
  Object.assign(s, next);
}
const verified = new Map();
export function historyList(storage = localStorage) {
  return Object.keys(storage)
    .filter((x) => x.startsWith(prefix))
    .map((key) => {
      try {
        const encoded = storage.getItem(key);
        const { data, check } = JSON.parse(encoded);
        if (
          hash(data) !== check ||
          key !== prefix + data.uid ||
          data.version !== 1 ||
          !catalog[data.id] ||
          !Array.isArray(data.log)
        )
          throw Error();
        header(data);
        if (
          data.done &&
          !data.custom &&
          !data.imported &&
          verified.get(key) !== encoded
        ) {
          restore(data);
          if (verified.size >= 128)
            verified.delete(verified.keys().next().value);
          verified.set(key, encoded);
        }
        return data;
      } catch (e) {
        return { bad: key, reason: e.message };
      }
    })
    .sort((a, b) => b.updated - a.updated);
}
const invalid = (reason) => {
  throw Error(
    reason + " · 원본 보존. 기록에서 원본 또는 세션 JSON을 저장하세요.",
  );
};
function requireValid(condition, reason) {
  if (!condition) invalid(reason);
}
const integer = (n, min, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
const validFrames = (a) =>
  Array.isArray(a) && a.length === 4 && a.every((tf) => O.frames.includes(tf));
const overlay = (v) => ["SMA", "EMA", "WMA"].includes(v);
// Checksums protect the serialized record. Recomputed records may have a
// different property insertion order, particularly after import.
function canonical(value) {
  return JSON.stringify(value, (_, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(
          Object.keys(v)
            .sort()
            .map((k) => [k, v[k]]),
        )
      : v,
  );
}
const same = (a, b) => canonical(a) === canonical(b);
export function drawingStamp(s, rows, n, items) {
  return hash([
    "atlas.replay.drawings",
    s.uid,
    s.id,
    s.version,
    s.hash,
    n,
    rows[n - 1].t,
    items,
  ]);
}
export function seal(s, rows) {
  s.drawingVersion = 1;
  s.drawingStamp = drawingStamp(s, rows, s.n, s.drawings);
}
function checkedDrawings(s, rows, obj) {
  const list = validateDrawings(obj.drawings);
  for (const item of list)
    for (const a of item.points)
      requireValid(
        a.t >= rows[0].t && a.t <= rows[obj.n - 1].t,
        "공개 범위 밖 작도",
      );
  if (s.drawingVersion != null || obj.drawingStamp != null)
    requireValid(
      obj.drawingStamp === drawingStamp(s, rows, obj.n, obj.drawings),
      "작도 출처 또는 시점 불일치",
    );
  return list;
}
function header(s) {
  const sc = catalog[s.id];
  requireValid(
    s.version === 1 &&
      integer(s.id, 0) &&
      sc &&
      s.seed === sc.seed &&
      typeof s.uid === "string" &&
      /^[\w-]{1,80}$/.test(s.uid) &&
      integer(s.rev, 0) &&
      integer(s.created, 1) &&
      (!s.rev || integer(s.updated, 1)),
    "세션 버전 또는 식별자 오류",
  );
  requireValid(
    integer(s.mode, 0, modes.length - 1) &&
      typeof s.custom === "boolean" &&
      typeof s.retry === "boolean" &&
      typeof s.done === "boolean" &&
      integer(s.hints, 0) &&
      (!s.custom || s.mode === 6) &&
      [undefined, false, true].includes(s.imported) &&
      (!s.imported || s.mode === 6) &&
      (!s.daily ||
        (/^\d{4}-\d\d-\d\d$/.test(s.daily) && daily(s.daily)?.id === s.id)),
    "훈련 모드·일일 기록 오류",
  );
  requireValid(
    (s.strategy === null || typeof s.strategy === "string") &&
      [null, undefined, true, false].includes(s.sell) &&
      (!s.events || s.drawingVersion === 1),
    "필수 형식 오류",
  );
  requireValid(
    [undefined, 1].includes(s.drawingVersion) &&
      validFrames(s.frames) &&
      overlay(s.overlay) &&
      ["일반", "Heikin-Ashi"].includes(s.type) &&
      [0.5, 1, 2, 4, 10].includes(s.speed) &&
      [1, 2, 3, 4].includes(s.count) &&
      ["단일", "좌우", "상하", "3분할", "4분할"].includes(s.layout),
    "차트 설정 오류",
  );
  requireValid(
    Array.isArray(s.points) &&
      s.points.length === 2 &&
      s.points[0] === s.start &&
      s.points[1] > s.start &&
      (s.custom || same(s.points, sc.points)) &&
      Array.isArray(s.log) &&
      s.log.length <= 2 &&
      Array.isArray(s.trades) &&
      s.trades.length <= 2,
    "판단 지점 또는 이력 오류",
  );
  requireValid(
    typeof s.name === "string" &&
      s.name.length > 0 &&
      integer(s.strategyVersion, 1) &&
      s.def?.schemaVersion === 1 &&
      ["15", "D"].includes(s.def.frame) &&
      ["long", "short"].includes(s.def.side),
    "전략 정의 누락 또는 버전 오류",
  );
  const def = validateDefinition(s.def);
  if (s.strategy !== null) {
    requireValid(
      Object.hasOwn(definitions, s.strategy) &&
        same(
          def,
          validateDefinition({ ...definitions[s.strategy], name: def.name }),
        ),
      "전략 정의 불일치",
    );
  }
  if (s.events != null)
    requireValid(
      Array.isArray(s.events) &&
        s.events.every(
          (e) =>
            e?.id === s.id &&
            e.version === s.version &&
            integer(e.at, 1) &&
            integer(e.n, 1, s.max) &&
            [
              "start",
              "hint",
              "strategy",
              "guide",
              "submit",
              "reveal",
              "interrupt",
              "complete",
            ].includes(e.kind),
        ),
      "노출 기록 오류",
    );
  return def;
}
const choices = ["선택", "예", "아니요", "자료 부족"];
function decisionFields(s, d, rows, draft) {
  requireValid(
    d &&
      integer(d.index, 0, 1) &&
      d.n === s.points[d.index] &&
      d.n <= s.n &&
      d.at === rows[d.n - 1].t + 60000 &&
      d.close === rows[d.n - 1].c,
    "판단 가격 또는 시각 오류",
  );
  requireValid(
    ["관망", "유지", "가상 매수", "가상 청산"].includes(d.action) &&
      ["SMA20", "RSI14"].includes(d.metric) &&
      typeof d.note === "string" &&
      d.note.length <= 500 &&
      typeof d.condition === "string" &&
      d.condition.length <= 500,
    "판단 형식 오류",
  );
  for (const [key, allowed] of Object.entries({
    answer: choices,
    indicator: choices,
    evidence: choices,
    counter: choices,
    revise: choices,
    trend: ["선택", "상승", "하락", "횡보", "전환 후보", "판단 보류"],
    rule: ["선택", "충족", "미충족", "데이터 부족", "평가 불가"],
    limit: ["미설정", "이탈 시 재검토", "조건 무시"],
  }))
    requireValid(
      d[key] === undefined || allowed.includes(d[key]),
      "선택지 오류",
    );
  requireValid(
    d.anchor == null || integer(d.anchor, rows[0].t, rows[d.n - 1].t),
    "근거 시각 오류",
  );
  requireValid(
    [d.qty, d.fee, d.slip, d.stop, d.target, d.confidence].every(
      Number.isFinite,
    ),
    "숫자 입력 오류",
  );
  if (draft) return;
  requireValid(
    integer(d.qty, 1, 1e6) &&
      d.fee >= 0 &&
      d.fee <= 500 &&
      d.slip >= 0 &&
      d.slip <= 500 &&
      integer(d.confidence, 0, 100) &&
      d.stop > 0 &&
      d.target > 0 &&
      d.target <= 1e12 &&
      validFrames(d.frames) &&
      overlay(d.overlay) &&
      (s.mode === 6 || choices.slice(1).includes(d.answer)),
    "판단 수치 또는 항목 범위 오류",
  );
}
function verifyLedger(s, rows) {
  const sim = {
    n: 1,
    max: 1,
    points: [],
    log: [],
    def: s.def,
    trades: [],
    pos: null,
    sell: false,
    timeline: [],
  };
  // Previous saves kept only the last manual reservation. Each earlier
  // reservation is recoverable from the next original bar's opening time.
  const exits = s.trades
    .filter((t) => t?.reason === "예약 청산")
    .map((t) => rows.findIndex((b) => b.t === t.closed));
  if (s.sell) exits.push(s.n);
  requireValid(new Set(exits).size === exits.length, "중복 청산 예약");
  const orders = new Map(s.log.map((d) => [d.n, d]));
  for (const n of [...new Set([...orders.keys(), ...exits, s.n])].sort(
    (a, b) => a - b,
  )) {
    requireValid(integer(n, 1, s.n), "청산 시점 오류");
    advance(sim, rows, n);
    const d = orders.get(n);
    if (d) {
      decide(sim, d, rows.length);
      sim.log.push(d);
    }
    if (exits.includes(n) && d?.action !== "가상 청산") {
      requireValid(!s.points.includes(n) || d, "판단 전 청산 예약");
      reserveExit(sim, rows.length);
    }
  }
  if (s.done) complete(sim);
  requireValid(sim.sellAt === s.sellAt, "예약 시각 불일치");
  requireValid(
    same(sim.pos, s.pos ?? null) &&
      same(sim.trades, s.trades) &&
      sim.sell === (s.sell ?? false),
    "체결·위험액·손익 불일치",
  );
  if ("timeline" in s || "timelineVersion" in s)
    requireValid(
      s.timelineVersion === 1 && same(sim.timeline, s.timeline),
      "거래 이벤트 순서 불일치",
    );
  else {
    // Upgrade only the verified in-memory copy. Reading never writes storage.
    s.timelineVersion = 1;
    s.timeline = sim.timeline;
  }
}
export function restore(s, custom, math = globalThis.window?.ATLAS_MATH) {
  const def = header(s),
    sc = catalog[s.id];
  const rows = s.custom ? O.validate(custom) : generate(sc);
  requireValid(
    hash(rows) === s.hash &&
      [s.n, s.max, s.start, ...s.points].every((n) =>
        integer(n, 1, rows.length),
      ) &&
      s.max >= s.n &&
      (s.mode === 6 || (s.n === s.max && s.n >= s.start)) &&
      (!s.done || (s.n === rows.length && !s.draft)),
    "데이터 지문·진행 상태 오류",
  );
  if (s.custom) O.aggregate(rows, "15");
  checkedDrawings(s, rows, s);
  for (const [i, d] of s.log.entries()) {
    decisionFields(s, d, rows, false);
    requireValid(
      (s.mode === 6 || d.index === i) && (!i || d.n > s.log[i - 1].n),
      "판단 순서 오류",
    );
    checkedDrawings(s, rows, d);
    const expected = facts(provider(rows, d.n), sc, def, math);
    requireValid(same(expected, d.f), "판단 근거 불일치");
    const grade = assess(expected, d, s.log[i - 1], s.mode);
    requireValid(same(grade, d.grade), "채점 불일치");
  }
  if (s.mode !== 6 && !s.done)
    requireValid(
      !s.points.some((n) => n < s.n && !s.log.some((d) => d.n === n)),
      "미제출 지점 통과",
    );
  if (s.draft) {
    decisionFields(s, s.draft, rows, true);
    requireValid(
      s.draft.n === s.n && !s.log.some((d) => d.n === s.n),
      "임시 판단 오류",
    );
  }
  if (s.events?.some((e) => e.kind === "start")) {
    requireValid(
      s.events[0].kind === "start" &&
        s.events.filter((e) => e.kind === "start").length === 1,
      "시작 기록 오류",
    );
    requireValid(
      s.events.filter((e) => ["hint", "strategy"].includes(e.kind)).length ===
        s.hints,
      "노출 횟수 불일치",
    );
    requireValid(
      s.done === s.events.some((e) => e.kind === "complete") &&
        s.done === s.events.some((e) => e.kind === "reveal"),
      "완료 이벤트 오류",
    );
    if (s.mode !== 6)
      requireValid(
        same(
          s.events.filter((e) => e.kind === "submit").map((e) => e.n),
          s.log.map((d) => d.n),
        ),
        "제출 이력 불일치",
      );
  }
  const score =
    s.done && s.mode !== 6 && s.log.length === 2
      ? mean(s.log.map((d) => d.grade.score))
      : null;
  requireValid(score === (s.score ?? null), "최종 점수 불일치");
  verifyLedger(s, rows);
  return rows;
}
export async function dataset(key, rows) {
  const db = await new Promise((ok, no) => {
    const r = indexedDB.open("atlas-replay", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
  try {
    return await new Promise((ok, no) => {
      const tx = db.transaction(
          "files",
          rows !== undefined ? "readwrite" : "readonly",
        ),
        st = tx.objectStore("files"),
        r =
          rows === null
            ? st.delete(key)
            : rows
              ? st.add(rows, key)
              : st.get(key);
      tx.oncomplete = () => ok(r.result);
      tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}

// A viewed copy affects future classification, never the imported record or its score.
const views = new Set();
const viewKey = (id, version) =>
  "chart-atlas.replay-view.1." + version + "." + observation(id);
export function markViewed(s, fail, storage = localStorage) {
  if (!s.imported || s.custom) return;
  const key = viewKey(s.id, s.version);
  if (views.has(key)) return;
  views.add(key);
  try {
    storage.setItem(key, "1");
  } catch {
    fail(Error("열람 기록 저장 실패 · 이 페이지에서만 재도전으로 처리됩니다."));
  }
}
export function exposedHere(id, version, exclude, storage = localStorage) {
  const key = viewKey(id, version);
  return (
    views.has(key) ||
    storage.getItem(key) === "1" ||
    wasExposed(historyList(storage), id, version, exclude)
  );
}
