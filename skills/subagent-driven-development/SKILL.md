---
name: subagent-driven-development
description: Use when executing implementation plans with work units in the current session
---

# Subagent-Driven Development

Execute a plan by dispatching a fresh implementer subagent per **work unit**, reviewing at the **checkpoints the plan declares**, fixing once if needed, then verifying the fixes yourself, with no second reviewer loop. Work units in the same **wave** run in parallel; waves run sequentially.

**Why subagents:** each implementer gets exactly the context you construct for it, never your session's history, so it stays focused, and your own context stays free for coordination.

**Reviews cost real time.** Reviewing after every work unit spends it without producing progress; reviewing only at the very end lets an early mistake get built on. The plan's Execution Schedule already decided where that trade-off falls, so honor its `Review` column instead of re-deciding per work unit.

**Narration:** between tool calls, narrate at most one short line; the ledger and the tool results carry the record.

Run all waves without checking in between work units, because the user asked you to execute the plan. Stop only for a BLOCKED status you cannot resolve or an ambiguity that genuinely prevents progress. A gap you can close by reading sibling repos, docs, config, or MCP tools is not a stop reason (see "Look Before You Ask" in `using-playbook`).

## When to Use

This skill executes Full-tier plans in the current session. writing-plans sizes every plan Direct, Lite, or Full and owns those definitions; only Full plans carry the Execution Schedule, waves, and declared checkpoints this skill dispatches against. writing-plans invokes this skill only when the user asked to execute, so landing here is the execute signal and needs no further confirmation.

- A **Lite** plan (one work unit, no schedule, docs folded into its closing task) goes to executing-plans instead. Do not send it back to writing-plans to grow a schedule, because the tier already decided that dispatch overhead would cost more than the change.
- A plan that should be Full but has no Execution Schedule goes back to writing-plans to add one before dispatching.
- A small change the user scoped directly is implemented inline; a single obvious edit does not need an implementer subagent and a review gate.

## The Process

1. Read the plan's Execution Schedule, note waves and checkpoints, check the progress ledger, record `CHECKPOINT_BASE`, and run the pre-flight scan.
2. Per wave: dispatch every work unit of the wave in parallel (answer implementer questions and re-dispatch as needed), wait until all report DONE, record each in the ledger.
3. If the wave ends at a checkpoint: write the package diff, dispatch the reviewer, run one fix pass if needed and verify it yourself, record the checkpoint clean. If fixes are still broken, escalate.
4. After the last wave, run the closing checks and report (see [Closing report](#closing-report)).

## Work Units and Waves

Read the plan's **Execution Schedule**, not the full task list, to build your dispatch order.

| Concept | Meaning |
|---------|---------|
| **Work unit (WU)** | One subagent dispatch. May span Tasks N–M in the plan. |
| **Wave** | Work units that can run in parallel. Same wave = no dependency between them + disjoint write files. |
| **Checkpoint** | A review gate the plan placed on a work unit; reviews everything since the previous checkpoint. |

**Within a wave:** dispatch all work units in the same response. Wait for every work unit in the wave to report DONE before starting the next wave. A single work unit is still a wave, just not parallel.

**Across waves:** sequential. Wave N+1 starts only after all Wave N work units are complete and, if the wave ended at a checkpoint, after that review clears with no unfixed Critical or Important findings, because the next wave builds on it.

**Write files:** parallel work units never write the same file, because merge conflicts cost more than sequential dispatch. The schedule should already guarantee this; verify it. If parallel work units still conflict at merge time, stop, resolve manually or with a fix subagent, then continue.

## Review Checkpoints

Work units marked `✅ checkpoint` in the `Review` column get a review; the rest hand straight on to the next work unit. Do not add a review the plan did not declare.

**A checkpoint reviews the whole package, not the last work unit.** Its diff base is the commit at the previous checkpoint (or the plan's base commit for the first one), so the reviewer sees every work unit since the last gate as one diff; integration mistakes between work units are exactly what a single-unit review cannot see. Record `CHECKPOINT_BASE` at the start (the plan's base commit) and advance it to HEAD only when a checkpoint clears, because advancing it early hides the skipped commits from the next reviewer. Never diff against `HEAD~1`, which drops all but the last commit.

Two checkpoints are always present because writing-plans requires them on Full plans: the last code work unit (reviews the implementation) and the documentation work unit (reviews doc updates against the implemented diff). Both use [task-reviewer-prompt.md](task-reviewer-prompt.md).

The final checkpoint is the whole-branch review; there is no separate end-of-plan review on top. Run it with `scripts/review-package MERGE_BASE HEAD` so it sees the whole branch, and dispatch it on the most capable available model.

If the plan has no `Review` column, review at the end of each wave and tell the user the plan predates checkpoint scheduling.

## Pre-Flight Scan

Before dispatching Wave 1, scan the Execution Schedule once for:

- work units that contradict each other or the plan's Global Constraints
- parallel wave assignments that share write files
- anything the plan mandates that the review rubric treats as a defect
- a missing documentation work unit at the end, or missing checkpoints on the last code work unit and the documentation work unit

Fix plan issues yourself; ask the user only when the plan contradicts itself and you cannot resolve it. If the scan is clean, proceed without comment.

## Model Selection

Use the least powerful model that can handle each role to conserve cost and increase speed.

**Mechanical implementation** (isolated functions, complete code in plan, 1-2 files): use a fast, cheap model.

**Integration and judgment** (multi-file coordination, pattern matching, debugging): use a standard model.

**Architecture and design**: use the most capable available model. The final checkpoint reviews the accumulated branch; dispatch it on the most capable available model.

**Review tasks**: choose the model with the same judgment, scaled to the diff's size, complexity, and risk.

**Specify the model explicitly on every dispatch.** An omitted model inherits your session's model, often the most capable and most expensive, which silently defeats this section.

**Turn count beats token price.** Use a mid-tier model as the floor for reviewers and for implementers working from prose descriptions. When the work unit's plan text contains the complete code to write, the implementation is transcription plus testing: use the cheapest tier for that implementer.

**Work unit complexity signals (implementation):**
- Touches 1-2 files with a complete spec → cheap model
- Touches multiple files with integration concerns → standard model
- Requires design judgment or broad codebase understanding → most capable model

## Handling Implementer Status

**DONE:** Mark the work unit complete in the ledger. If this work unit carries a checkpoint and every work unit in its wave has reported DONE, generate the review package with `scripts/review-package CHECKPOINT_BASE HEAD` from this skill's directory (it prints the file path it wrote) and dispatch the reviewer with that path. Without a checkpoint, continue to the next work unit.

**DONE_WITH_CONCERNS:** Read the concerns before proceeding. Correctness or scope concerns are resolved now, even if the next review gate is several work units away, because later work units build on them. Observations ("this file is getting large") go to the checkpoint reviewer.

**NEEDS_CONTEXT:** Provide the missing context and re-dispatch.

**BLOCKED:** Assess the blocker:
1. A context problem: provide more context and re-dispatch with the same model.
2. The work unit needs more reasoning: re-dispatch with a more capable model.
3. The work unit is too large: split it in the plan and re-run writing-plans, or break it into a smaller dispatch for this session with human approval.
4. The plan itself is wrong: escalate to the human.

Do not ignore an escalation or retry the same model without changes, because the same input produces the same block. When an implementer fails, dispatch a fix subagent with specific instructions rather than fixing it yourself, so your context stays on coordination.

## Long-Running Work and Controller Reports

A worker or run that takes long is still yours. Do not end your turn with "it is running" when the user expects you to carry on to the next checkpoint. Poll, and judge liveness by activity, not by waiting out the timeout: if the worker's transcript, log, or output file has had no new event for about ten minutes while similar calls took a fraction of that, treat it as stalled, look at the process, and restart it or report it. When the user asks "still open?" or "what is it doing", answer with the current step and the time of its last activity, found by looking, not from memory.

When a worker report or checkpoint reaches the user, it ends with what it means and the decision you recommend, in plain words. The user should not have to read the worker's status list and work out what to do. If you paste a report, add the meaning yourself after reading it.

An escalation says in one sentence what is wrong and where, what you recommend and what each option causes, so it makes sense to someone who has not read the worker reports.

When the user states a principle after a failure ("stop only for structural errors, never for content disagreements"), check every validator or stop condition of the module against it, not only the cases they named.

## Handling Review Findings

A review report carries two verdicts, spec compliance and code quality. Send back one that is missing either, because a single verdict leaves half the gate unchecked.

**Approved:** Record the checkpoint clean in the ledger and set `CHECKPOINT_BASE` to HEAD.

**Needs fixes (Critical/Important):**
1. Verify the findings against the current code and existing mechanisms, following `using-playbook`'s Review Fixes and Simplification guidance. Dispatch one fix subagent with the accepted findings and the properties earlier fixes must preserve; record evidence for rejected or deferred findings.
2. Verify the fix yourself instead of re-dispatching the reviewer: read the fix diff against each accepted finding and re-run the test commands the implementers reported.
3. If accepted findings are addressed and required checks pass, record the checkpoint clean and advance `CHECKPOINT_BASE`; unresolved approval requirements or disputed blocking findings stay open.
4. If still broken after one fix pass, escalate to the human instead of looping.

**One fix pass per checkpoint.** No implement → review → fix → review cycles, because later rounds rarely change the outcome.

When findings span several work units in the package, one fix subagent handles them all, since it has the whole diff. Split into parallel fix dispatches only when the findings touch disjoint files.

The reviewer may report "⚠️ Cannot verify from diff" items: requirements that live in unchanged code or outside the package. Resolve each yourself before clearing the checkpoint, because you hold the plan and cross-package context the reviewer lacks. A confirmed gap goes into the fix dispatch.

## Constructing Reviewer Prompts

Checkpoint reviews are scoped gates. When you fill a reviewer template:

- Add no open-ended directives without a concrete, package-specific reason
- Do not ask a reviewer to re-run tests the implementers already ran on the same code; their reports carry the test evidence
- Do not pre-judge findings for the reviewer
- Copy global constraints verbatim from the plan
- Hand the reviewer its diff as a file via `scripts/review-package CHECKPOINT_BASE HEAD`; never dispatch a reviewer without one
- Name every work unit in the package and pass each of their briefs and reports, because the reviewer judges the package, not one dispatch
- Describe the package, not the session's history

## File Handoffs

Everything you paste into a dispatch prompt stays resident in your context. Hand artifacts over as files:

- **Work unit brief:** before dispatching an implementer, run this skill's `scripts/work-unit-brief PLAN_FILE FIRST_TASK LAST_TASK`. It extracts the task range for the work unit and prints the brief path, so the subagent never reads the whole plan. For a single-task work unit, pass the same number twice. Compose the dispatch: (1) one line on where this work unit fits (wave, dependencies); (2) the brief path, "read this first, it is your requirements"; (3) interfaces from completed work units the brief cannot know; (4) ambiguity resolution; (5) report-file path and report contract.
- **Report file:** `wu-<FIRST>-<LAST>-report.md` (or `wu-<N>-report.md` when FIRST equals LAST) in the same directory as the brief.
- **Reviewer inputs:** brief file, report file, review package, global constraints.
- Fix dispatches append to the same report file.

`scripts/task-brief` still works for single-task extraction when FIRST equals LAST and you prefer `task-N-*` naming.

## Durable Progress

Track progress by **work unit**, not plan task.

- At skill start, check for a ledger: `cat "$(git rev-parse --git-path sdd)/progress.md"`. Work units listed as complete are DONE; do not re-dispatch them, resume at the first incomplete wave.
- When a work unit reports DONE, append: `WU-N (tasks A–B): complete (commits <base7>..<head7>)`.
- When a checkpoint clears, append: `CHECKPOINT after WU-N: clean (package <base7>..<head7>) — CHECKPOINT_BASE now <head7>`. This line is how you recover the correct diff base after compaction.
- The ledger is your recovery map after compaction; trust it and `git log` over your own recollection.

## Closing Report

After the last checkpoint clears, run the checks in "Before You Say Done" in `using-playbook`. The final report lists every planned item under the plan's own label as built and verified, built but not wired in, or not built, and names where to look (see Closing Report in executing-plans).

## Prompt Templates

- [implementer-prompt.md](implementer-prompt.md): dispatch an implementer subagent
- [task-reviewer-prompt.md](task-reviewer-prompt.md): dispatch a checkpoint reviewer (spec compliance + code quality), including the final whole-branch checkpoint
- `docs-work-unit-template.md` in the writing-plans skill: what the final documentation work unit does

## Example Workflow

```
[Read Execution Schedule:
 WU-1 tasks 1–2 wave 1, review —
 WU-2 tasks 3–4 wave 1, review —
 WU-3 task 5 wave 2 depends WU-1+WU-2, review ✅ checkpoint
 WU-4 task 6 wave 3 depends WU-3, docs update, review ✅ checkpoint]
[Record CHECKPOINT_BASE = plan base commit]

Wave 1 (parallel):

[Run work-unit-brief plan.md 1 2 → wu-1-2-brief.md; dispatch WU-1 implementer]
[Run work-unit-brief plan.md 3 4 → wu-3-4-brief.md; dispatch WU-2 implementer]
# Both dispatches in the same response

WU-1 implementer: DONE — auth types + store, 2 commits, 8/8 passing
WU-2 implementer: DONE — export parser, 3 commits, 12/12 passing

[No checkpoint on either — mark both complete in ledger, continue straight to Wave 2]

Wave 2:

[Run work-unit-brief plan.md 5 5; dispatch WU-3 implementer]
WU-3: DONE — export API wiring, 1 commit, 6/6 passing

[Checkpoint: package is WU-1 + WU-2 + WU-3]
[review-package CHECKPOINT_BASE HEAD → one diff covering all three]
Reviewer: Important finding — parser errors not surfaced by the API wiring
# an integration gap no single-work-unit review would have seen
[fix subagent → controller verifies diff + re-runs tests]
Controller: finding addressed. Checkpoint clean, CHECKPOINT_BASE = HEAD.

Wave 3:

[Run work-unit-brief plan.md 6 6; dispatch WU-4 docs implementer]
WU-4: DONE — read diff, found 3 stale docs + 1 route shard, updated, 1 commit

[Final checkpoint: review-package MERGE_BASE HEAD → whole branch]
Reviewer: All requirements met, docs match implementation, ready to merge

Done (2 reviews for 4 work units)
```
