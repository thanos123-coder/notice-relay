# Notice Relay

Work backward from deprecation dates through dependency chains and scarce customer upgrade windows.

A customer migration team needs the database upgraded before an adapter and the adapter before an app. With an app deadline on day 8 and slots on days 3, 5 and 8, scheduling a shared team twice would miss the cutoff.

## Distinguish a bad ordering from impossibility

Added a bounded forward search that can repair provisional calendars or establish an impossibility under the supplied rules. Three dependent jobs need three distinct days even with ten slots per day. The example uses days 3, 5 and 8.

Added a displacement report for a feasible alternate schedule, separating rescheduled jobs from newly placed ones.

![Notice Relay offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `feasibility` in Results. Inspect the reason before asking for more capacity. A feasible result supplies every job and its day in alternate. Unverified means the bounded search could not settle the question.

Check impact to estimate how many owners need an updated date. Use changes to find earlier and later commitments, the shift in days and jobs with no previous slot.

A new search is limited to 16 jobs, 40 active days and 400,000 transitions. Every job uses one slot and every prerequisite requires an earlier day. The alternate schedule proves feasibility when found. It does not minimize displaced appointments or use calendars outside the supplied days.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The app deadline moves forward** — Bring the app deadline forward to day 7. The app takes day 5 and the adapter takes day 3, making the plan provisional because the database needs an earlier slot.

Choose **Compare examples** to load the second case and inspect `summary`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Follow the missing prerequisite on each provisional appointment. A dependent job can have a reserved date while an earlier step still needs a slot.

## Input reference

- **`jobs`** · id names one change, due is the latest day and after lists comma-separated prerequisite IDs. The id field cannot contain commas or leading or trailing whitespace.
  
  Headers — `id`, `due`, `after`
- **`slots`** · day is unique and capacity gives the number of changes the team can perform.
  
  Headers — `day`, `capacity`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `summary` · 1 sample rows
- `appointments` · 3 sample rows
- `blocked` · 0 sample rows
- `calendar` · 3 sample rows
- `feasibility` · 1 sample rows
- `alternate` · 3 sample rows
- `changes` · 0 sample rows
- `impact` · 1 sample rows

First row of `feasibility` from the included example

```json
{
  "status": "feasible",
  "reason": "original schedule completes every job",
  "probes": 0
}
```

Use the appointment list and blocker log to request another window. Try extra capacity on a constrained day and compare the entire chain.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv feasibility
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace jobs=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `notice-relay --demo`. Remove it with `npm uninstall --global notice-relay`.

## Method and limits

Plan backwards from terminal jobs. Enforce strictly earlier days for prerequisites. Choose a ready job with a tight deadline and reserve the latest unused slot within its bound. Record blocking dependencies and unscheduled work.

One job takes one slot. Greedy assignment can miss an alternative. A partial plan is provisional and must be rechecked end to end.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
