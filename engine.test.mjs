import test from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("strict chain", () => {
  const x = structuredClone(example);
  assert.deepEqual(
    analyze(x).appointments.map((r) => r.day),
    [3, 5, 8],
  );
});
test("same day excluded", () => {
  const x = structuredClone(example);
  x.slots = [{ day: 8, capacity: 3 }];
  assert.equal(analyze(x).blocked.length, 2);
});
test("cycle", () => {
  const x = structuredClone(example);
  x.jobs[0].after = "adapter";
  assert.equal(analyze(x).appointments.length, 0);
});

test("Missing prerequisites mark all dependent appointments but leave independent work alone", () => {
  const x = structuredClone(example);
  x.jobs[2].due = 7;
  x.jobs.push({ id: "separate", due: 8, after: "" });
  const y = analyze(x);
  assert.deepEqual(
    y.appointments.map((r) => [r.id, r.status, r.missingPrerequisite]),
    [
      ["adapter", "provisional", "db"],
      ["app", "provisional", "db"],
      ["separate", "scheduled", ""],
    ],
  );
});

test("strict earlier-day dependencies cannot fit in two broad windows", () => {
  const x = structuredClone(example);
  x.slots = [
    { day: 1, capacity: 10 },
    { day: 2, capacity: 10 },
  ];
  const y = analyze(x);
  assert.equal(y.feasibility[0].status, "impossible");
  assert.deepEqual(y.alternate, []);
});
test("an independent upgrade can move to the second day to repair a reverse tie", () => {
  const x = {
    jobs: [
      { id: "C", due: 2, after: "" },
      { id: "B", due: 2, after: "A" },
      { id: "A", due: 2, after: "" },
    ],
    slots: [
      { day: 1, capacity: 1 },
      { day: 2, capacity: 2 },
    ],
  };
  const y = analyze(x);
  assert.equal(y.feasibility[0].status, "feasible");
  assert.equal(y.alternate.find((a) => a.id === "A").day, 1);
});
test("an otherwise sound provisional schedule can be reordered", () => {
  const x = {
    jobs: [
      { id: "other", due: 2, after: "" },
      { id: "tail", due: 2, after: "head" },
      { id: "head", due: 1, after: "" },
    ],
    slots: [
      { day: 0, capacity: 1 },
      { day: 1, capacity: 1 },
      { day: 2, capacity: 1 },
    ],
  };
  x.jobs[1].due = 2;
  const y = analyze(x);
  assert.equal(y.feasibility[0].status, "feasible");
  for (let j of x.jobs) assert.ok(y.alternate.find((r) => r.id === j.id).day <= j.due);
  x.jobs[2].after = "tail";
  assert.equal(analyze(x).feasibility[0].reason, "dependency cycle");
});
test("full calendars beyond the search cap remain confirmed by a valid witness", () => {
  const y = analyze(example);
  assert.equal(y.feasibility[0].status, "feasible");
  assert.deepEqual(
    y.alternate.map((r) => r.day),
    [3, 5, 8],
  );
});

test("displacement excludes newly placed upgrades and counts moves both ways", () => {
  const x = {
    jobs: [
      { id: "other", due: 2, after: "" },
      { id: "tail", due: 2, after: "head" },
      { id: "head", due: 1, after: "" },
    ],
    slots: [
      { day: 1, capacity: 2 },
      { day: 2, capacity: 1 },
    ],
  };
  const r = analyze(x);
  assert.deepEqual(r.impact, [{ unchanged: 0, displaced: 2, earlier: 1, later: 1, newlyPlaced: 1 }]);
  assert.equal(r.changes.find((row) => row.id === "head").previous, "");
  assert.equal(r.changes.find((row) => row.id === "tail").shift, 1);
  assert.deepEqual(analyze(example).changes, []);
  x.slots[0].capacity = 0;
  assert.deepEqual(analyze(x).impact, []);
});

test("list references cannot silently select another jobs identifier", () => {
  for (const bad of ["ref ", "ref,part", " ref"]) {
    const x = structuredClone(example);
    x.jobs[0].id = bad;
    assert.throws(() => analyze(x), /commas|spaces/);
  }
});
