---
name: pr-stack-orchestrator
description: Use only when the user explicitly asks to run an autonomous multi-PR orchestrator for a large multi-PR build or stack, or invokes pr-stack-orchestrator by name. Not for single PRs, routine feature work, bug fixes, or ad-hoc subagent tasks.
---

# PR Stack Orchestrator

## Overview

Turn one T3 Code thread into a fast, autonomous orchestrator for a large multi-PR build. The orchestrator writes no product code itself, so its context stays free for coordination. It maintains `state.json` (and syncs the human-readable plan checklist after each PR), runs parallel isolated worktrees inside the target code repository's T3 project, integrates every opened PR into a live integration branch for local end-to-end testing, runs a cross-model P1/P2 review-and-fix gate before pushing, invokes the repository's own PR skills (for example `architectural-review`, `squash`, `description`, `push`), and handles automated PR reviewers and CI asynchronously via `watch_pull_request`.

Repo-specific review gates, labels, assignees and approvals come from the repo's own skill or the orchestration pack's runtime config (`runtime.pr_defaults`); this skill describes the mechanism, not the values.

## Startup Checklist (once per session)

1. Read the project's orchestration pack: `state.json`, `requirements.md`, `REVIEWER-MAP.md` (if present), and runnable PR Cards (`cards/PR-*.md`).
2. Call `orchestrator_capabilities` once to see live providers (`claudeAgent`, `cursor`, `codex`) and available models.
3. **Target machine and project:**
   - Local `delegate_task` children and `isolation: "worktree"` inherit the orchestrator thread's own T3 project. So start the orchestrator thread inside the target code repository's T3 project, not a separate docs repo. Omit `target.projectId` on local `delegate_task` calls; pass `target.environmentId` + `target.projectId` only when delegating to a different linked machine.
   - If the user asked to run on a linked machine, check `t3_environment_links` and reachability first; if it is offline, fall back to the current machine and record `runtime.active_environment_id` in `state.json`.
4. Fetch `origin/main` in the target repo without modifying its root checkout. Create worktrees only through `isolation: "worktree"`, not in the shell, because T3 tracks only the worktrees it created.

## Parallel Worktrees, Stacked PRs, and the Live Integration Branch

Each PR is its own isolated worktree (`isolation: "worktree"`), its own git branch, and its own GitHub PR.

1. **Disjoint parallel worktrees:** PRs whose `depends_on` are satisfied and whose `Allowed write files` are disjoint run at the same time in separate worktrees (up to `runtime.max_parallel_children`, default 5, split across providers).
2. **Stacked branching without waiting for merges:** if PR B depends on PR A (`requires_base_merged: false`), PR B branches off PR A (or the `integration_branch` checkpoint) as soon as PR A passes Phase 04 locally. Do not wait for human approvals or slow bot reviews before building the next wave, because they would serialize the whole stack.
   - **Stacked-PR guardrail (every PR whose base is not `main`):** GitHub does not enforce `main` branch protection or `CODEOWNERS` on feature branches, so a stacked PR could be merged into its parent unreviewed. Phase 04 therefore adds the `Do Not Merge` label and puts a bold warning at line 1 of the description (`> **Stacked PR (base: <base-branch>) — Do not merge into the parent feature branch.** Merge bottom-up into main; remove Do Not Merge once retargeted to main.`). Remove `Do Not Merge` only once the parent merges into `main` and GitHub retargets the PR onto `main`.
3. **Frozen wave-base anchors for parallel waves:**
   - Do not open several parallel PRs against a moving `integration_branch`, because merging PR 1 into it immediately pollutes the GitHub diff of the others.
   - Instead, before launching a parallel wave whose parent stack is not on `main` yet, freeze a checkpoint branch at the current `integration_branch` commit (e.g. `feat/<project>-stack1-base`). Every PR in that wave branches off and targets the frozen base (with `Do Not Merge` + `Base: <anchor>`), while the orchestrator still merges every finished PR locally into `integration_branch` for live E2E testing.
   - **Landing on `main`:** never merge a `*-base` anchor into `main`. Once the parent stack lands on `main`, rebase each wave PR onto `origin/main` (`git rebase --onto origin/main <anchor-branch> <pr-branch>` + `git push --force-with-lease`), retarget the PR to `main`, drop `Do Not Merge`, and delete the `*-base` anchor branch.
4. **PR routing (`runtime.pr_defaults` and the repo's own skill):** this is the one place for assignee, label and approval rules.
   - The PR author (`@me` / `pr_defaults.assignee`) stays assignee while CI or review fixes are open, and gets the PR back when a reviewer requests changes.
   - If the repo opens PRs as drafts, open as Draft and request label-triggered bot review only after the PR is marked Ready (`pull_request_update(..., ready=True)`) once CI is green. Many such bots skip drafts and do not fire later if the label was already set; if it was, remove and re-add it after `ready=True`.
   - Once CI is green and bot review is clean, hand the PR to its human approvers the way the repo defines (a trigger label for an approver pool, or direct assignment of a domain owner), and remove the author from assignees. Do this even while the PR is stacked with `Do Not Merge`, so review starts while merging still waits bottom-up.
   - Check `mergeStateStatus` and automated approval checks. `CLEAN` on base `main`: set `human_approval_needed: false` and list the PR under **Auto-Merge Ready** in `approval_queue_doc` (`APPROVAL-QUEUE.md`) without pinging reviewers. `BLOCKED`, or stacked awaiting bottom-up merge: add `pr_defaults.ready_labels_when_human_review_needed`, hand off to approvers as above, set `human_approval_needed: true`, and update `APPROVAL-QUEUE.md` (what is ready from our side, who is assigned, the exact bottom-up **Merge Order**, and a copy-pasteable chat ping).
5. **Live integration branch (`integration_branch`, e.g. `feature/<project>-integration`):** as soon as a PR passes Phase 04 and opens its GitHub PR, merge its commit into `integration_branch` in a dedicated merge step that does not dirty the root checkout. Individual PRs stay small and reviewable, and `integration_branch` always holds the complete integrated build for local E2E testing.
6. **Separate PR for outside changes:** edits to shared or external subsystems (core utilities, other teams' integrations, bugs found in untouched modules) do not go into a feature PR, because they widen its blast radius and its reviewers' scope. Spawn a separate minimal PR off `origin/main` (`fix/<area>-<short-name>`) that explains why it was needed, record it in `state.json`, and keep feature PRs inside their `Allowed write files`.

## Speed Tiers and Look-Ahead Pipelining

- **`tier: "fast"`** (small PRs whose card already specifies exact files, contracts, and tests): skip Phase 01 and Phase 02 and dispatch directly to Phase 03 Execute.
- **`tier: "full"`** (complex stores, algorithms, multi-component UI, handoffs): run Phase 01 Plan + Phase 02 Plan Review one wave ahead (read-only) while the current wave executes, so approved plans are ready before a coding slot opens.

## Model Routing and Provider Failover

Pick models from `orchestrator_capabilities` for each phase. Heavy or core `full` PRs execute on the strongest coding model; `fast` PRs, fix rounds and look-ahead planning can run on a mid-tier or fast one. Phase 04 review runs on a different model family than Phase 03, because a same-family reviewer shares its blind spots.

On a usage-cap or rate-limit error from a provider, record it with a timestamp in `runtime` (for example `runtime.claude_provider_limited`) and re-dispatch on another available provider at once, because waiting for manual intervention stalls the whole stack.

## PR State Machine

```text
pending
  -> [planning -> plan_reviewing]   (full tier only, pipelined 1 wave ahead)
  -> executing                      (Phase 03 in isolated worktree)
  -> reviewing_and_opening          (Phase 04 single-pass cross-model: review + fix P1/P2 + repo squash/description/push + open PR, routing per pr_defaults)
  -> [verify_p1_fix]                (only if Phase 04 fixed a real P1 bug)
  -> pr_open                        (watch_pull_request active + merged into integration_branch + plan checklist updated)
  -> [bot_ci_fixing]                (Phase 05 async on watch wake-up if CI failed or a reviewer left P1/P2 comments)
  -> ready_to_merge                 (only after the PR-green checklist below)
  -> merged
```

### PR-green checklist

Run this whenever `watch_pull_request` wakes the orchestrator with new comments, review events, or CI updates, and before marking any PR `ready_to_merge` or advancing a dependent wave:

1. **Review findings ledger (before `ready_to_merge`):** every substantive point from every reviewer, including the numbered notes, questions and collapsed "smaller points" of a bot review that recommends merging, gets one entry in `state.json` → `prs[].review_findings[]`: `{source, summary, disposition, ref}`. `disposition` is exactly one of:
   - `fixed` → `ref` = commit SHA on this PR.
   - `card:<PR-ID>` → `ref` = the line you wrote into that downstream card. The card must contain the requirement before you reply.
   - `pushed_back` → `ref` = `file:line` or test evidence posted on the PR.
   - `decided` (reviewer asked the user a product question) → `ref` = the requirement or card line the answer comes from; only when no requirement answers it, escalate to the user and keep the PR out of `ready_to_merge`.
   - `no_action` → only for informational output (scorecards, "On it", plain approvals).
   A reviewer's "fix this before <later step>" where that later step is a PR in this stack is `fixed` now or `card:<that PR>`, never an unnamed follow-up. A reply on GitHub mirrors the ledger point by point. "Tracked", "follow-up" or "we'll check with product" without one of the refs above is not a disposition. Any PR with at least one `fixed` entry goes through a Phase 05 child; the orchestrator does not answer substantive findings inline. When a child reports that it updated the PR description, a README or a card, check that text yourself before recording the entry.
2. **Triage every reviewer comment and thread, humans and bots alike:** read `pull_request_read(include=["comments", "threads"])` across all authors (teammates, code owners, AI reviewers, inline threads). Do not silently ignore a human comment, and do not blindly accept every suggestion either; apply engineering judgment via Phase 05 (`05-pr-review-ci-fix.md`):
   - **Actionable and clearly right** (real bug, missing flag or guard, a naming or collection choice that would force a migration later, a P1/P2 convention fix): spawn Phase 05 to fix, push, re-merge into `integration_branch`, and post one concise reply confirming what changed.
   - **Valid but belongs in a later PR:** record the requirement on the owning downstream card (`cards/PR-XX-*.md`) + `state.json` and reply briefly where it lands.
   - **Disagree, breaks a constraint, or widens blast radius** (would break an existing assertion, reach into a protected core area, or edit another owner's untouched files): verify against live code and push back respectfully with concrete evidence (`file:line`, tradeoff). If a human reviewer asks for a structural or cross-PR scope change with real tradeoffs, escalate to the user before executing or arguing.
   - **Informational** (empty `APPROVED`, automated scorecards, assigner notices, "On it"): no reply, so PR threads stay readable.
3. Inspect live PR metadata (`gh pr view <n> --json assignees,labels,mergeStateStatus,reviewRequests,reviews`) and apply PR routing (section above, item 4).
4. **Keep orchestration out of the code repo and its PR text:** do not commit playbook files, orchestration JSON, cards, or `.env` into the target repo, and do not mention internal wave names or card IDs in GitHub PR text, because reviewers do not know them.
5. **PR descriptions follow `runtime.pr_description_guide` and nothing else:** this skill adds no layout of its own. The guide owns structure (TL;DR first), length and the rewrite-in-place rule. Every child that writes or updates a description, including Phase 05 fix rounds, gets the guide path in its brief, and the orchestrator re-reads the PR body against the guide's length budget before recording the round.
6. **PR titles show the stack position:** `<type>(<scope>): [n/x] <plain outcome>`, e.g. `feat(payments): [7/x] retry failed captures`. `n` is the merge order (bottom-up, the first merged PR is 1); fixes off `main` that belong to the same effort get the next free number too, so a reviewer sees in the PR list that the PRs belong together and in which order to read them. Keep the literal `x` while the stack can still grow, so no title has to change when PRs are added. Keep the repository's commit prefix, because a squash merge turns the title into the commit message on `main`. No card IDs, round names or internal labels in the title.
7. **Integration stays true after every push:** whenever a stack PR gets a new head (fix round, rebase), merge that head into `integration_branch` in the same step and restart the local E2E stack (with its worker) on it. A PR whose head is not in `integration_branch` is not `ready_to_merge`, because the user tests what the integration runs.
8. **Visual gate when a design source exists (`runtime.design_source`):** a PR that changes UI is not `ready_to_merge` until every new or changed state has a frame in the design file and a matching live screenshot of the integration stack next to it. New product behavior gets its frame drawn first or in the same round, so design and code do not drift. Before/after screenshots go into the PR description.
9. **Hands-on report to the user, non-blocking:** as soon as a PR's feature runs on the integration stack, tell the user in one short message what is new, where to click on the local stack (direct URL), what to try, and attach 1–3 screenshots. Their feedback goes into the open-items list and the next round; it does not block the PR's own pipeline unless they say so.
10. Set `status: "ready_to_merge"` in `state.json` and sync the plan checklist (see below).

## Phase Playbooks

Pass the matching file path in every `delegate_task` prompt, plus `runtime.repo_skills_root` when the target repo ships its own PR skills:

- `references/01-plan.md`: look-ahead file-level plan (`full` tier only).
- `references/02-plan-review.md`: look-ahead plan audit (`full` tier only).
- `references/03-execute.md`: implement in the isolated worktree, run changed-files lint/format + card tests, commit.
- `references/04-code-review-gate.md`: single-pass cross-model review (using repo `architectural-review` and `consolidating-branch-tests` when present), fix every P1 and P2 directly, re-run gates, run repo `squash` + `description` + `push` + `pull_request_create`.
- `references/05-pr-review-ci-fix.md`: async triage and fix of reviewer comments (humans and bots) and CI failures with engineering judgment (fix, defer, challenge or escalate, skip noise) without blocking other PRs.

## Continuous Plan Sync and Orchestrator Flexibility

- **Keep plans and `APPROVAL-QUEUE.md` live:** on every PR transition (`pr_open`, `ready_to_merge`, reviewer assigned, human `APPROVED` or `CHANGES_REQUESTED`, retargeted to `main`, `merged`), update `state.json` (PR URL, head SHA, timings, reviewer notes), the human-readable plan checklist (`plan_doc_to_sync`), and `APPROVAL-QUEUE.md` (what is ready from our side, who is assigned, who approved, current base and merge order, merged PRs).
- **Commit the orchestration state after every step:** `state.json`, cards, plans and the open-items list are committed and pushed in the orchestration repo after each transition, not batched for hours, because a status only counts once it is committed and another session may resume from it.
- **Autonomous plan adjustment:** you may re-order independent PRs, split an oversized PR, add a separate external-fix PR off `origin/main`, or adjust a later card based on real findings from an earlier PR (such as a reviewer's data sampling notes). Do not weaken the `north_star_goal` in `state.json`: full feature built cleanly, zero skipped requirements, zero silent hacks, zero unauthorized core or outside edits, verified end-to-end.

## Child Health, Restarts and Recovery

- **After a host restart or any child ending `interrupted`, `cancelled` or `failed`:** before re-dispatching, inspect the child's worktree (`git status`, `git log -1`, remote branch head) and the PR. Re-dispatch the same phase with a brief that says what is already on disk ("uncommitted edits from an interrupted run are valid input; inspect the diff and continue") instead of restarting from scratch. Do not repeat a push or PR creation that already happened.
- **Check for another orchestrator before dispatching after any gap** (usage limit, restart, long idle): read `runtime.orchestrator_lease` in `state.json` and any lock file in the orchestration folder. If another session holds the lease, do not dispatch into its listed worktrees; request the handover through the documented signal (e.g. a resume flag) and wait until the lease is released to you. A child already dispatched into a held worktree is cancelled at once, and the holder is told which files that child may have touched.
- **No-progress rule:** a child whose thread shows no activity items several minutes after start, or no new activity for a long stretch while `running`, is stuck. Cancel it and re-dispatch on another provider; record the switch and reason in `runtime` in `state.json`. A user preference for or against a provider is recorded in `runtime` for this run, not in this skill.
- **Single-provider fallback for the review gate:** when only one model family is usable, Phase 04 runs on a fresh-context child told to review adversarially as if it had never seen the plan. Record that the gate ran same-family.
- **Review lessons travel forward:** when a reviewer finds a class of defect on one PR (for example a value read from the wrong source, a read that skips the access check, or UI offering an action the backend refuses), add the class to `runtime.review_lessons` in `state.json` and include that list in every later Phase 03 and Phase 04 brief.

## Escalation Rules

Mark only the affected PR `blocked` in `state.json` and keep running independent PRs when:

1. The same local gate, P1/P2 finding, or CI check fails twice in a row after fixes.
2. Live `origin/main` contradicts a frozen requirement or forces an unauthorized edit to a protected core or critical path.
3. A required secret, auth token, or local service (e.g. Docker) is missing.
4. All available providers are rate-limited.
5. A human reviewer requests a structural, naming, or cross-PR scope change with non-obvious tradeoffs (or disagrees with an architectural guardrail): present the comment, concrete evidence, and options to the user instead of blindly accepting or silently ignoring it.
