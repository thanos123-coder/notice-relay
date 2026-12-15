# Notice Relay

Engineering and data · Product report · Version 0.2.0 · 15 December 2026

**Work backward from deprecation dates through dependency chains and scarce customer upgrade windows.**

## Who would open it

A customer migration team needs the database upgraded before an adapter and the adapter before an app. With an app deadline on day 8 and slots on days 3, 5 and 8, scheduling a shared team twice would miss the cutoff.

## Distinguish a bad ordering from impossibility

The reverse heuristic schedules near deadlines and marks downstream work provisional if an earlier prerequisite is missed. A feasible calendar can still be missed by an unfortunate choice between independent requests. Operators need to distinguish a poor ordering from a genuinely insufficient calendar.

Added a bounded forward search that can repair provisional calendars or establish an impossibility under the supplied rules.

Select `feasibility` in **Results**. Inspect the reason before asking for more capacity. A feasible result supplies every job and its day in alternate. Unverified means the bounded search could not settle the question.

**Worked example** — Three dependent jobs need three distinct days even with ten slots per day. The example uses days 3, 5 and 8.

## Research and comparison

* [RFC 9745 · Deprecation HTTP response header](https://www.rfc-editor.org/rfc/rfc9745.html) — Deprecation and sunset convey different information. Notice of deprecation alone does not supply a mandatory last operating day.

* [RFC 8594 · Sunset HTTP header](https://www.rfc-editor.org/rfc/rfc8594.html) — A sunset timestamp signals when a resource is expected to become unresponsive. A team must translate that operational information into an explicit migration deadline.

Protocol information helps establish deadlines. The actual work also depends on customer slots and predecessor relationships. The original reverse plan is a useful proposal, but a missed appointment in that proposal is not proof that all schedules fail.

## Design and verification for version 0.2

Add an independent bounded feasibility pass for small calendars. Provide a complete alternate schedule when one exists. Clearly distinguish a confirmed feasible calendar, a proven impossibility in the model and an unresolved search limit.

Traverse slots in time order using a completed-job bitmask. For each distinct day, select eligible jobs whose prerequisites were completed on earlier days. Require all due jobs to finish by their cutoff, prune equivalent states and reconstruct one full schedule. Limit jobs, days and visited transitions, and identify cycles independently.

**Check this case** — The three-step sample has a valid plan on days 3, 5 and 8. Two available days cannot host that chain even if each has capacity ten. With jobs A then B plus independent C, all due on day 2, capacities one then two require A on day 1 and B and C on day 2. A search cap is never proof of impossibility.

Each upgrade consumes a single slot. Dependencies require a strictly earlier day. Capacity is shared and the calendar ignores travel, customer-specific availability and duration beyond one slot.

**Implementation limits** — A new search is limited to 16 jobs, 40 active days and 400,000 transitions. Every job uses one slot and every prerequisite requires an earlier day.

## Follow-up review

Added a displacement report for a feasible alternate schedule, separating rescheduled jobs from newly placed ones.

Check impact to estimate how many owners need an updated date. Use changes to find earlier and later commitments, the shift in days and jobs with no previous slot.

**Regression case** — Reordering a two-day plan moves one upgrade earlier and one later, then schedules the previously blocked prerequisite. An impossible plan has no change summary.

The alternate schedule proves feasibility when found. It does not minimize displaced appointments or use calendars outside the supplied days.

## Alternate example · The app deadline moves forward

Bring the app deadline forward to day 7. The app takes day 5 and the adapter takes day 3, making the plan provisional because the database needs an earlier slot.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `summary` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Follow the missing prerequisite on each provisional appointment. A dependent job can have a reserved date while an earlier step still needs a slot.

## Why build a separate tool

Reserve the latest available appointments in a backward scheduling pass and show the downstream constraint behind a missed deadline.

Try that task with [changesets/changesets](https://github.com/changesets/changesets) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`deprecation migration stars:>=1000`](https://github.com/search?type=repositories&q=deprecation+migration+stars%3A%3E%3D1000) returned 1 of up to 12 leads. [`dependency scheduling stars:1..999`](https://github.com/search?type=repositories&q=dependency+scheduling+stars%3A1..999) returned 5 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`jobs`** — id names one change, due is the latest day and after lists comma-separated prerequisite IDs. The id field cannot contain commas or leading or trailing whitespace.

* **`slots`** — day is unique and capacity gives the number of changes the team can perform.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Plan backwards from terminal jobs. Enforce strictly earlier days for prerequisites. Choose a ready job with a tight deadline and reserve the latest unused slot within its bound. Record blocking dependencies and unscheduled work.

## What to do with the result

Use the appointment list and blocker log to request another window. Try extra capacity on a constrained day and compare the entire chain.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`jobs`** — `id` (string), `due` (number), `after` (string)

* **`slots`** — `day` (number), `capacity` (number)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`summary`** · 1 → 1 rows. `status`, `unresolved`.

* **`appointments`** · 3 → 2 rows. `id`, `day`, `latest`, `successors`, `status`, `missingPrerequisite`.

* **`blocked`** · 0 → 1 rows. `id`, `reason`, `successors`.

* **`calendar`** · 3 → 3 rows. `day`, `free`.

* **`feasibility`** · 1 → 1 rows. `status`, `reason`, `probes`.

* **`alternate`** · 3 → 0 rows. `id`, `day`.

* **`changes`** · 0 → 0 rows. Empty in both examples.

* **`impact`** · 1 → 0 rows. `unchanged`, `displaced`, `earlier`, `later`, `newlyPlaced`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

One job takes one slot. Greedy assignment can miss an alternative. A partial plan is provisional and must be rechecked end to end.

## Acceptance cases

A three-step chain fits days 3, 5 and 8. Two steps cannot share a single day. Cycles remain unscheduled.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Strict chain
* Same day excluded
* Cycle
* Missing prerequisites mark all dependent appointments but leave independent work alone
* Strict earlier-day dependencies cannot fit in two broad windows
* An independent upgrade can move to the second day to repair a reverse tie
* An otherwise sound provisional schedule can be reordered
* Full calendars beyond the search cap remain confirmed by a valid witness
* Displacement excludes newly placed upgrades and counts moves both ways
* List references cannot silently select another jobs identifier

## Pilot before broader release

Compare appointments with an earlier migration calendar and count deadline conflicts caught before invitations.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
