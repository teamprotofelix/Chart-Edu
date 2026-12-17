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
      s.sell = false;
      if (result.reason) {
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
