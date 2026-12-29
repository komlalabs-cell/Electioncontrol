import test from "node:test";
import assert from "node:assert/strict";
import { apply, view, sample, balance } from "./model.js";
let d = sample(),
  a = { id: "A-017", role: "Agent" },
  f = { id: "F", role: "Accountant" };
test("role isolation", () => {
  assert.equal(view(d, a).visits.length, 1);
  assert.throws(() => apply(d, a, { type: "start", visit: "VIS-044" }));
  assert.throws(() =>
    apply(d, a, { type: "review", id: d.money.at(-1).id, status: "Approved" }),
  );
  assert.throws(() =>
    apply(d, { role: "Candidate" }, { type: "chat", body: "x" }),
  );
});
test("reconcile outstanding", () => {
  assert.equal(balance(view(d, a).money).Outstanding, 2500);
  assert.equal(balance(view(d, a).money).Unallocated, 1250);
});
test("evidence required", () =>
  assert.throws(() =>
    apply(d, a, { type: "finish", visit: "VIS-042", notes: "done" }),
  ));
test("no self approval", () => {
  apply(d, f, {
    type: "money",
    category: "Advance",
    amount: 100,
    method: "Cash",
    vendor: "A17",
    visit: "VIS-042",
  });
  assert.throws(() =>
    apply(d, f, { type: "review", id: d.money[0].id, status: "Approved" }),
  );
});
test("only admin publishes; no credential in views", () => {
  let d = sample();
  d.staff[0].token = "private";
  let x = { type: "notice", title: "Test", body: "Update" };
  assert.throws(() => apply(d, a, x));
  apply(d, { role: "Admin", id: "owner" }, x);
  assert.equal(d.notices.length, 1);
  assert.equal(view(d, a).staff[0].token, undefined);
});
