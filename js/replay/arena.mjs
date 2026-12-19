import {
  catalog,
  fields,
  levels,
  modes,
  dayKey,
  daily,
  generate,
  strategies,
  provider,
  question,
} from "./market.mjs";
import { definitions, validateDefinition } from "../strategies/rules.mjs";
import { byId } from "../strategies/catalog.mjs";
import { readState } from "../strategies/storage.mjs";
import { parseInput, guess, mappedRows } from "../observatory/importer.mjs";
import { observatory as O } from "../observatory/core.mjs";
import {
  save,
  restore,
  historyList,
  exposedHere,
  markViewed,
  hash,
  dataset,
  seal,
  drawingStamp,
} from "./store.mjs";
import {
  el,
  group,
  line,
  btn,
  select,
  input,
  link,
  fold,
  download,
} from "./ui.mjs";
import { mean, record, scored, category } from "./assessment.mjs";
import { training } from "./training.mjs";
import { review } from "./review.mjs";

const root = document.querySelector("#replay"),
  main = group("shell"),
  warning = el("div", "", "alert");
warning.setAttribute("role", "alert");
let dispose = () => {},
  generation = 0;
let operation = 0;
function request() {
  const screen = generation,
    id = ++operation;
  return () => root.open && screen === generation && id === operation;
}
async function create(s, rows, current) {
  let added = false,
    committed = false;
  try {
    if (!current()) return false;
    if (s.custom) {
      await dataset(s.uid, rows);
      added = true;
    }
    if (!current()) return false;
    seal(s, rows);
    save(s);
    committed = true;
    return true;
  } finally {
    if (added && !committed) await dataset(s.uid, null);
  }
}
const fail = (e) => {
  warning.textContent = e.message || String(e);
};
function reset() {
  dispose();
  dispose = () => {};
  generation++;
  warning.textContent = "";
  main.replaceChildren();
  root.scrollTop = 0;
}
const mast = group(
  "mast line",
  el("strong", "CHART ATLAS  /  REPLAY"),
  line(
    btn("훈련소", () => home()),
    btn("오늘의 훈련", () => home(null, true)),
    btn("기록 · 성취도", performancePage),
    btn("나가기", () => root.close()),
  ),
);
root.append(mast, warning, main);
// Keep the return destination on the replay history entry, including on reload.
const returnRoutes = new Set(["#/strategies", "#topic-4", "#tools", "#desk", "#study", "#words", "#review"]);
function destination(hash) {
  return returnRoutes.has(hash) || /^#(?:topic-[0-7]|read-[012]-[0-9]+|practice-[0-3])$/.test(hash)
    ? hash : "#home";
}
root.onclose = () => {
  if (root.open) return;
  reset();
  if (location.hash.startsWith("#replay") || location.hash === "#/replay")
    location.hash = destination(history.state?.replayReturn);
};
function route(event) {
  if (location.hash !== "#/replay" && !/^#replay($|\/)/.test(location.hash)) {
    if (root.open) root.close();
    return;
  }
  if (event?.oldURL && !root.open && !history.state?.replayReturn) {
    const replayReturn = destination(new URL(event.oldURL).hash);
    history.replaceState({...history.state, replayReturn}, "");
  }
  if (!root.open) root.showModal();
  home(byId(location.hash.split("/")[1]));
}
window.addEventListener("hashchange", route);
route();

function home(item, today = false) {
  reset();
  const day = dayKey(),
    records = historyList();
  const active = records.find((x) => !x.bad && !x.done);
  const banner = group(
    "banner",
    el("small", "MARKET REPLAY ARENA   /   2.6.0"),
    el("h2", today ? "오늘의 훈련" : "실전 차트 훈련소"),
    el(
      "p",
      today
        ? day + " KST · 차트와 패턴을 읽고 전략과 위험 조건을 점검하세요."
        : "미래를 가린 차트에서 판단을 기록하고, 다음 봉을 열어 근거를 검토하세요.",
    ),
  );
  main.append(banner);
  if (active)
    banner.append(
      btn("이어서 하기 · " + active.n + "봉", () => resume(active), true),
    );
  if (item && !definitions[item.id])
    main.append(
      el(
        "p",
        item.title.ko +
          " · 자동 평가 불가. 훈련은 별도 선택한 전략으로 진행합니다. 필요한 데이터 또는 규칙을 지원하지 않습니다. " +
          item.requiredData.join(", "),
      ),
    );
  const options = [
    { name: "사례별 추천 전략" },
    ...Object.keys(definitions).map((id) => ({
      id,
      name: byId(id).title.ko,
      def: definitions[id],
    })),
  ];
  try {
    for (const record of readState(localStorage).value.records)
      for (const v of record.versions)
        options.push({
          name:
            "내 전략 " +
            v.definition.name +
            " v" +
            v.version +
            " · " +
            record.id,
          def: v.definition,
          version: v.version,
        });
  } catch {
    fail("저장 전략을 읽을 수 없습니다. 원본을 유지합니다.");
  }
  let mode = today ? 5 : item ? 4 : 0,
    field = "전체 분야",
    level = "전체 단계",
    choice = options.find((x) => x.id === item?.id) ?? options[0];
  if (today) choice = options[0];
  const filters = line(
    select("훈련 모드", modes, modes[mode], (v) => {
      mode = modes.indexOf(v);
      list();
    }),
    select(
      "전략 선택",
      options.map((x) => x.name),
      choice.name,
      (v) => (choice = options.find((x) => x.name === v)),
    ),
  );
  const grid = group("cards");
  function list() {
    grid.replaceChildren();
    const items = today
      ? [daily(day)]
      : catalog.filter(
          (x) =>
            (field === "전체 분야" || fields[x.field] === field) &&
            (level === "전체 단계" || levels[x.level - 1] === level),
        );
    for (const sc of items) {
      const card = el("article"),
        done = records.some(
          (x) => x.id === sc.id && scored(x) && (!today || x.daily === day),
        );
      card.append(
        el(
          "small",
          "LEVEL " +
            sc.level +
            " / " +
            levels[sc.level - 1] +
            (done ? " · 완료" : ""),
        ),
        el(
          "h3",
          (mode === 1 ? "미공개 차트" : fields[sc.field]) +
            " · " +
            String(sc.id + 1).padStart(3, "0"),
        ),
        el(
          "p",
          mode === 1
            ? "독립 분석 · 힌트 없음"
            : question(sc, 0) + " 여부 확인 · " + byId(sc.strategy).title.ko,
        ),
        btn(today ? "일일 도전 시작" : "훈련 시작", () => start(sc), true),
      );
      grid.append(card);
    }
  }
  if (today) filters.hidden = true;
  if (!today)
    filters.append(
      select("분야", ["전체 분야", ...fields], field, (v) => {
        field = v;
        list();
      }),
      select("난이도", ["전체 단계", ...levels], level, (v) => {
        level = v;
        list();
      }),
    );
  main.append(
    el("h3", today ? "Daily Challenge" : "시나리오 도서관 · " + catalog.length),
    filters,
    el(
      "p",
      "교육용 합성 데이터 · 2회 판단 · 실제 투자 권유나 수익성 검증이 아닙니다. 가이드와 힌트 사용은 학습으로 기록합니다.",
    ),
  );
  let startAt = 1,
    endAt = 0,
    visible = 60,
    checkpoint = 90,
    file;
  const upload = el("input");
  upload.type = "file";
  upload.accept = ".csv,.json";
  upload.setAttribute("aria-label", "사용자 데이터");
  upload.onchange = () => {
    operation++;
    file = upload.files[0];
  };
  if (!today)
    main.append(
      fold(
        "내 CSV · JSON으로 자유 실습",
        el(
          "p",
          "평일 KST 09:00–15:29 원본 1분봉 · timestamp, open, high, low, close, volume · 최대 16MB. 이 기기 IndexedDB에 저장합니다.",
        ),
        upload,
        line(
          input("시작 행", "number", 1, (v) => (startAt = v)),
          input("끝 행 (0은 끝까지)", "number", 0, (v) => (endAt = v)),
          input("공개 봉", "number", 60, (v) => (visible = v)),
          input("추가 판단 봉", "number", 90, (v) => (checkpoint = v)),
          btn("파일로 시작", async () => {
            const current = request();
            try {
              if (!file || file.size > 16 * 1024 * 1024)
                throw Error("파일 크기 확인");
              const source = await file.text();
              if (!current()) return;
              const parsed = parseInput(
                source,
                /\.csv$/i.test(file.name) ? "csv" : "json",
              );
              const data = mappedRows(
                parsed,
                guess(parsed.headers),
                "+09:00",
                O,
              ).slice(startAt - 1, endAt || undefined);
              if (
                ![startAt, endAt, visible, checkpoint].every(
                  Number.isInteger,
                ) ||
                startAt < 1 ||
                endAt < 0 ||
                visible < 1 ||
                checkpoint <= visible ||
                checkpoint >= data.length
              )
                throw Error("행 범위와 공개·판단 순서를 확인하세요.");
              if (current()) start(catalog[0], data);
            } catch (e) {
              if (current()) fail(e);
            }
          }),
        ),
      ),
    );
  main.append(grid);
  list();
  async function start(sc, custom) {
    const current = request();
    try {
      const uid = crypto.randomUUID(),
        rows = custom || generate(sc),
        n = custom ? visible : sc.start;
      const selected = choice.def
        ? choice
        : options.find((x) => x.id === sc.strategy);
      const m = custom ? 6 : mode;
      const seen = !custom && exposedHere(sc.id, sc.version);
      const s = {
        uid,
        rev: 0,
        version: 1,
        id: sc.id,
        seed: sc.seed,
        hash: hash(rows),
        custom: !!custom,
        start: n,
        n,
        max: n,
        points: custom ? [n, checkpoint] : sc.points,
        frames: ["15", "60", "5", "D"],
        count: sc.level >= 4 || sc.field === 7 ? 2 : 1,
        layout: "좌우",
        overlay: "SMA",
        type: "일반",
        mode: m,
        speed: 1,
        drawings: [],
        log: [],
        timelineVersion: 1,
        timeline: [],
        trades: [],
        name: selected.name,
        strategy: selected.id || null,
        strategyVersion: selected.version || 1,
        def: validateDefinition({
          ...selected.def,
          name: selected.def.name || selected.name,
        }),
        daily: today ? day : null,
        created: Date.now(),
        retry: seen,
        hints: 0,
        done: false,
      };
      record(s, "start");
      if (m === 0) record(s, "guide");
      if ((await create(s, rows, current)) && current()) openSession(s, rows);
    } catch (e) {
      if (current()) fail(e);
    }
  }
}
async function resume(s) {
  const current = request();
  try {
    const data = s.custom ? await dataset(s.uid) : null;
    if (!current()) return;
    const rows = restore(s, data);
    if (current()) openSession(s, rows);
  } catch (e) {
    if (current()) fail(e);
  }
}
function openSession(s, rows) {
  reset();
  if (s.done) {
    dispose = review(main, s, rows, () => home(byId(s.strategy)));
    markViewed(s, fail);
  } else {
    const current = request();
    const edit = () =>
      training(
        main,
        s,
        rows,
        fail,
        () => openSession(s, rows),
        () => home(),
      );
    if (!navigator.locks) {
      dispose = edit();
      return;
    }
    navigator.locks
      .request("chart-atlas.replay." + s.uid, { ifAvailable: true }, (lock) => {
        if (!current()) return;
        if (!lock) {
          main.append(btn("기록 다시 열기", performancePage));
          fail(Error("다른 탭에서 이 세션을 사용 중입니다."));
          return;
        }
        const saved = historyList().find((x) => x.uid === s.uid);
        if (!saved || saved.rev !== s.rev || saved.done) {
          main.append(btn("기록 다시 열기", performancePage));
          fail(Error("저장 버전이 변경되었습니다."));
          return;
        }
        const stop = edit();
        return new Promise((release) => {
          dispose = () => {
            try {
              stop();
            } finally {
              release();
            }
          };
        });
      })
      .catch((e) => {
        if (current()) fail(e);
      });
  }
}
function performancePage() {
  reset();
  const list = historyList(),
    scores = list.filter(scored);
  const days = new Set(scores.filter((s) => s.daily).map((s) => s.daily));
  let streak = 0;
  while (days.has(dayKey(Date.now() - streak * 86400000))) streak++;
  const week = Array.from({ length: 7 }, (_, i) =>
    dayKey(Date.now() - (6 - i) * 86400000),
  )
    .map((k) => k.slice(5) + (days.has(k) ? " ✓" : " –"))
    .join("   ");
  main.append(
    el("h2", "Performance Academy · 훈련 기록"),
    el("p", "일일 완료 " + days.size + "일 · 연속 " + streak + "일 · " + week),
    el(
      "p",
      "최근 점수 (최신순) " +
        scores
          .slice(0, 10)
          .map((s) => s.score)
          .join(" ← ") +
        " · 소수 사례는 표본 부족. 실제 수익을 보장하지 않습니다.",
    ),
  );
  const cards = group("cards");
  for (const [title, filter] of [
    ["최초 시험", (s) => category(s) === "최초 시험"],
    ["재도전", (s) => s.retry],
    ["가이드·힌트", (s) => !s.retry && (s.hints || s.mode === 0)],
    ...fields.map((v, i) => [v, (s) => catalog[s.id].field === i]),
    ...levels.map((v, i) => [v, (s) => catalog[s.id].level === i + 1]),
  ]) {
    const a = scores.filter(filter);
    if (!a.length) continue;
    const avg = mean(a.map((s) => s.score)),
      card = el("article"),
      bar = el("progress");
    bar.max = 100;
    bar.value = avg;
    card.append(
      el(
        "strong",
        title +
          " · " +
          avg +
          "점 / " +
          a.length +
          "회 " +
          (a.length < 5 ? "표본 부족" : ""),
      ),
      bar,
    );
    cards.append(card);
  }
  const badges = new Set(
    scores.filter((s) => s.score >= 80).map((s) => fields[catalog[s.id].field]),
  );
  main.append(
    el(
      "p",
      "학습 배지 · 80점 이상 · " + ([...badges].join(" / ") || "아직 없음"),
    ),
  );
  const counts = new Map();
  for (const s of scores) counts.set(s.name, (counts.get(s.name) || 0) + 1);
  main.append(
    el(
      "p",
      "자주 연습한 전략 · " +
        [...counts]
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map((x) => x.join(" × "))
          .join(" / "),
    ),
  );
  for (const [min, max] of [
    [0, 49],
    [50, 79],
    [80, 100],
  ]) {
    const sample = scores
      .filter((s) => category(s) === "최초 시험")
      .flatMap((s) => s.log)
      .filter((d) => d.confidence >= min && d.confidence <= max);
    if (sample.length)
      main.append(
        el(
          "p",
          "첫 시도 확신 " +
            min +
            "–" +
            max +
            "% · 구조 판독 기준 충족 " +
            sample.filter((d) => d.grade.checks["구조"]).length +
            " / " +
            sample.length +
            "회 · 예측 확률과 무관",
        ),
      );
  }
  const misses = new Map();
  for (const d of scores.flatMap((s) => s.log))
    for (const [k, v] of Object.entries(d.grade?.checks || {}))
      if (!v) misses.set(k, (misses.get(k) || 0) + 1);
  main.append(
    cards,
    el(
      "p",
      "다시 확인할 항목 · " +
        [...misses]
          .sort((a, b) => b[1] - a[1])
          .map(([k, n]) => k + " " + n + "회")
          .join(" · "),
    ),
  );
  const weak = scores.slice().sort((a, b) => a.score - b.score)[0];
  if (weak) {
    const sc = catalog[weak.id];
    main.append(
      line(
        link(
          "낮은 점수 분야 레슨 · " + fields[sc.field],
          "#/lesson/" + sc.lesson,
        ),
        btn("관련 전략 다시 연습", () => home(byId(sc.strategy))),
      ),
    );
  }
  const upload = el("input");
  upload.type = "file";
  upload.accept = ".json";
  upload.setAttribute("aria-label", "세션 복원");
  upload.onchange = async () => {
    const current = request();
    try {
      const file = upload.files[0];
      if (!file || file.size > 32 * 1024 * 1024)
        throw Error("32MB 이하 JSON 필요");
      const source = await file.text();
      if (!current()) return;
      const { session: s, data, check } = JSON.parse(source);
      if (hash(s) !== check) throw Error("세션 무결성 오류");
      const rows = restore(s, data);
      Object.assign(s, {
        uid: crypto.randomUUID(),
        rev: 0,
        retry: true,
        imported: true,
        mode: 6,
        score: null,
      });
      for (const d of s.log) {
        d.grade = null;
        d.drawingStamp = drawingStamp(s, rows, d.n, d.drawings);
      }
      if ((await create(s, rows, current)) && current()) performancePage();
    } catch (e) {
      if (current()) fail(e);
    }
  };
  main.append(fold("세션 JSON 복원 · 새 실습 사본으로 저장", upload));
  for (const s of list) {
    if (s.bad) {
      main.append(
        line(
          el("p", "손상 또는 버전 불일치 · 원본 보존 " + s.reason),
          btn("원본 저장", () =>
            download("original.json", localStorage.getItem(s.bad)),
          ),
        ),
      );
      continue;
    }
    main.append(
      group(
        "line strip",
        el(
          "strong",
          (s.daily || new Date(s.updated).toLocaleDateString()) +
            " · " +
            (s.custom ? "내 데이터" : fields[catalog[s.id].field]) +
            " / " +
            modes[s.mode],
        ),
        el(
          "span",
          category(s) +
            " · " +
            (s.done
              ? s.score == null
                ? "미채점"
                : s.score + "점"
              : s.n + "봉") +
            " · " +
            s.name,
        ),
        btn(s.done ? "복기 열기" : "계속 훈련", () => resume(s)),
        btn("세션 JSON", async () => {
          const current = request();
          try {
            const data = s.custom ? await dataset(s.uid) : null;
            if (!current()) return;
            download(
              "replay.json",
              JSON.stringify({
                session: s,
                check: hash(s),
                data,
              }),
            );
          } catch (e) {
            if (current()) fail(e);
          }
        }),
      ),
    );
  }
}
