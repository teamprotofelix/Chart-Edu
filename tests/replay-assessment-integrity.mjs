import assert from "node:assert/strict";
import * as A from "../js/replay/assessment.mjs";
import { fixture } from "./replay-fixture.mjs";
const { s } = fixture();
for (const exposure of [
  { mode: 0 },
  { hints: 1 },
  { events: [{ kind: "strategy" }] },
  { done: true },
  { max: s.start + 1 },
]) {
  const prior = { ...s, ...exposure };
  for (const id of [20, 21, 22]) assert(A.wasExposed([prior], id, 1));
  assert(!A.wasExposed([prior], 23, 1));
  assert(!A.wasExposed([prior], 20, 2));
  assert(!A.wasExposed([{ ...prior, imported: true }], 20, 1));
}
assert(!A.wasExposed([s], 20, 1));
console.log("PASS exposure, shared history, version and imports");
