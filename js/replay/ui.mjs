export const el = (tag, txt = "", cls = "") => {
  let n = document.createElement(tag);
  n.textContent = txt;
  n.className = cls;
  return n;
};
export function group(cls, ...nodes) {
  const n = el("div", "", cls);
  n.append(...nodes);
  return n;
}
export const line = (...nodes) => group("line", ...nodes);
export function btn(txt, fn, primary = false) {
  const b = el("button", txt, primary ? "primary" : "");
  b.onclick = fn;
  return b;
}
export function link(txt, url) {
  const a = el("a", txt);
  a.href = url;
  return a;
}
export function select(title, options, value, change) {
  const l = el("label", title),
    s = el("select");
  s.setAttribute("aria-label", title);
  options.forEach((v) => s.add(new Option(v, v)));
  s.value = value;
  s.onchange = () => change(s.value);
  l.append(s);
  return l;
}
export function input(title, type, value, change) {
  const l = el("label", title),
    s = el("input");
  s.type = type;
  s.value = value;
  s.maxLength = 500;
  s.oninput = () => change(type === "number" ? Number(s.value) : s.value);
  l.append(s);
  return l;
}
export function fold(label, ...nodes) {
  const d = el("details");
  d.append(el("summary", label), ...nodes);
  return d;
}
export function download(name, text, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type })),
    a = link("", url);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
