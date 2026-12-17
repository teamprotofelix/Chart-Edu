import {
  explain,
  provider,
  question,
  catalog,
  fields,
  generate,
} from "./market.mjs";
import { position, assumptions } from "./training.mjs";
import { charts, fmt, time } from "./chart.mjs";
import { el, line, group, btn, link, fold, download } from "./ui.mjs";
import { csvCell, category, weights } from "./assessment.mjs";
import { byId } from "../strategies/catalog.mjs";
export function review(main, s, rows, again) {
  const sc = catalog[s.id],
    title = el(
      "h2",
      "Replay Review Studio · " + (s.score == null ? "미채점" : s.score + "점"),
    );
  const grid = group("panes"),
    cursor = group("cursor"),
    tools = fold(
      "복기 작도",
      document.querySelector("#replay-tools").content.cloneNode(true),
    );
  const panel = group("review", grid, cursor, tools);
  const report = el("section");
  main.append(
    title,
    el(
      "p",
      (s.custom
        ? "사용자 데이터"
        : fields[sc.field] + " · 합성 사례 " + (s.id + 1)) +
        " / " +
        s.name +
        " · " +
        category(s) +
        " · 힌트 " +
        s.hints +
        "회",
    ),
    panel,
    report,
  );
  const display = { ...s, count: 1, frames: ["15"], type: "일반" };
  const chart = charts(panel, display, () => {});
  const marks = [
    { t: rows[s.start - 1].t, label: "시작" },
    ...s.log.map((d, i) => ({ t: rows[d.n - 1].t, label: "판단" + (i + 1) })),
    ...s.trades.flatMap((x) => [
      { t: x.entered, label: "진입" },
      { t: x.closed, label: "청산" },
    ]),
  ];
  function show(n, drawings) {
    chart.draw.restore(drawings);
    chart.update(
      provider(rows, n),
      marks.filter((x) => x.t <= rows[n - 1].t),
    );
    chart.reset(true);
  }
  show(rows.length, s.drawings);
  panel.prepend(
    line(
      btn("최초 시점", () => show(s.start, [])),
      ...s.log.map((d, i) =>
        btn("판단 " + (i + 1), () => show(d.n, d.drawings)),
      ),
      btn("사후 전체", () => show(rows.length, s.drawings)),
    ),
  );
  for (const d of s.log) {
    const a = el("article"),
      f = d.f,
      missed = Object.entries(d.grade?.checks || {})
        .filter((x) => !x[1])
        .map((x) => x[0]);
    a.append(
      el(
        "h3",
        time(d.at) +
          " · " +
          d.action +
          " / " +
          (d.grade ? d.grade.score + "점" : "자기 점검"),
      ),
      el(
        "p",
        "당시 · " +
          (s.custom ? "자유 관찰" : question(sc, d.index)) +
          " → " +
          (d.answer || "미기록") +
          " · " +
          (d.trend || "가설 없음") +
          " · 확신 " +
          d.confidence +
          "%",
      ),
      el(
        "p",
        "원본 종가 " +
          fmt(d.close) +
          " · SMA20 " +
          fmt(f.sma) +
          " · RSI14 " +
          fmt(f.rsi) +
          " · 범위 " +
          fmt(f.low) +
          "–" +
          fmt(f.high) +
          " · 진입 " +
          f.rule.entry +
          " · 위험 " +
          (f.rule.risk || "—"),
      ),
      el(
        "p",
        "근거 " +
          (d.evidence || "—") +
          " · 반대 검토 " +
          (d.counter || "—") +
          " · 손절 " +
          d.stop +
          " / 목표 " +
          d.target +
          " · " +
          d.condition +
          " " +
          d.note,
      ),
    );
    if (d.grade) {
      a.append(el("p", explain(sc, d.index, provider(rows, d.n), f)));
      const answers = [
        d.trend,
        d.answer,
        d.indicator,
        d.evidence,
        d.counter,
        d.rule,
        d.limit,
        d.index ? d.revise : d.action,
      ];
      Object.keys(weights).forEach((k, i) =>
        a.append(
          el(
            "div",
            (d.grade.checks[k] ? "✓ " : "재검토 · ") +
              k +
              " / " +
              (answers[i] || "미기록") +
              " → " +
              d.grade.expected[i],
          ),
        ),
      );
      a.append(
        el(
          "p",
          "마리 · " +
            (missed.length
              ? missed.join(", ") +
                " 항목을 판단 당시 차트에서 다시 확인하세요."
              : "기준을 모두 확인했어요. 다른 경로에서도 같은 근거가 유효한지 살펴보세요.") +
            (missed.includes("반대 검토")
              ? " 평균선 반대편에 있는 종가를 무시하면 확증편향이 생길 수 있어요."
              : ""),
          "gold",
        ),
      );
    }
    const invalid = rows.slice(d.n).find((x) => x.l <= d.stop);
    a.append(
      el(
        "p",
        "사후 · 최종 종가 " +
          fmt(rows.at(-1).c) +
          " / 변화 " +
          fmt(100 * (rows.at(-1).c / d.close - 1)) +
          "% · 계획 하단 접촉 " +
          (invalid ? time(invalid.t) : "없음") +
          " · 점수와 무관",
      ),
    );
    report.append(a);
  }
  if (sc.twin && !s.custom)
    report.append(
      el(
        "p",
        "같은 과거에서 갈라진 세 합성 경로의 최종 종가 · " +
          catalog
            .slice(20, 23)
            .map((x) => fmt(generate(x).at(-1).c))
            .join(" / ") +
          " · 실제 확률과 무관",
      ),
    );
  report.append(el("h3", position(s)), el("p", assumptions));
  if (s.timeline?.length)
    report.append(
      fold(
        "거래 시간순 기록",
        ...s.timeline.map((e) =>
          el(
            "p",
            [
              e.seq + "번",
              e.n + "봉",
              e.kind,
              e.action,
              e.reason,
              e.price != null ? fmt(e.price) : null,
            ]
              .filter(Boolean)
              .join(" · "),
          ),
        ),
      ),
    );
  for (const x of s.trades)
    report.append(
      el(
        "p",
        time(x.entered) +
          " 진입 " +
          fmt(x.entry) +
          " → " +
          time(x.closed) +
          " " +
          x.reason +
          " " +
          fmt(x.sold) +
          " · 수량 " +
          x.qty +
          " · 계획 손실 " +
          fmt(x.risk) +
          " · 순손익 " +
          fmt(x.pnl) +
          " (" +
          fmt(x.r) +
          " R) · 비용 " +
          fmt(x.cost) +
          " · 슬리피지 " +
          fmt(x.slippage) +
          " · 단위당 MFE " +
          fmt(x.mfe) +
          " / MAE " +
          fmt(x.mae),
      ),
    );
  const keys = [
    "at",
    "close",
    "trend",
    "metric",
    "indicator",
    "evidence",
    "counter",
    "action",
    "stop",
    "target",
    "confidence",
    "condition",
    "note",
  ];
  main.append(
    line(
      btn("판단 CSV", () =>
        download(
          "decisions.csv",
          "\ufeff" +
            [keys, ...s.log.map((d) => keys.map((k) => csvCell(d[k] ?? "")))]
              .map((r) => r.join(","))
              .join("\r\n"),
          "text/csv",
        ),
      ),
      btn("보고서 MD", () =>
        download(
          "review.md",
          "# " +
            title.textContent +
            "\n\n" +
            report.innerText.replaceAll("<", "&lt;"),
        ),
      ),
      btn("차트 PNG", () => {
        const a = link("", grid.querySelector("canvas").toDataURL());
        a.download = "chart.png";
        a.click();
      }),
      btn("인쇄", () => window.print()),
      link(
        "관련 레슨",
        "#/lesson/" + (byId(s.strategy)?.lessonIds[0] ?? sc.lesson),
      ),
      link("전략 비교", "#/strategies"),
      link("용어", "#glossary"),
      btn("다시 훈련", again),
    ),
  );
  return () => chart.destroy();
}
