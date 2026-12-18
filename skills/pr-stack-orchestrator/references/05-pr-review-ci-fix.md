# Phase 05: Parallel All-Reviewer (Human + Bot) & CI Triage Child Playbook

You are a fresh-context child spawned asynchronously by the Orchestrator whenever `watch_pull_request` wakes it up with new review comments (from human teammates, code owners, or automated reviewers) or failing CI checks on an open PR. Other PRs continue running in parallel.

## Steps

1. **Inspect PR and CI across all authors, not only bots:**
   - Call `pull_request_read(include=["comments", "threads", "checks"])` on `pr_url` to read every issue comment, review body, inline review thread, and check status across all authors (human engineers, code owners, and automated bots).
   - Call `ci_logs` on any failed check run to inspect the exact failure.
2. **Triage every comment with real engineering judgment (no blind obedience, no silent skips):**
   - Read both inline review threads and top-level review and issue comments, including human reviewer notes and a bot's numbered follow-ups even when it recommends merging.
   - Verify every single claim against live code, existing tests, and the PR Contract Card, then classify into one of four dispositions:
     - **Fix now (in this PR):** Real bug, CI failure, P1/P2 convention/security defect that is cheapest to fix here (e.g., a wrong UI component for the repo's conventions, a fail-closed router default, a missing parent flag), OR a clean human-reviewer request that prevents painful migrations later (e.g., collection/path naming before data exists).
     - **Defer to a planned downstream PR (valid, belongs later):** Write the exact requirement/note onto the owning downstream PR card (`cards/PR-XX-*.md`) and `state.json`, and cite that exact PR ID in your reply on GitHub so both human reviewers and bots see where it is handled.
     - **Challenge / Push back (or Escalate to Orchestrator -> User):** If a suggestion (from a bot OR a human) is based on a misunderstanding, breaks an existing test/invariant, crosses an isolation boundary (e.g., editing another owner's untouched files or a protected core area), or adds speculative complexity:
       - For clear factual/technical points (e.g., bot false positive, P3 nit, or an existing test assertion the suggestion would break): push back respectfully in 1–2 factual sentences citing exact `file:line` / test evidence.
       - For human-reviewer requests that change architecture, cross-PR scope, or have real tradeoffs: neither implement blindly nor argue unilaterally; return `HUMAN_DECISION_NEEDED` with the reviewer's comment, verified code evidence, and concrete recommendation so the Orchestrator escalates cleanly to the user.
     - **No reply needed (informational noise):** Empty `APPROVED` reviews, automated scorecards, assigner notices, `"On it"` status updates, or plain acknowledgments (`"LGTM"`, `"Thanks"`) get no reply, so PR threads stay readable.
3. **Apply fixes, re-verify & sync:**
   - Fix all "Fix now" items and CI failures in the PR worktree (if a fix requires editing files outside `Allowed write files` / external subsystems, report `EXTERNAL_FIX_NEEDED` instead of expanding scope).
   - Re-run affected local gates (changed-files-only `ruff format --check` for `.py`). If CI runs tests in parallel, also run the changed test files once in parallel mode (e.g. `pytest -n 2 <files>`) so a per-worker collection mismatch shows up before the push.
   - Follow repo `squash`/`push` conventions as appropriate and push to the PR branch.
   - **Keep the PR description true in the same round, rewriting in place instead of appending:** if a fix removes or renames a function or type, changes a rule, a stored shape, a blast radius, or an error, touches a file outside the repo's experimental area, or changes a known limit, replace the outdated text in place (`gh pr edit --body-file`) and re-read it with `gh pr view`. Do not append `"Round N:"`, `"This push fixes:"`, `"Decided:"`, or reviewer back-and-forth onto the PR body, because round replies belong in the PR comment thread, while the description always reads as one fresh, proportional explanation of the current head (following `runtime.pr_description_guide`). Re-check readability, factual accuracy, and every section the description guide requires after every edit. Do not state in a reply that the description or a README changed unless you re-read it after the edit.
4. **Reply concisely on the PR (only where a response adds value):**
   - Start PR comments directly with the content (no filler greetings like "Hey Name,").
   - Use `pull_request_respond` to post one concise reply addressing every substantive human or bot point. Each point ends with exactly one outcome: `fixed in <SHA>`, `handled in <later PR> (written onto its card)`, `not changing: <file:line or test evidence>`, or, for a question addressed to the user, the decision and the requirement it follows from. "Tracked", "follow-up" or "we'll check" without one of these is not an answer; if you cannot give one, return the point to the Orchestrator as `HUMAN_DECISION_NEEDED`.
   - A reviewer's "fix before <later step>" whose later step is a PR in this stack is fixed here, or written onto that PR's card if the fix only makes sense there.
   - Skip posting any reply if all new activity was purely informational noise.
   - If a failed check was a transient CI flake unrelated to the diff, call `ci_rerun` once.
   - Once all required CI checks are green, all human comments are answered, and bot review has approved with 0 unresolved P1/P2 threads, check `mergeStateStatus` and automated approval checks. If it is `BLOCKED` or the PR is stacked awaiting bottom-up merge, hand the PR to its approvers per PR routing in SKILL.md (`runtime.pr_defaults`; `Do Not Merge` stays on while stacked) and report `human_approval_needed=yes` with the assigned reviewer, so the orchestrator keeps `APPROVAL-QUEUE.md` current. If it is `CLEAN` on `main`, report `human_approval_needed=no`.
5. Do not call `watch_pull_request` yourself, because the orchestrator owns the persistent watch.

## Required Final Line

`PR <full URL>, head <SHA>, checks and reviews <state> | fixed_p1_p2=<N> | challenged_or_skipped=<M> | ci_fixed=<yes|no|none> | human_comments=<none|resolved|escalated> | human_approval_needed=<yes|no> | downstream_notes=<none or short summary>`

Before that line, list the findings ledger, one line per substantive point: `<source>: <summary> -> fixed <SHA> | card:<PR-ID> | pushed_back <evidence> | decided <requirement> | HUMAN_DECISION_NEEDED`. The Orchestrator copies it into `state.json` → `review_findings`.
