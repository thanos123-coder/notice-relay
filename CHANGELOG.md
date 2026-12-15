# Changes

## 0.2.0 · 15 December 2026

Added a bounded forward search that can repair provisional calendars or establish an impossibility under the supplied rules.

Three dependent jobs need three distinct days even with ten slots per day. The example uses days 3, 5 and 8.

Added a displacement report for a feasible alternate schedule, separating rescheduled jobs from newly placed ones.

Reordering a two-day plan moves one upgrade earlier and one later, then schedules the previously blocked prerequisite. An impossible plan has no change summary.

Added file column mapping, row-level comparisons, redo, sortable results, static HTML reports and CLI comparisons. The original workspace schema is unchanged.

## 0.1.0 · Initial local edition

Work backward from deprecation dates through dependency chains and scarce customer upgrade windows. Includes offline editing, example inputs, CLI, result exports and automated checks.
