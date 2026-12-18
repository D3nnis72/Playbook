# Documentation Work Unit Template

Copy this into every **Full** plan as its final task; writing-plans requires it as the plan's documentation work unit. Lite plans use the compressed version at the bottom of this file as steps inside their closing task, not as a work unit of their own.

**Why it lives at the end and not in the spec:** canonical docs explain current truth. At spec time the code does not exist, so any list of docs to update is a guess that goes stale the moment a plan task changes. At the end of implementation the diff is real.

**Two skills, three jobs.** docdriven-audit finds what became false
(change-scoped mode) and which in-scope docs need splitting (maintainability
pass). docdriven governs how docs get written and split. This work unit
calls both — it does not carry its own discovery procedure.

Fill in `<feature>` and the domain IDs from the spec's Scope section.

````markdown
### Task N: Documentation update

**Skills:**
- docdriven-audit — change-scoped mode + maintainability pass
- docdriven — read-before-change, split oversized knowledge docs,
  one canonical explanation per concept, link instead of copying, never copy type
  or schema definitions into docs

**Domains:** <domain ids from the spec's Scope section, or "derive from the diff">

**Files:** discovered in Step 2 — do not assume them.

- [ ] **Step 1: Establish the diff range**

```bash
git log --oneline <PLAN_BASE_COMMIT>..HEAD
```

Confirm `<PLAN_BASE_COMMIT>` is the commit the plan started from, so nothing
implemented in this plan falls outside the range.

- [ ] **Step 2: Run the change-scoped doc audit**

Use docdriven-audit in **change-scoped mode** over
`<PLAN_BASE_COMMIT>..HEAD`. It returns the changed subjects, the docs that became
false with an action each, route shard changes needed, duplication findings, and
any divergence from the spec.

Its report is your file list for the rest of this task. Do not substitute a list
from the spec or the plan.

- [ ] **Step 2b: Run the maintainability pass**

Run `docs:audit` (or `audit-docdriven.mjs --format json`) on docs in scope:
every doc from Step 2, plus every knowledge doc touched in the plan's diff range.

For each doc with `suggestedAction: split-required` in scope, read
`_shared/doc-splitting.md` and write a split plan to
`docs/tmp/splits/YYYY-MM-DD-<id>-split-plan.md` before editing content. For
`split-review-required` (1,500–3,000 words), review whether the doc is still
one cohesive concern; split only if it is not, or document a kept exception with
narrowed routing.

- [ ] **Step 3: Read every doc you are about to change**

Do not edit a doc you have not read in full. Human docs and agent-routing docs
have different jobs — match the one you are in. Read any split plans from Step 2b.

- [ ] **Step 4a: Execute required splits**

For each **Split** row from the maintainability pass: execute the split plan
(overview + leaves, `includes`/`extends`, index and route updates), then delete
the split plan from `docs/tmp/splits/`. Do this before other doc updates.

- [ ] **Step 4b: Apply the change-scoped audit findings**

Per docdriven, and per the action the audit assigned each row:
**Update** the docs that became false, **Verify** the ones it flagged, **Promote**
tmp content that is now durable truth, and resolve **duplication** findings by
linking to the owning doc instead of restating it.

Where implementation diverged from the spec, document what was **built**.

- [ ] **Step 5: Update route shards**

Apply the route shard changes the audit listed: `readFirst`, `codeAreas`, and
`updateDocs` where ownership, validation, or structure changed. Add a route when
new structure has no owner. If this change created a new convention, the
architecture doc changes in this same task.

- [ ] **Step 6: Record gaps**

Append the audit's **Add gap** rows to `docs/agent/gaps.md`, including any
spec divergence.

- [ ] **Step 7: Report completion evidence**

Per docdriven: docs read, routes used, code changed, docs updated,
validation run, gaps recorded.

- [ ] **Step 8: Close out playbook leftovers**

Follow Closing out in the brainstorming skill's `references/canvas.md`: delete
this plan; delete the spec, or strip its shipped units when later slices or an
open spec still depend on it; close each canvas step this plan finished by its
exit (built, deferred, dropped), renumber the remaining steps and fix their
links; delete the canvas when no step is open. Ask when Depends-on or
ownership is unclear.

- [ ] **Step 9: Commit**

```bash
git add docs/
git commit -m "docs: update <feature> documentation"
```
````

**Review:** this work unit always carries a review checkpoint. The reviewer checks that every audit finding was resolved or explicitly deferred with a gap, that required splits were executed and split plans deleted, that no doc restates content another doc owns, that route shards match reality, and that playbook leftovers were deleted, stripped to remaining work, or an explicit unclear-dependency reason was recorded — not that the docs match a list written before implementation.

## Lite variant

Same job, no dispatch and no checkpoint. These are steps in the Lite plan's closing task:

````markdown
- [ ] Run docdriven-audit in change-scoped mode over `<PLAN_BASE_COMMIT>..HEAD`
- [ ] Run maintainability pass (`docs:audit`) on in-scope docs; review
      `split-review-required` docs; write split plans for `split-required` docs;
      execute splits before other updates
- [ ] Read each doc the audit flagged, then apply its actions per docdriven —
      update what became false, link rather than restate, append gap rows to
      `docs/agent/gaps.md`
- [ ] Close out playbook leftovers (Closing out in the brainstorming skill's
      `references/canvas.md`): delete this plan, delete the spec or strip its
      shipped units, close each finished canvas step by its exit
- [ ] Commit
````

The audit is what makes this safe to compress: when it returns nothing, the task costs one command. Do not replace it with a guess at which docs changed, and do not skip it because the change felt small — that judgment is exactly what the audit exists to check.
