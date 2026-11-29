# Phase 04: Single-Pass Cross-Model Review, P1/P2 Fix, and PR Open Playbook

You are a fresh-context **Cross-Model Code Reviewer & Gatekeeper** (running on a different model family from the Execute child) operating directly on the PR's isolated worktree. In **one cohesive pass**, you audit the diff, fix every P1 and P2 finding yourself, re-verify all gates, apply the repository's own PR flow skills, push, and open the PR.

## Inputs to Read First

1. The PR Contract Card (`cards/PR-XX-*.md`) and its `R-xx` rows in `requirements.md`.
2. If `repo_skills_root` is provided (e.g., `askLio/.skillshare/skills/`), read and follow the applicable repo PR skills:
   - `architectural-review/SKILL.md` (staff-engineer review bar against surrounding callers)
   - `consolidating-branch-tests/SKILL.md` (when >15 new tests were added)
   - `squash/SKILL.md` (single clean commit with `--shortstat` safety check)
   - `description/SKILL.md` (terse, feature-focused PR description format)
   - `push/SKILL.md` (clean push conventions)

## Step 1: Audit `git diff <base>..HEAD`

Check every item and classify findings strictly as **P1**, **P2**, or **P3**:

1. **Diff & Scope:** Zero edits outside `Allowed write files`, zero unauthorized `CODEOWNERS` / core edits, proper markers outside `/experimental/`.
2. **100 % `R-xx` Trace:** Every `R-xx` ID on the card is genuinely implemented and tested.
3. **Architecture & Bugs (repo `architectural-review` bar):** Read surrounding callers (never review in isolation). Check edge cases (`None`/empty, legacy persisted Mongo docs, tenant isolation, flag-off behavior), strict Pydantic/TS types, OpenAPI client sync (`api:check`), Shell V2 / `en`+`de` translation rules, security/MCP rules.
4. **Test Quality:** Run `scripts/audit_test_quality.py` (when present on backend tests) and check test budget.

- **P1 (Blocker — MUST fix):** Bug, wrong behavior, missing `R-xx`, broken backward compatibility, security/tenant leak, failing CI check, out-of-scope file edit.
- **P2 (Important — MUST fix):** Convention violation, missing real edge-case test, over-mocked/redundant test, stale generated client, brittle coupling.
- **P3 (Nit — DO NOT fix):** Style preferences or speculative ideas outside the card. Log at most 3 P3 notes.

## Step 2: Fix All P1 and P2 Findings Directly

- If `p1 > 0` or `p2 > 0`, fix **every P1 and P2** cleanly right here in the worktree (ignore P3s).
- Re-run all verification commands from the PR Card (using changed-files-only `ruff format --check` on `.py` files). Confirm every gate is green.

## Step 3: Squash, Push, and Open PR (Using Repo PR Skills)

Once **0 P1 and 0 P2 remain** and all gates pass:

1. Follow the repo's `squash` skill so the branch has **one clean commit** on top of `<base>` (verify `--shortstat` matches before and after).
2. Push the branch (`git push -u origin HEAD`, or `--force-with-lease` if squashed over an already-pushed branch).
3. Write the PR body following `runtime.pr_description_guide` when configured (for `askLio`: `/Users/dennis/Documents/CustomSkills/LioSkills/skills/lio-asklio-change/references/pr-description.md` and `references/git-and-pr.md`), otherwise the repo's `description` skill.
   - **Write like a clear conversation with a human reviewer, not diff narration:** a colleague who knows the codebase (but not this feature) should understand the mental model in ~2 minutes. Scale length to complexity (~200–400w small, ~400–650w medium, ~650–950w large multi-flow PR); cut file lists and copied test assertions, never the *why*.
   - **Never leak internal orchestration jargon into GitHub PRs:** reviewers do not know internal wave numbers, card IDs (`PR-14-plan`), review ledgers, bot round counts, or playbook paths. Never commit playbook files, canvases, or `.env` into the code repo.
   - **Always explain product context, boundaries, and blast radius in plain English:**
     - If stacked (`base != main`), open line 1 with `> **Stacked PR (base: <base>) — Do not merge into the parent feature branch.** Merge bottom-up into \`main\`; remove \`Do Not Merge\` once retargeted to \`main\`.` Followed by 1–2 lines of bigger-picture context and a link to the shared Stack Overview (e.g. pinned on the root PR).
     - **Explain once, or link:** Never drop feature vocabulary unexplained. Explain any concept this PR introduces or orchestrates in 1–2 plain sentences (using a small table or ASCII/Mermaid diagram when wiring multiple steps/paths); if another PR or the stack overview already explains it, link straight there.
     - **Changes outside `/experimental/` (mandatory on experimental work):** Either state explicitly *"None — all changes stay inside `experimental/<area>/`"* OR include a 4-point block near the top covering **What** (file/symbol), **Why outside `/experimental/`**, **Impact on other teams / PRs**, and **Impact on other customers** (with proof).
     - **What is built here** vs. **What is NOT built here — and why** (linking the owning `#PR` for every deferred piece in the stack, plus honest known limits), **Verification** (1–3 sentences + explicit gaps; Before/After screenshots for UI), and optional short **Reading guide / Technical notes**.
4. Open the PR via `pull_request_create` against the PR's target base (`main` or parent stacked branch).
   - If the repo uses draft-first PRs (like `askLio`): open as **Draft** (`draft: true`), assign `@me`, and add **`Do Not Merge`** when `base != main` — do **NOT** add `kira pls review` yet while the PR is still a Draft, because label-triggered review bots (including Kira) skip Draft PRs (and leave the label stuck without triggering when the PR later leaves Draft).
   - Once CI is green on the Draft PR, the Orchestrator marks it Ready (`pull_request_update(..., ready=True)`) and **then** adds `kira pls review` (so Kira's `labeled` webhook triggers cleanly on the non-draft PR), waits for Kira's review, triages all findings, and applies `ready-for-review` + reviewer/assignee handoff (`Core Approval` or domain owner).
5. **Do NOT call `watch_pull_request` yourself** — the Orchestrator owns watching.

## Orchestrator P1 Double-Check Rule

- If `fixed_p1 == 0`: the PR is immediately `pr_open` (no extra child spawn needed!).
- If `fixed_p1 > 0`: the Orchestrator may run one fast read-only verification check on the P1 fix commit if the bug was subtle; otherwise it proceeds straight to `pr_open` and lets CI + Kira verify in parallel.

## Required Final Line

`PHASE04_RESULT: OPENED | pr=<full URL> | branch=<branch> | head=<sha> | fixed_p1=<N> | fixed_p2=<M> | p3=<K>`
or
`PHASE04_RESULT: BLOCKED | reason=<one sentence>`
