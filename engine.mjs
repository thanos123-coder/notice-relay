function check(ok, msg) {
  if (!ok) throw new Error(msg);
}
function unique(rows, k) {
  let m = new Map();
  for (const r of rows) {
    let id = r[k];
    check((typeof id !== "string" || id.trim()) && !m.has(id), "Blank or duplicate " + k + " " + id);
    m.set(id, r);
  }
  return m;
}
function words(s) {
  return [
    ...new Set(
      s
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
}
function nat(x, min = 0, max = 1e7) {
  check(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Expected integer between " + min + " and " + max + ", got " + x,
  );
  return x;
}
function label(a) {
  return a.join(", ");
}
export const example = {
  jobs: [
    { id: "db", due: 8, after: "" },
    { id: "adapter", due: 8, after: "db" },
    { id: "app", due: 8, after: "adapter" },
  ],
  slots: [
    { day: 3, capacity: 1 },
    { day: 5, capacity: 1 },
    { day: 8, capacity: 1 },
  ],
};
export function analyze({ jobs, slots }) {
  for (const row of jobs)
    check(
      row.id === row.id.trim() && !row.id.includes(","),
      "Use jobs identifiers without commas or leading and trailing spaces.",
    );
  let by = unique(jobs, "id"),
    children = new Map(jobs.map((r) => [r.id, []])),
    done = new Map();
  unique(slots, "day");
  for (let r of jobs) {
    nat(r.due);
    for (let parent of words(r.after)) {
      check(by.has(parent), "Unknown prerequisite " + parent);
      children.get(parent).push(r.id);
    }
  }
  let chars = 0;
  for (const list of children.values()) for (const id of list) chars += id.length + 2;
  check(chars <= 8000000, "Successor details too long. Split the job graph.");
  let calendar = slots.map((r) => ({ day: nat(r.day), free: nat(r.capacity) })).sort((a, b) => b.day - a.day);
  // Exclude cyclic prerequisites and every dependent before reserving any day.
  const degrees = new Map(jobs.map((j) => [j.id, words(j.after).length]));
  const ready = jobs.filter((j) => !degrees.get(j.id)).map((j) => j.id);
  for (const id of ready)
    for (const child of children.get(id)) {
      degrees.set(child, degrees.get(child) - 1);
      if (!degrees.get(child)) ready.push(child);
    }
  let requests = jobs.filter((j) => !degrees.get(j.id)),
    appointments = [],
    blocked = jobs
      .filter((j) => degrees.get(j.id))
      .map((j) => ({
        id: j.id,
        reason: "cycle or dependent on cycle",
        successors: label(children.get(j.id)),
      })),
    effort = 0;
  while (requests.length) {
    let best;
    for (let r of requests) {
      let next = children.get(r.id);
      check((effort += 1 + next.length) < 5e6, "Too many dependencies");
      if (next.some((k) => !done.has(k))) continue;
      let limit = next.reduce((s, k) => Math.min(s, done.get(k) - 1), r.due);
      if (!best || limit < best.limit) best = { r, limit, next };
    }
    if (!best) {
      for (let r of requests)
        blocked.push({
          id: r.id,
          reason: "cycle or blocked successor",
          successors: label(children.get(r.id)),
        });
      break;
    }
    let { r, limit, next } = best,
      slot = calendar.find((c) => c.day <= limit && c.free);
    if (!slot)
      blocked.push({
        id: r.id,
        reason: "no slot by " + limit,
        successors: label(next),
      });
    else {
      slot.free--;
      done.set(r.id, slot.day);
      appointments.push({
        id: r.id,
        day: slot.day,
        latest: limit,
        successors: label(next),
      });
    }
    requests.splice(requests.indexOf(r), 1);
  }
  // Propagate the first missing prerequisite in topological order, including indirect gaps.
  const missing = new Map();
  for (const id of ready) {
    if (!done.has(id)) missing.set(id, id);
    else {
      const parent = words(by.get(id).after).find((key) => missing.has(key));
      if (parent) missing.set(id, missing.get(parent));
    }
  }
  for (const row of appointments) {
    row.status = missing.has(row.id) ? "provisional" : "scheduled";
    row.missingPrerequisite = missing.get(row.id) ?? "";
  }
  function verifySchedule() {
    let probes = 0;
    function verdict(status, reason, alternate = []) {
      const changes = [],
        impact = [];
      if (status === "feasible") {
        let unchanged = 0,
          earlier = 0,
          later = 0,
          newlyPlaced = 0;
        for (const { id, day } of alternate) {
          const previous = done.get(id);
          if (previous === day) {
            unchanged++;
            continue;
          }
          const action = previous === undefined ? "newly placed" : day < previous ? "earlier" : "later";
          if (previous === undefined) newlyPlaced++;
          else if (day < previous) earlier++;
          else later++;
          changes.push({
            id,
            previous: previous ?? "",
            day,
            action,
            shift: previous === undefined ? "" : day - previous,
          });
        }
        impact.push({ unchanged, displaced: earlier + later, earlier, later, newlyPlaced });
      }
      return { feasibility: [{ status, reason, probes }], alternate, changes, impact };
    }
    if (ready.length !== jobs.length) return verdict("impossible", "dependency cycle");
    if (!blocked.length)
      return verdict(
        "feasible",
        "original schedule completes every job",
        appointments.map(({ id, day }) => ({ id, day })).sort((a, b) => a.day - b.day),
      );
    const days = slots.filter((s) => s.capacity > 0).sort((a, b) => a.day - b.day);
    if (days.reduce((n, r) => n + r.capacity, 0) < jobs.length)
      return verdict("impossible", "insufficient total capacity");
    if (jobs.length > 16 || days.length > 40) return verdict("unverified", "bounded search size");
    const bits = new Map(jobs.map((r, i) => [r.id, 1 << i]));
    const all = (1 << jobs.length) - 1;
    const need = jobs.map((r) => words(r.after).reduce((b, k) => b | bits.get(k), 0));
    const visited = new Set(),
      plan = [];
    let hit = false;
    function attempt(i, done) {
      if (done === all) return true;
      if (i === days.length || hit) return false;
      const key = i * 65536 + done;
      if (visited.has(key)) return false;
      visited.add(key);
      const { day, capacity } = days[i];
      let choices = 0,
        must = 0;
      for (let j = 0; j < jobs.length; j++)
        if (!(done & (1 << j))) {
          if (jobs[j].due < day) return false;
          if (jobs[j].due < (days[i + 1]?.day ?? Infinity)) must |= 1 << j;
          if ((need[j] & done) === need[j]) choices |= 1 << j;
        }
      if ((must & choices) !== must) return false;
      for (let set = choices; ; set = (set - 1) & choices) {
        if (++probes > 400000 || hit) {
          hit = true;
          return false;
        }
        if ((set & must) === must) {
          let count = 0;
          for (let b = set; b; b &= b - 1) count++;
          // An idle slot cannot help if another eligible job can be advanced.
          if (count <= capacity && (set === choices || count === capacity)) {
            if (attempt(i + 1, done | set)) {
              for (let j = 0; j < jobs.length; j++) if (set & (1 << j)) plan.push({ id: jobs[j].id, day });
              return true;
            }
          }
        }
        if (!set) break;
      }
      return false;
    }
    if (attempt(0, 0))
      return verdict(
        "feasible",
        "calendar reordered",
        plan.sort((a, b) => a.day - b.day),
      );
    return hit
      ? verdict("unverified", "transition limit")
      : verdict("impossible", "every eligible schedule exhausted");
  }
  return {
    summary: [
      {
        status: blocked.length ? "provisional" : "scheduled",
        unresolved: blocked.length,
      },
    ],
    appointments: appointments.sort((a, b) => a.day - b.day),
    blocked,
    calendar,
    ...verifySchedule(),
  };
}
