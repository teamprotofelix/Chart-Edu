export const weights = {
  구조: 20,
  과제: 15,
  지표: 15,
  근거: 10,
  "반대 검토": 10,
  전략: 10,
  위험: 15,
  재검토: 5,
};
export const polarity = (x) =>
  x === true ? "예" : x === false ? "아니요" : "자료 부족";
export function assess(f, d, previous, mode) {
  if (f.missing || mode === 6) return null;
  const trend =
    d.trend === f.trend ||
    (f.turn && ["전환 후보", "판단 보류"].includes(d.trend));
  const level = d.drawings.some(
    (x) =>
      !x.hidden &&
      ["horizontal", "zone", "rectangle"].includes(x.kind) &&
      x.points.some((a) =>
        [f.low, f.high].some((p) => Math.abs(a.p / p - 1) <= 0.003),
      ),
  );
  const changed =
    previous && (previous.f.trend !== f.trend || previous.f.above !== f.above);
  const checks = {
    구조: mode === 2 ? level : trend,
    과제: d.answer === polarity(f.tests[d.index]),
    지표:
      d.indicator ===
      polarity(
        d.metric === "RSI14" ? (f.rsi == null ? null : f.rsi >= 50) : f.above,
      ),
    근거: d.evidence === polarity(f.volume),
    "반대 검토": d.counter === polarity(f.turn),
    전략: d.rule === f.rule.entry,
    위험:
      d.limit === "이탈 시 재검토" &&
      d.stop > 0 &&
      d.stop < d.close &&
      d.target > d.close,
    재검토: previous
      ? d.revise === polarity(changed)
      : d.action === "관망" ||
        (d.action === "가상 매수" && d.limit === "이탈 시 재검토"),
  };
  const score = Object.keys(checks).reduce(
    (a, k) => a + (checks[k] ? weights[k] : 0),
    0,
  );
  return {
    score,
    checks,
    expected: [
      mode === 2
        ? "직전 범위 경계 ±0.3%"
        : f.trend + (f.turn ? " 또는 전환 후보·판단 보류" : ""),
      polarity(f.tests[d.index]),
      polarity(
        d.metric === "RSI14" ? (f.rsi == null ? null : f.rsi >= 50) : f.above,
      ),
      polarity(f.volume),
      polarity(f.turn),
      f.rule.entry,
      "손절 < 종가 < 목표 및 이탈 시 재검토",
      previous ? polarity(changed) : "관망 또는 이탈 대응을 계획한 진입",
    ],
  };
}
export function coach(f, mode, step) {
  if (mode === 1)
    return "시험 중에는 힌트를 제공하지 않아요. 판단을 기록한 뒤 복기에서 비교해 보세요.";
  if (f.missing)
    return "확정 15분봉이 부족해요. 자료가 충분해질 때까지 관찰하세요.";
  return [
    "최근 종가 흐름을 보고 N봉 전과 비교해 보세요.",
    f.pivot
      ? "우측 두 봉으로 확인된 고점 " + f.pivot.h.toFixed(2) + "을 찾아보세요."
      : "확정 고점이 보이지 않아요. 단정하지 마세요.",
    "직전 범위 " +
      f.low.toFixed(2) +
      " – " +
      f.high.toFixed(2) +
      "의 경계를 표시해 보세요.",
    "거래량 " + (f.last.v ?? "누락") + "을 최근 평균과 비교해 보세요.",
    "SMA20 " + f.sma.toFixed(2) + "과 종가의 관계를 살펴보세요.",
    "종가 변화와 평균선 위치가 서로 다른 방향을 가리키나요?",
  ][step % 6];
}
export const mean = (a) =>
  a.length ? Math.round(a.reduce((n, x) => n + x, 0) / a.length) : null;
export const csvCell = (x) =>
  '"' +
  (/^\s*[=+@-]|^[\t\r\n]/.test(String(x)) ? "'" : "") +
  String(x).replaceAll('"', '""') +
  '"';

// Exposure belongs to the shared observation, even if the learner never submitted.
export const observation = (i) => ([20, 21, 22].includes(i) ? 20 : i);
export const scored = (s) =>
  !s.bad &&
  !s.imported &&
  !s.custom &&
  s.mode !== 6 &&
  s.done &&
  s.score != null;
export function wasExposed(list, id, version, exclude) {
  return list.some(
    (x) =>
      !x.bad &&
      (!exclude || x.uid !== exclude) &&
      !x.imported &&
      !x.custom &&
      x.version === version &&
      observation(x.id) === observation(id) &&
      (x.mode === 0 ||
        x.hints > 0 ||
        x.log.length > 0 ||
        x.max > x.start ||
        x.done ||
        x.events?.some((e) =>
          ["guide", "strategy", "hint", "submit", "reveal"].includes(e.kind),
        )),
  );
}
export function record(s, kind) {
  const events = (s.events ??= []);
  if (events.at(-1)?.kind === kind && kind === "interrupt") return;
  events.push({ kind, n: s.n, at: Date.now(), id: s.id, version: s.version });
}
export function category(s) {
  if (s.imported) return "가져온 실습 사본 · 미채점";
  if (s.mode === 6) return "자유 실습 · 미채점";
  const labels = [];
  if (s.mode === 0) labels.push("가이드 학습");
  if (s.hints) labels.push("힌트 사용");
  if (s.events?.some((e) => e.kind === "strategy"))
    labels.push("전략 답안 노출");
  if (s.retry) labels.push("재도전");
  if (!s.done) labels.push("중단 · 이어서 가능");
  else if (s.score == null) labels.push("사후 공개 · 미채점");
  return labels.join(" · ") || "최초 시험";
}
