import { record, wasExposed } from "./assessment.mjs";
import { hash, seal, drawingStamp } from "./store.mjs";
import { download } from "./ui.mjs";
import {
  catalog,
  objectives,
  modes,
  stream,
  question,
  facts,
} from "./market.mjs";
import { clock, advance, intent } from "./execution.mjs";
import { save, historyList } from "./store.mjs";
import { assess, coach, weights, mean } from "./assessment.mjs";
import { charts, fmt, time } from "./chart.mjs";
import { el, group, line, btn, select, input, fold } from "./ui.mjs";
import { observatory as O } from "../observatory/core.mjs";
import { definitions } from "../strategies/rules.mjs";

export const assumptions =
  "교육용 매수 1건씩 · 다음 원본 1분봉 시가, 갭은 시가, 동시 도달 시 손절 우선. 비용과 불리한 슬리피지 각 편도 bp. 미청산 손익 제외.";
export function position(s) {
  const p = s.pos;
  return (
    (p
      ? p.entry
        ? "보유 " +
          p.qty +
          "단위 · 진입 " +
          fmt(p.entry) +
          (s.sell ? " · 청산 예약" : "")
        : "진입 예약"
      : "미보유") +
    " / 청산 " +
    s.trades.length +
    "건" +
    (s.trades.length ? " · 최근 순손익 " + fmt(s.trades.at(-1).pnl) : "")
  );
}
export function training(main, s, rows, fail, finish, home) {
  const sc = catalog[s.id],
    mode = s.mode,
    free = mode === 6;
  const at = stream(rows);
  let recentKey, lastPanel, started, baseN;
  let p,
    f,
    step = 0;
  const head = el("h3"),
    state = el("small"),
    bar = el("progress"),
    left = group("studio"),
    aside = el("aside"),
    desk = group("desk", left, aside);
  main.append(line(head, state), bar, desk);
  bar.max = rows.length;
  const grid = group("panes"),
    tools = fold(
      "차트 작도 · 첫 차트에서 그리기",
      document.querySelector("#replay-tools").content.cloneNode(true),
    );
  tools.open = mode === 2 || sc.level === 3;
  const controls = line(),
    cursor = group("cursor"),
    summary = el("p"),
    stats = el("div"),
    table = fold("공개 15분봉 표 · 최근 30개"),
    feedback = el("p"),
    coachBox = fold("마리의 질문 · 규칙 기반", feedback);
  coachBox.className = "coach";
  coachBox.open = mode === 0;
  const required = () =>
    s.points.includes(s.n) && !s.log.some((d) => d.n === s.n);
  const timer = clock(() => {
    move(s.n + 1);
    return timer.running;
  });
  function pause() {
    timer.pause();
    state.textContent = required()
      ? "판단 대기"
      : s.n === rows.length
        ? "재생 완료"
        : "일시정지";
  }
  const recovery = line(
    btn("다시 저장", () => {
      if (persist()) {
        fail("");
        state.textContent = "저장 완료";
      }
    }),
    btn("복구용 JSON", () =>
      download(
        "recovery.json",
        JSON.stringify({
          session: s,
          check: hash(s),
          data: s.custom ? rows : null,
        }),
      ),
    ),
    btn("기록 재불러오기", home),
  );
  recovery.hidden = true;
  left.append(recovery);
  function persist() {
    try {
      seal(s, rows);
      save(s);
      recovery.hidden = true;

      return true;
    } catch (e) {
      pause();
      recovery.hidden = false;
      state.textContent = "저장 실패";
      fail(Error("저장 실패 · " + e.message));
      return false;
    }
  }
  function update() {
    p = at(s.n);
    // Reuse only while both confirmed inputs and partial-state questions match.
    const b = p.frame("15").at(-1),
      u = p.frame("60").at(-1);
    const key = [b.t, b.partial, u.t, u.partial].join("/");
    if (key !== recentKey) {
      f = facts(p, sc, s.def, window.ATLAS_MATH);
      recentKey = key;
    }

    const last = p.raw.at(-1);
    head.textContent =
      modes[mode] +
      "  /  " +
      time(p.asOf) +
      " KST · " +
      s.n +
      "봉 · 원본 종가 " +
      fmt(last.c);
    state.textContent = timer.running
      ? "재생 중 · 실측 " +
        (
          ((s.n - baseN) * 1000) /
          Math.max(1, performance.now() - started)
        ).toFixed(1) +
        "봉/초"
      : required()
        ? "판단 대기"
        : s.n === rows.length
          ? "재생 완료"
          : "일시정지";
    bar.value = s.n;
    chart.update(p);
    summary.textContent = f.missing
      ? "확정 15분봉 부족"
      : "확정 15분 · " +
        time(f.last.end) +
        " 종가 " +
        fmt(f.last.c) +
        " / SMA20 " +
        fmt(f.sma) +
        " / RSI14 " +
        fmt(f.rsi) +
        " / " +
        sc.window +
        "봉 변화 " +
        fmt(f.change * 100) +
        "% · 거래량 " +
        f.last.v +
        (f.pivot
          ? " · 스윙 고점 " +
            fmt(f.pivot.h) +
            " (" +
            time(f.pivot.confirmed) +
            " 확인)"
          : "");
    stats.textContent = position(s);
    feedback.textContent =
      mode === 0 || mode === 1 || s.hints
        ? coach(f, mode, step)
        : "질문을 받으면 학습 시도로 기록됩니다.";
    if (table.open) renderTable();
    for (const b of [play, next, jump, seek])
      b.disabled = required() || s.n === rows.length;
    const panel = [
      s.log.length,
      s.n === rows.length,
      !!s.pos?.entry,
      s.sell,
    ].join("/");
    if (required()) {
      decision();
      lastPanel = null;
    } else if (panel !== lastPanel) {
      between();
      lastPanel = panel;
    }
  }
  function renderTable() {
    const t = el("table"),
      h = el("tr");
    for (const x of ["시작 KST", "시", "고", "저", "종", "거래량", "상태"])
      h.append(el("th", x));
    t.append(h);
    for (const x of p.frame("15").slice(-30).reverse()) {
      const tr = el("tr");
      for (const v of [
        time(x.t),
        ...[x.o, x.h, x.l, x.c].map(fmt),
        x.v ?? "—",
        x.partial ? "미확정" : "확정",
      ])
        tr.append(el("td", v));
      t.append(tr);
    }
    table.querySelector(".scroll")?.remove();
    table.append(group("scroll", t));
  }
  table.ontoggle = () => {
    if (table.open) renderTable();
  };
  function move(n) {
    try {
      advance(s, rows, Math.min(n, rows.length));

      if (required() || s.n === rows.length) pause();
      update();
      if (!timer.running || s.n % 10 === 0) persist();
    } catch (e) {
      pause();
      fail(e);
    }
  }
  function end() {
    pause();
    if (
      !confirm(
        "전체 경로를 공개하고 이번 훈련을 마칠까요? 미제출 과제가 있으면 점수는 기록되지 않습니다.",
      )
    )
      return;
    const before = structuredClone(s);
    try {
      if (!s.retry && !s.custom)
        s.retry = wasExposed(historyList(), s.id, s.version, s.uid);
      record(s, "reveal");
      s.draft = null;
      const points = s.points;
      s.points = [];
      advance(s, rows, rows.length);
      s.points = points;
      s.score =
        !free && s.log.length === 2
          ? mean(s.log.map((d) => d.grade.score))
          : null;
      s.done = true;
      record(s, "complete");
      if (persist()) finish();
      else {
        Object.assign(s, before);
        seal(s, rows);
        update();
      }
    } catch (e) {
      Object.assign(s, before);
      fail(e);
    }
  }
  const play = btn(
      "▶ 재생",
      () => {
        if (!required()) {
          started = performance.now();
          baseN = s.n;
          timer.start(s.speed);
          state.textContent = "재생 중";
        }
      },
      true,
    ),
    next = btn("다음 봉", () => {
      pause();
      move(s.n + 1);
    });
  const jump = btn("지정 봉 진행", () => {
    pause();
    if (Number.isInteger(delta) && delta > 0) move(s.n + delta);
  });
  let delta = 120,
    stamp = "";
  const seek = btn("시각까지", () => {
    pause();
    const at = Date.parse(stamp + "+09:00"),
      j = rows.findLastIndex((x) => x.t + 60000 <= at) + 1;
    if (j > s.n) move(j);
    else fail(Error("현재 이후 시각을 선택하세요."));
  });
  const deck = group(
    "line strip deck",
    play,
    btn("Ⅱ 정지", () => {
      pause();
      persist();
    }),
    next,
    select("속도", ["0.5", "1", "2", "4", "10"], String(s.speed), (v) => {
      s.speed = +v;
      if (timer.running) timer.start(s.speed);
      persist();
    }),
    btn("끝까지 공개 · 복기", end),
  );
  const nav = fold(
    "시점 이동 · 저장",
    line(
      input("봉 수", "number", delta, (v) => (delta = v)),
      jump,
      input("종료 KST", "datetime-local", "", (v) => (stamp = v)),
      seek,
      btn("진행 저장", () => {
        pause();
        if (persist()) state.textContent = "저장 완료";
      }),
      btn("새 훈련 선택", home),
    ),
  );
  if (free)
    nav.append(
      btn("이전 봉 · 이후 작도 및 거래 초기화", () => {
        pause();
        if (s.n <= 1) return;
        s.n--;
        s.log = [];
        s.trades = [];
        s.pos = null;
        s.sell = false;
        delete s.sellAt;
        price = rows[s.n - 1].c;
        tools.querySelector("input[data-level]").value = price;
        s.drawings = [];
        s.draft = null;
        chart.draw.restore([]);
        update();
        persist();
      }),
    );
  let price = rows[s.n - 1].c;
  tools.append(
    line(
      input("직접 수평선 가격", "number", price, (v) => (price = v)),
      btn("수평선 추가", () => {
        if (
          !Number.isFinite(price) ||
          price <= 0 ||
          price > 1e12 ||
          s.drawings.length >= 200
        )
          return;
        s.drawings.push({
          kind: "horizontal",
          points: [{ t: p.raw.at(-1).t, p: price }],
          color: "#ffc650",
          label: "",
          hidden: false,
          locked: false,
        });
        chart.draw.restore(s.drawings);
        chart.update(p);
        persist();
      }),
    ),
  );
  function settings() {
    controls.replaceChildren(
      select(
        "배치",
        ["단일", "좌우", "상하", "3분할", "4분할"],
        s.layout,
        (v) => {
          s.layout = v;
          s.count = { 단일: 1, 좌우: 2, 상하: 2, "3분할": 3, "4분할": 4 }[v];
          settings();
          chart.update(p);
          persist();
        },
      ),
      ...s.frames.slice(0, s.count).map((x, i) =>
        select("시간봉 " + (i + 1), O.frames, x, (v) => {
          s.frames[i] = v;
          chart.update(p);
          persist();
        }),
      ),
      select("지표", ["SMA", "EMA", "WMA"], s.overlay, (v) => {
        s.overlay = v;
        chart.update(p);
        persist();
      }),
      select("가격", ["일반", "Heikin-Ashi"], s.type, (v) => {
        s.type = v;
        chart.update(p);
        persist();
      }),
      btn("보기 초기화", () => chart.reset()),
      btn("집중 전환", () => desk.classList.toggle("focus")),
    );
  }
  tools.querySelector("input:not([id])").dataset.level = "1";
  if (s.count === 1) s.layout = "단일";
  if (mode !== 1)
    coachBox.append(
      btn("다음 질문", () => {
        step++;
        s.hints++;
        record(s, "hint");
        if (!persist()) return;
        feedback.textContent = coach(f, mode, step);
      }),
    );
  left.append(
    controls,
    tools,
    grid,
    cursor,
    deck,
    summary,
    stats,
    coachBox,
    nav,
    table,
  );
  const chart = charts(left, s, () => {
    persist();
  });
  const choices = ["선택", "예", "아니요", "자료 부족"];
  function decision() {
    const i = s.points.indexOf(s.n),
      close = p.raw.at(-1).c;
    const d = s.draft ?? {
      index: i,
      n: s.n,
      at: p.asOf,
      close,
      qty: 1,
      fee: 2,
      slip: 1,
      stop: +(close * 0.98).toPrecision(8),
      target: +(close * 1.04).toPrecision(8),
      confidence: 50,
      metric: "SMA20",
      action: "관망",
      note: "",
      condition: "",
    };
    s.draft = d;
    const set = (k, v) => {
      d[k] = v;

      confirmBox.replaceChildren();
    };
    const pick = (label, k, opts = choices) =>
      select(label, opts, d[k] ?? opts[0], (v) => set(k, v));
    const num = (label, k) => input(label, "number", d[k], (v) => set(k, v));
    const prompt = free ? "자유 관찰 · 자동 채점 없음" : question(sc, i) + "?";
    const hints = el(
      "p",
      "확정 15분봉 기준 · N = " +
        sc.window +
        " · 변화율 ±0.4% 이내 횡보. 변화 방향과 SMA 위치가 충돌하면 전환 후보·보류도 허용합니다.",
    );
    const evidence = el("small", d.anchor ? time(d.anchor) : "시점 미지정");
    const strategy = fold(
      "전략 가정 · " + s.name,
      el("p", definitions[s.strategy]?.description || "Builder에 저장한 조건"),
      el(
        "p",
        s.def.frame +
          " · " +
          (f.rule.end ? time(f.rule.end) + " 기준" : "확정 자료 부족"),
      ),
    );
    if (mode === 4) strategy.open = true;
    const short = s.def.side === "short";
    if (short) strategy.open = true;
    strategy.prepend(
      el(
        "p",
        short
          ? "숏 전략 · 규칙 관찰 전용. 가상 공매도와 매수 체결은 지원하지 않습니다."
          : "롱 전략 · 가상 매수 지원",
      ),
    );
    if (mode !== 1)
      strategy.append(
        btn("조건 평가 보기 · 학습 전환", () => {
          s.hints++;
          record(s, "strategy");
          if (!persist()) return;
          strategy.append(
            el(
              "p",
              "진입 " +
                f.rule.entry +
                " · 청산 " +
                (f.rule.exit ?? "—") +
                " · 위험 " +
                (f.rule.risk ?? "—") +
                " · 무효화 " +
                (f.rule.invalidation ?? "—"),
            ),
          );
        }),
      );
    const risk = fold(
      "위험 계획 · 가상 체결 설정",
      line(
        num("수량", "qty"),
        num("손절", "stop"),
        num("목표", "target"),
        num("편도 비용 bp", "fee"),
        num("슬리피지 bp", "slip"),
      ),
      el("small", assumptions),
    );
    risk.open = mode === 5 || sc.field === 8 || sc.level === 5;
    const confirmBox = group("strip");
    function preview() {
      try {
        if (d.action === "가상 매수") intent(d, close, p.asOf, s.def.side);
        if (
          !Number.isInteger(d.qty) ||
          d.qty < 1 ||
          d.qty > 1e6 ||
          d.stop <= 0 ||
          d.target <= 0 ||
          d.target > 1e12 ||
          d.fee < 0 ||
          d.fee > 500 ||
          d.slip < 0 ||
          d.slip > 500
        )
          throw Error("수량, 가격, 비용 범위를 확인하세요.");
        if (
          !Number.isInteger(d.confidence) ||
          d.confidence < 0 ||
          d.confidence > 100
        )
          throw Error("확신 0–100 확인");
        if (
          (d.action === "가상 청산" && !s.pos) ||
          (d.action === "가상 매수" && s.pos)
        )
          throw Error("포지션 상태 확인");
        if (!free && (!d.answer || d.answer === "선택"))
          throw Error("현재 과제에 답해주세요.");
        const signature = JSON.stringify(d);
        confirmBox.replaceChildren(
          el(
            "p",
            [
              d.trend,
              d.answer,
              d.indicator,
              d.rule,
              d.action,
              "확신 " + d.confidence + "%",
              "손절 " + d.stop,
              "목표 " + d.target,
            ]
              .filter(Boolean)
              .join(" · "),
          ),
          btn(
            "판단 확정",
            () => {
              if (signature !== JSON.stringify(d)) {
                preview();
                return;
              }
              const snap = structuredClone({
                ...d,
                drawings: s.drawings,
                f,
                metric: d.metric,
                frames: s.frames,
                overlay: s.overlay,
              });
              snap.grade = assess(f, snap, s.log.at(-1), mode);
              snap.drawingStamp = drawingStamp(s, rows, s.n, snap.drawings);
              s.log.push(snap);
              record(s, "submit");
              if (d.action === "가상 매수")
                s.pos = intent(
                  {
                    qty: d.qty,
                    stop: d.stop,
                    target: d.target,
                    fee: d.fee,
                    slip: d.slip,
                  },
                  close,
                  p.asOf,
                  s.def.side,
                );
              if (d.action === "가상 청산") s.sell = true;
              s.draft = null;
              pause();
              update();
              persist();
            },
            true,
          ),
        );
      } catch (e) {
        confirmBox.textContent = e.message;
      }
    }
    aside.replaceChildren(
      el("small", "CHART DETECTIVE  /  0" + (i + 1) + " OF 02"),
      el("h3", prompt),
      hints,
    );
    if (!free) aside.append(el("p", objectives[sc.level - 1]));
    if (mode === 2)
      aside.append(
        el(
          "p",
          "직전 N봉의 고점 또는 저점에 수평선·영역·사각형 기준점을 놓으세요. 허용 ±0.3%",
        ),
      );
    if (mode === 3)
      aside.append(
        el(
          "p",
          "지표를 선택하고 기준선과 비교한 뒤 가격 방향과 충돌하는지 확인하세요.",
        ),
      );
    aside.append(
      pick("과제 응답", "answer"),
      pick("구조 가설", "trend", [
        "선택",
        "상승",
        "하락",
        "횡보",
        "전환 후보",
        "판단 보류",
      ]),
      pick("지표 선택", "metric", ["SMA20", "RSI14"]),
      pick("종가 > SMA20 또는 선택한 RSI ≥ 50?", "indicator"),
      pick("거래량 > 현재 포함 N봉 평균?", "evidence"),
      pick("반대 근거 · N봉 변화 부호와 종가−SMA20 부호가 다른가?", "counter"),
      line(
        btn("차트 시점 기록", () => {
          if (chart.anchor != null) {
            set("anchor", chart.anchor);
            evidence.textContent = time(d.anchor);
          }
        }),
        evidence,
      ),
      strategy,
      pick("전략 진입 조건", "rule", [
        "선택",
        "충족",
        "미충족",
        "데이터 부족",
        "평가 불가",
      ]),
      pick("무효화 대응", "limit", ["미설정", "이탈 시 재검토", "조건 무시"]),
      risk,
    );
    if (i)
      aside.append(
        pick(
          "첫 판단 대비 추세 분류 또는 평균 위 여부가 바뀌었나요?",
          "revise",
        ),
      );
    aside.append(
      pick(
        "결정",
        "action",
        short
          ? ["관망"]
          : s.pos
            ? ["관망", "유지", "가상 청산"]
            : ["관망", "가상 매수"],
      ),
      input("추가 확인·무효화 조건", "text", d.condition, (v) =>
        set("condition", v),
      ),
      input("판단 메모 · 자기 점검", "text", d.note, (v) => set("note", v)),
      num("확신 % · 자기평가", "confidence"),
      fold(
        "평가 기준",
        el(
          "p",
          free
            ? "채점 없음"
            : Object.entries(weights)
                .map((x) => x.join(" "))
                .join(" · "),
        ),
      ),
      btn("판단 요약", preview, true),
      confirmBox,
    );
    aside.scrollTop = 0;
  }
  function between() {
    const d = s.log.at(-1);
    aside.replaceChildren(
      el("h3", s.n === rows.length ? "경로 공개 완료" : "관찰 중"),
      el(
        "p",
        d
          ? "최근 판단 · " + d.action + " / " + (d.trend || "미기록")
          : "다음 판단 지점까지 진행하세요.",
      ),
    );
    if (s.pos?.entry && !s.sell && s.n < rows.length)
      aside.append(
        btn("다음 시가 청산 예약", () => {
          pause();
          s.sell = true;
          s.sellAt = s.n;
          update();
          persist();
        }),
      );
    if (s.n < rows.length)
      aside.append(
        btn(
          "다음 판단 또는 끝까지",
          () => {
            pause();
            move(rows.length);
          },
          true,
        ),
      );
    aside.append(btn("전체 공개 및 복기", end));
  }
  function stop() {
    pause();
    if (!s.done) {
      record(s, "interrupt");
      persist();
    }
  }
  function visibility() {
    if (document.hidden) stop();
  }
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", stop);
  for (const d of s.log)
    if (d.drawingStamp == null)
      d.drawingStamp = drawingStamp(s, rows, d.n, d.drawings);
  settings();
  update();
  return () => {
    stop();
    chart.destroy();
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("pagehide", stop);
  };
}
