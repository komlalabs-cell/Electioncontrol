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
test("agent schedules own visit and writes a note",()=>{
let r=sample()
apply(r,a,{type:'visit',agent:a.id,day:'2026-12-30',time:'09:00',site:'Office'})
let v=r.visits.at(-1)
assert.equal(v.status,'Scheduled')
apply(r,a,{type:'note',visit:v.id,notes:'Ready'})
assert.equal(v.log[0].text,'Ready')
assert.throws(()=>apply(r,a,{type:'note',visit:'VIS-043',notes:'Test'}))
})
import {recordScore,rank} from './scoring.js'
test('retry only improves a result when its penalty is overcome',()=>{
 const p={n:1,alias:'A'}
 recordScore(p,10,5300)
 const original=rank(p)
 p.n=2
 assert.equal(recordScore(p,10,5000),5750)
 assert.equal(rank(p),original)
 p.n=3
 assert.equal(recordScore(p,10,4000),5200)
 assert(rank(p)<original)
 p.n=4
 recordScore(p,9,100)
 assert.equal(p.bestAttempt,3)
 recordScore(p,11,9000)
 assert.equal(p.best,11)
})
