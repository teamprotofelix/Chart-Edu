import { paintProjection } from "../observatory/extras.mjs";
import { el, fold, select } from "./ui.mjs";
import { observatory as O } from "../observatory/core.mjs";
import { createDrawingController } from "../observatory/drawings.mjs";
export const fmt = (v) => (Number.isFinite(v) ? v.toFixed(2) : "—");
export const time = (t) =>
  new Date(t + 32400000).toISOString().slice(5, 16).replace("T", " ");
export function charts(root, s, onChange) {
  const grid = root.querySelector(".panes"),
    readout = root.querySelector(".cursor");
  const canvases = Array.from({ length: 4 }, (_, i) => {
    const wrap = document.createElement("div"),
      c = document.createElement("canvas");
    c.tabIndex = 0;
    c.setAttribute("role", "img");
    wrap.append(document.createElement("small"), c);
    grid.append(wrap);
    return c;
  });
  let p,
    anchor = null,
    offset = 0,
    span = 65,
    views = [],
    markers = [];
  const draw = createDrawingController(
    root,
    canvases[0],
    () => {
      s.drawings = draw.snapshot();
      paint();
      onChange();
    },
    "ra-d-",
    true,
  );

  draw.restore(s.drawings);
  const c3 = el("canvas"),
    info = el("p");
  let kind = "가격·거래량";
  const kinds = {
    "가격·거래량": "price",
    이동평균: "ma",
    변동성: "volatility",
    "가격대 거래량": "volume",
  };
  const projection = fold(
    "3D 관측 · 확정 15분봉",
    select("관측 축", Object.keys(kinds), kind, (v) => {
      kind = v;
      project();
    }),
    c3,
    info,
  );
  root.append(projection);
  function project() {
    if (p && projection.open)
      paintProjection({
        latest: p.frame("15"),
        root,
        kind: kinds[kind],
        O,
        c3,
        info,
      });
  }
  projection.ontoggle = project;
  function paint() {
    project();

    if (!p) return;
    grid.classList.toggle("stack", s.layout === "상하");
    canvases.forEach((canvas, i) => {
      canvas.parentNode.hidden = i >= s.count;
    });
    // Paint primary pane last. Drawing hit testing belongs to it.
    for (let i = s.count - 1; i >= 0; i--) {
      const canvas = canvases[i],
        tf = s.frames[i],
        all = p.frame(tf),
        full = O.transform(all, s.type);
      const first = Math.max(
          0,
          full.length - span - Math.min(offset, full.length - 1),
        ),
        b = full.slice(first, first + span);
      const width = canvas.clientWidth,
        height = 320,
        dpr = Math.min(2, devicePixelRatio);
      if (!width) continue;
      if (
        canvas.width !== Math.round(width * dpr) ||
        canvas.height !== Math.round(height * dpr)
      ) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#0d2136";
      ctx.fillRect(0, 0, width, height);
      const series = (
        p.series
          ? p.series(tf, s.overlay)
          : O.indicator(s.overlay, all, 20, window.ATLAS_MATH)
      ).slice(first, first + b.length);
      const values = series.filter(Number.isFinite);
      const min = Math.min(...b.map((x) => x.l), ...values),
        max = Math.max(...b.map((x) => x.h), ...values),
        pad = (max - min || max) * 0.08;
      const lo = Math.max(1e-9, min - pad),
        hi = max + pad,
        left = 6,
        right = width - 64,
        step = (right - left) / b.length;
      const Y = (v) => 20 + (220 * (hi - v)) / (hi - lo),
        X = (j) => left + (j + 0.5) * step;
      views[i] = { b, full, first, left, right, step, Y, hi, lo };
      const line = (x, y, a, z, color) => {
        ctx.strokeStyle = color;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(a, z);
        ctx.stroke();
      };
      ctx.font = "11px monospace";
      for (let j = 0; j <= 4; j++) {
        const y = 20 + 55 * j;
        line(left, y, right, y, "#233c52");
        ctx.fillStyle = "#c4d5e4";
        ctx.fillText(fmt(hi - (j * (hi - lo)) / 4), right + 4, y + 4);
      }
      const vol = Math.max(1, ...b.map((x) => x.v || 0));
      b.forEach((x, j) => {
        const color = x.c >= x.o ? "#45d7be" : "#ff8580",
          a = X(j),
          w = Math.max(1, step * 0.68);
        line(a, Y(x.h), a, Y(x.l), color);
        ctx.fillStyle = color;
        ctx.globalAlpha = x.partial ? 0.55 : 1;
        ctx.fillRect(
          a - w / 2,
          Math.min(Y(x.o), Y(x.c)),
          w,
          Math.max(1, Math.abs(Y(x.c) - Y(x.o))),
        );
        ctx.globalAlpha = 0.5;
        ctx.fillRect(a - w / 2, 292, w, (-42 * x.v) / vol);
        ctx.globalAlpha = 1;
        if (j && Number.isFinite(series[j - 1]) && Number.isFinite(series[j]))
          line(X(j - 1), Y(series[j - 1]), a, Y(series[j]), "#ffd580");
        if (anchor != null && anchor >= x.t && anchor < x.end)
          line(a, 12, a, 294, "white");
        for (const m of markers)
          if (m.t >= x.t && m.t < x.end) {
            ctx.fillStyle = "#ffdd88";
            ctx.fillText(m.label, a, 12);
            line(a, 17, a, 242, "#ffdd88");
          }
      });
      draw.paint(ctx, views[i]);
      ctx.fillStyle = "#c4d5e4";
      ctx.fillText(time(b[0].last), 6, 310);
      ctx.fillText(time(b.at(-1).last), width - 96, 310);
      const last = b.at(-1),
        desc =
          tf +
          " · " +
          b.length +
          "봉 · " +
          (last.partial ? "미확정" : "확정") +
          " · " +
          (last.c >= last.o ? "▲ " : "▼ ") +
          fmt(last.c) +
          " · " +
          s.overlay +
          "20 " +
          fmt(series.at(-1));
      canvas.previousSibling.textContent = desc;
      canvas.setAttribute("aria-label", desc + " · 좌우 키로 탐색");
    }
  }
  function cross(i, j) {
    const v = views[i],
      b = v.b[Math.max(0, Math.min(j, v.b.length - 1))];
    anchor = b.last;
    readout.textContent =
      time(anchor) +
      " KST · 시 " +
      fmt(b.o) +
      " 고 " +
      fmt(b.h) +
      " 저 " +
      fmt(b.l) +
      " 종 " +
      fmt(b.c) +
      " 거래량 " +
      (b.v ?? "없음");
    paint();
  }
  canvases.forEach((c, i) => {
    const touches = new Map();
    let lastX, dist;
    const index = (e) =>
      Math.floor(
        (e.clientX - c.getBoundingClientRect().left - 6) / views[i].step,
      );
    c.onpointerdown = (e) => {
      if (!i && draw.handle(e)) return;
      c.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, e.clientX);
      lastX = e.clientX;
      cross(i, index(e));
    };
    c.onpointermove = (e) => {
      if (!touches.has(e.pointerId)) return;
      touches.set(e.pointerId, e.clientX);
      if (touches.size === 2) {
        const [a, b] = touches.values(),
          d = Math.abs(a - b);
        if (dist && d)
          span = Math.min(240, Math.max(10, Math.round((span * dist) / d)));
        dist = d;
      } else if (Math.abs(lastX - e.clientX) > views[i].step) {
        offset = Math.min(
          views[i].full.length - 1,
          Math.max(0, offset + Math.round((e.clientX - lastX) / views[i].step)),
        );
        lastX = e.clientX;
      }
      cross(i, index(e));
    };
    c.onlostpointercapture =
      c.onpointerup =
      c.onpointercancel =
        (e) => {
          touches.delete(e.pointerId);
          dist = null;
        };
    c.onkeydown = (e) => {
      if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        const v = views[i],
          j = v.b.findIndex((x) => x.t <= anchor && anchor < x.end);
        cross(
          i,
          (j < 0 ? v.b.length - 1 : j) + (e.key === "ArrowLeft" ? -1 : 1),
        );
      }
    };
  });
  const resize = new ResizeObserver(() => paint());
  resize.observe(grid);
  return {
    update(next, marks = []) {
      if (p?.asOf !== next.asOf) {
        anchor = null;
        offset = 0;
        readout.textContent = "차트 선택 또는 ← → 키로 시세 확인";
      }
      p = next;
      markers = marks;
      draw.setRange([p.raw[0], p.raw.at(-1)]);
      paint();
    },
    get anchor() {
      return anchor;
    },
    reset(all = false) {
      span = all ? p.frame(s.frames[0]).length : 65;
      offset = 0;
      paint();
    },
    destroy() {
      resize.disconnect();
    },
    draw,
  };
}
