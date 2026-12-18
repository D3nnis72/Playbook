---
name: executing-plans
description: Use when you have a written implementation plan to execute in a separate session with review checkpoints
---

# Executing Plans

## Overview

Load the plan, review it critically, execute all tasks, report when complete.

This is the low-drama execution path: no per-task subagent reviewers, no review loops, verification built into the plan steps. It is the default path for Lite plans (writing-plans owns the tiers). Execute a Lite plan here, or inline when it is only a task or two; do not route it through subagent-driven-development or grow it a schedule, because the tier already decided that dispatch overhead would cost more than the change.

writing-plans invokes this skill only when the user asked to execute; otherwise it hands over a prompt for a fresh session. Landing here is that execute signal, so do not wait for another confirmation.

For Full plans, subagent-driven-development gives each work unit an isolated implementer context and runs the plan's review checkpoints. Stay here for a Full plan only when the user asked for inline execution.

Work directly on `main`: no feature branch, worktree, or PR, and no asking about it (see the Git section in `using-playbook`).

## The Process

### Step 1: Load and review the plan

Read the plan file and review it critically. Raise questions or concerns with your partner before starting; if there are none, proceed.

### Step 2: Execute tasks

For each task, follow its steps as written, because the plan already pinned the decisions, and run the verifications it specifies.

**The plan closes out by updating documentation.** On a Full plan that is the final work unit; on a Lite plan it is the last steps of the closing task. Either way, run docdriven-audit in change-scoped mode over the diff you produced to find which docs became false, run the maintainability pass on in-scope docs (`docs:audit`), execute required splits before other updates, then update docs per docdriven. Then close out playbook leftovers as Closing out in the brainstorming skill's `references/canvas.md` describes. Work whose docs are stale is unfinished work.

## When to Stop and Ask for Help

Stop when a blocker survives one fix attempt or the plan turns out wrong: a missing dependency, an instruction you do not understand, a critical gap that prevents starting, a verification that keeps failing. A test that fails where the plan expects it to (the red step of TDD) is not a blocker. Before you stop, apply "Look Before You Ask" from `using-playbook`: a gap you can close by reading sibling repos, docs, config, or the MCP tools is not a stop reason. Otherwise ask rather than guess, because a guessed fix gets built on.

**A stop message stands alone.** Your partner reads it without the plan, the diff or your log in view. Say in one sentence what is wrong and where (screen, file, test, ticket), in the words they see on screen and not in labels you coined. Then say what you recommend and what happens with each option. "Should I fix A or leave it to B?" is not a question until it says what broke and why you cannot pick. When the answer is "what is the problem" or "where", the message lacked this: start the next one with a concrete example from their own screen or data.

Return to Step 1 when your partner updates the plan based on your feedback or the approach needs rethinking.

## Closing Report

After all tasks are complete and verified, run the checks in "Before You Say Done" in `using-playbook`, then report.

Report what exists, not that you are done. For every item the plan or canvas named, use its own label and say whether it is built and verified, built but not wired in or not reachable from where your partner starts, or not built. Name the exact place to look (URL and port, path, frame link) and check it from their entry point, not yours. When you ask "does this fit?" or "do you approve?", say what is being approved and what each label in front of them stands for. A partner who asks "is it already in?", "where is it" or "which ones do you mean" got a report that skipped this.
