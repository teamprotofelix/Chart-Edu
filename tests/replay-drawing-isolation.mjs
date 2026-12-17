import assert from "node:assert/strict";
import { fixture, math } from "./replay-fixture.mjs";
import * as store from "../js/replay/store.mjs";
for (const id of [20, 21, 22]) {
  const { s, d, rows } = fixture(id);
  const shape = (t) => ({
    kind: "horizontal",
    points: [{ t, p: 100 }],
    hidden: false,
    locked: false,
    label: "",
    color: "#abc123",
  });
  s.drawings = [shape(rows[s.n].t)];
  assert.throws(() => store.restore(s, null, math));
  s.drawings = [shape(rows[s.n - 1].t)];
  const stamp = store.drawingStamp(s, rows, s.n, s.drawings);
  for (const other of [{ uid: "new" }, { version: 2 }, { hash: 0 }])
    assert.notEqual(
      stamp,
      store.drawingStamp({ ...s, ...other }, rows, s.n, s.drawings),
    );
  assert.notEqual(stamp, store.drawingStamp(s, rows, s.n + 1, s.drawings));
  s.drawingStamp = stamp;
  s.drawings[0].points[0].p = 200;
  assert.throws(() => store.restore(s, null, math));
}
console.log("PASS session and disclosure-specific drawing provenance");
