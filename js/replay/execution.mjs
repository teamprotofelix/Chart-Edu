// One long at a time. Intent after close, next available raw minute open.
export function intent(plan, close, at, side = "long") {
  if (side !== "long")
    throw Error(
      "숏 전략은 규칙 관찰 전용입니다. 가상 공매도와 매수를 지원하지 않습니다.",
    );
  const { qty, stop, target, fee, slip } = plan;
  if (
    ![qty, stop, target, fee, slip, close].every(Number.isFinite) ||
    !Number.isInteger(qty) ||
    qty < 1 ||
    qty > 1e6 ||
    !(0 < stop && stop < close && close < target && target <= 1e12) ||
    fee < 0 ||
    fee > 500 ||
    slip < 0 ||
    slip > 500
  )
    throw Error("수량 1–100만, 손절 < 종가 < 목표, 비용·슬리피지 0–500bp 확인");
  return { ...plan, at, risk: (close - stop) * qty };
}
export function fill(pos, raw, exit = false) {
  if (
    !pos ||
    !raw ||
    raw.partial ||
    raw.transformed ||
    raw.resolution ||
    raw.end != null ||
    raw.t < pos.at ||
    ![raw.o, raw.l, raw.h, raw.c].every((v) => Number.isFinite(v) && v > 0) ||
    raw.l > Math.min(raw.o, raw.c) ||
    raw.h < Math.max(raw.o, raw.c)
  )
    throw Error("다음 원본 봉 필요");
  const { o, h, l, t } = raw,
    { stop, target, slip, fee, qty } = pos,
    k = slip / 10000;
  const p = pos.entry
    ? { ...pos }
    : { ...pos, entry: o * (1 + k), open: o, entered: t, mfe: 0, mae: 0 };
  const gap = o <= stop || o >= target;
  const reason = exit
    ? "예약 청산"
    : gap
      ? "갭 청산"
      : l <= stop
        ? h >= target
          ? "동시 도달 · 손절 우선"
          : "손절"
        : h >= target
          ? "목표"
          : null;
  const price = exit || gap ? o : l <= stop ? stop : target;
  // Do not count extremes that may occur after the exit.
  const moves = reason ? [o, price] : [l, h];
  p.mfe = Math.max(p.mfe, Math.max(...moves) - p.entry);
  p.mae = Math.min(p.mae, Math.min(...moves) - p.entry);
  if (!reason) return p;
  const sold = price * (1 - k),
    cost = ((p.entry + sold) * qty * fee) / 10000,
    pnl = (sold - p.entry) * qty - cost;
  return {
    ...p,
    reason,
    sold,
    closed: t,
    cost,
    slippage: (p.open + price) * k * qty,
    pnl,
    r: pnl / p.risk,
  };
}
// n counts disclosed bars. seq orders actions at the same disclosure.
function append(s, kind, details = {}, n = s.n) {
  if (s.timeline)
    s.timeline.push({ seq: s.timeline.length + 1, n, kind, ...details });
}
function checkExit(s, length) {
  if (!s.pos?.entry || s.sell || s.n >= length) throw Error("청산 예약 불가");
}
export function reserveExit(s, length) {
  checkExit(s, length);
  if (s.points.includes(s.n) && !s.log.some((d) => d.n === s.n))
    throw Error("판단 제출 필요");
  s.sell = true;
  s.sellAt = s.n;
  append(s, "수동 청산 예약");
}
export function decide(s, d, length) {
  if (s.n !== d.n || s.log.some((x) => x.n === d.n))
    throw Error("판단 시점 오류");
  if (d.action === "가상 매수") {
    if (s.pos || s.n >= length) throw Error("진입 예약 불가");
    const { qty, stop, target, fee, slip } = d;
    s.pos = intent({ qty, stop, target, fee, slip }, d.close, d.at, s.def.side);
  }
  if (d.action === "유지" && !s.pos?.entry) throw Error("보유 이력 없음");
  if (d.action === "가상 청산") checkExit(s, length);
  append(s, "판단 제출", { action: d.action });
  if (d.action === "가상 매수") append(s, "진입 예약");
  if (d.action === "유지") append(s, "보유 유지");
  if (d.action === "가상 청산") {
    s.sell = true;
    append(s, "판단 청산 예약");
  }
}
export function complete(s) {
  s.done = true;
  append(s, "훈련 종료");
}
export function advance(s, rows, goal) {
  const end = Math.min(
    goal,
    rows.length,
    s.points.find((n) => n >= s.n && !s.log.some((d) => d.n === n)) ?? Infinity,
  );
  if (!Number.isInteger(end) || end < s.n) throw Error("시점 확인");
  while (s.n < end) {
    if (s.pos) {
      const result = fill(s.pos, rows[s.n], s.sell);
      if (!s.pos.entry)
        append(
          s,
          "진입 체결",
          { t: result.entered, price: result.entry },
          s.n + 1,
        );
      s.sell = false;
      if (result.reason) {
        append(
          s,
          "청산 체결",
          { t: result.closed, price: result.sold, reason: result.reason },
          s.n + 1,
        );
        s.trades.push(result);
        s.pos = null;
      } else s.pos = result;
    }
    s.n++;
  }
  s.max = Math.max(s.max, s.n);
}
export function clock(tick) {
  let timer;
  const pause = () => {
    clearInterval(timer);
    timer = null;
  };
  return {
    pause,
    start(speed) {
      pause();
      timer = setInterval(() => {
        if (!tick()) pause();
      }, 1000 / speed);
    },
    get running() {
      return timer != null;
    },
  };
}
