import { catalog, generate, modes } from "./market.mjs";
import { validateDefinition } from "../strategies/rules.mjs";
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
  storage.setItem(key, JSON.stringify({ data: next, check: hash(next) }));
  Object.assign(s, next);
}
export function historyList(storage = localStorage) {
  return Object.keys(storage)
    .filter((x) => x.startsWith(prefix))
    .map((key) => {
      try {
        const { data, check } = JSON.parse(storage.getItem(key));
        if (
          hash(data) !== check ||
          key !== prefix + data.uid ||
          data.version !== 1 ||
          !catalog[data.id] ||
          !Array.isArray(data.log)
        )
          throw Error();
        return data;
      } catch {
        return { bad: key };
      }
    })
    .sort((a, b) => b.updated - a.updated);
}
export function restore(s, custom) {
  const sc = catalog[s.id];
  if (
    s.version !== 1 ||
    !sc ||
    sc.seed !== s.seed ||
    !Number.isInteger(s.mode) ||
    !modes[s.mode] ||
    !Array.isArray(s.frames) ||
    s.frames.length !== 4 ||
    s.frames.some((x) => !O.frames.includes(x)) ||
    !Array.isArray(s.log) ||
    s.log.length > 2 ||
    !Array.isArray(s.trades) ||
    !Array.isArray(s.points) ||
    s.points.length > 2 ||
    typeof s.name !== "string"
  )
    throw Error("세션 형식·버전 오류");
  const invalid = () => {
    throw Error("세션 구조 또는 판단 이력 불일치");
  };
  if (
    !Number.isInteger(s.id) ||
    ![1, 2, 3, 4].includes(s.count) ||
    !["SMA", "EMA", "WMA"].includes(s.overlay) ||
    !["일반", "Heikin-Ashi"].includes(s.type) ||
    ![0.5, 1, 2, 4, 10].includes(s.speed) ||
    typeof s.done !== "boolean" ||
    s.points.length !== 2 ||
    s.points[0] !== s.start ||
    s.points[1] <= s.start ||
    (s.custom && s.mode !== 6) ||
    (!s.custom && s.points.some((v, i) => v !== sc.points[i]))
  )
    invalid();
  for (const [i, d] of s.log.entries()) {
    if (
      !d ||
      d.n !== s.points[d.index] ||
      d.n > s.n ||
      !d.f?.rule ||
      !Number.isFinite(d.at) ||
      !Number.isFinite(d.close) ||
      (i && d.n <= s.log[i - 1].n) ||
      (d.grade && (!d.grade.checks || !Array.isArray(d.grade.expected)))
    )
      invalid();
    d.drawings = validateDrawings(d.drawings);
  }
  if (
    (s.draft && s.draft.n !== s.n) ||
    s.trades.some(
      (t) => !t || ![t.entered, t.closed, t.pnl].every(Number.isFinite),
    )
  )
    invalid();
  if (
    s.pos &&
    ![
      s.pos.qty,
      s.pos.stop,
      s.pos.target,
      s.pos.at,
      s.pos.fee,
      s.pos.slip,
      s.pos.risk,
    ].every(Number.isFinite)
  )
    invalid();
  const rows = s.custom ? O.validate(custom) : generate(sc);
  if (
    hash(rows) !== s.hash ||
    ![s.n, s.max, s.start, ...s.points].every(
      (n) => Number.isInteger(n) && n > 0 && n <= rows.length,
    ) ||
    s.max < s.n ||
    (s.mode !== 6 && s.n !== s.max)
  )
    throw Error("데이터셋 또는 시점 불일치 · 원본 보존");
  O.aggregate(rows, "15");
  s.drawings = validateDrawings(s.drawings);
  if (s.def) s.def = validateDefinition(s.def);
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
      const tx = db.transaction("files", rows ? "readwrite" : "readonly"),
        st = tx.objectStore("files"),
        r = rows ? st.add(rows, key) : st.get(key);
      tx.oncomplete = () => ok(r.result);
      tx.onabort = () => no(tx.error);
    });
  } finally {
    db.close();
  }
}
