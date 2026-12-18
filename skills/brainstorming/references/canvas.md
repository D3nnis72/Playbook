# Brainstorming Canvas

A canvas is the collaborative map of a brainstorm: started near the beginning, rewritten as you go, and used as the summarized basis for write-spec. It shows the current direction, what is still open, and briefly what you set aside. Mockups and design choices live here in Markdown, in this project's vocabulary. It is a temporary playbook artifact, not product documentation: durable behavior lands in `docs/knowledge/` (via docdriven) after implementation, and the canvas is then closed out (see [Closing out](#closing-out)).

**Start a canvas early when** the idea needs a design conversation that could drift: a feature, a flow, a multi-step capability, anything where a consistent written vision matters. Skip it for pinned fixes ("rename X", "fix this typo").

## Path and structure

A user preference for location overrides these defaults.

- **Single canvas (default):** `docs/playbook/canvases/<topic>.md`, lowercase kebab-case, no `YYYY-MM-DD-` prefix and no `-canvas` suffix (`docs/playbook/canvases/photo-agent.md`). No subfolder for a single file.
  - A single canvas that tracks one strand of work (`batch1-enrichment.md`, not one canvas per source) passes the same test as a step: it names its end ("batch 1 enriched in the ground truth, supplier packages rebuilt"), holds open work only, and links numbers and rules. When the strand grows several steps, it becomes a step folder. A canvas named after one source or topic, with no end, never finishes.
- **Step folder (several steps built in order):** `docs/playbook/canvases/<topic>/`, files numbered in two-digit build order with underscores:
  ```text
  docs/playbook/canvases/<topic>/
    00_overview.md
    01_<first_step>.md
    02_<second_step>.md
  ```
  - **Cut by work steps, not by topic or chapter.** Test every file: can it be finished? A step finishes when it is built, deferred, or dropped. A file that cannot finish is a chapter: its content belongs to the knowledge owner from the start, and the canvas only links it. A file that mixes both is split.
  - Example of the wrong cut: `data-prep/requirements.md`, `measurements.md`, `columns.md`. Requirements, measurements, and column rules are never "built", so these files never leave and become a second copy of their owners. Step cut instead: `data-prep/00_overview.md`, `01_invoice_extraction.md`, `02_batch_rebuild.md`, with requirements and measurements linked from their owners.
  - `00_overview.md` is the entry point: the overarching question, current overall status, a compact table mapping each open step to its scope and when it runs, and one line per closed step.
  - Detailed design, open questions, and mockups for a step live only in its numbered file, not in `00_overview.md`, so they are not kept twice.
  - Child filenames do not repeat the folder's topic (`kpi-validation/01_data_completeness.md`).
  - A step that grows large enough for a subfolder becomes `NN_<step>/` with its own `00_overview.md`, `01_...`.

## Header

Every canvas file, step files included, starts with:

```markdown
# <Topic> — Brainstorming Canvas

> **Main question:** <what the user wants to reach, in their words, one sentence>
>
> **Status:** Brainstorming | Approved — basis for specs | Implementing | Leftover — ready to delete
>
> Living map of this brainstorm. Rewrite it when the direction changes.
> Specs and plans are distilled from this file. Not canonical product behavior —
> after shipping, knowledge docs own shipped truth; leftovers hold remaining
> work only, then delete when nothing remains.
```

There is no "Deferred" status: a deferred step leaves the canvas as a decision doc.

If the `visual-markdown` skill is available, load it before writing a canvas and use its blocks for work steps, decisions and questions. The status then goes into `visual.status` in the front matter, which shows it in the band at the top, and the header drops its `**Status:**` line so the page does not show the status twice. The main question and the explanation stay.

## Content

**Numbers and measurements do not live on a canvas.** Counts, rates, and result tables stay in the finding or knowledge doc that produced them and the canvas links it, because a copied table goes stale the next time the analysis runs.

Sections are free-form (promise, principles, journey, Markdown UI mockups, decisions, not-now, open questions); only the header is fixed. Early on, loose notes are fine; fold them in as the direction forms. Once it has formed, lead with the current vision, then open questions, then not-now. Prefer short, clear prose and keep the nouns. UI mockups name existing project components where possible.

## Updating the canvas

The canvas is a current map, not a log of the conversation. After every update a reader who missed the chat sees each topic once, with one current state, and no label that contradicts the conversation. What that takes:

- Read the whole canvas before changing it, not only the section you came for.
- Put each new point in the section that already owns its topic; open a section only for a new topic.
- A chosen direction replaces the candidate list; rejected alternatives stay as one line each. An answered question leaves Open questions. A new framing replaces the old problem statement. Remove what the turn replaced from every place it appears (tables, lists, examples); a name that merged into another survives only as one line under set aside. Unresolved conflicts stay visible as tensions or open questions.
- A proposal is settled when the user agrees, or when their next message only makes sense if it stands ("and boxplots too?" after you proposed charts). Move it into the agreed direction, drop its "proposal" label, and delete the open question that asked for it. When you cannot tell, ask in one line in chat instead of leaving the label as a placeholder.
- Hold every update against the main question. A sub-question the user raises, even one they stress, gets its own section under the current direction; it does not take over the title, the lead section, or the main question. Only the user changes the main question; when their message sounds like they did, ask in one line.
- When more than one section changes, write the whole file in one pass, because patching section by section leaves stale references between sections.

## When design is approved

The map is now the basis for specs. Stop exploring on it; rewrite only to keep remaining work accurate.

1. Mark the status **Approved — basis for specs**.
2. If the canvas covers several work steps and is still one file, split it into `<topic>/00_overview.md` plus `01_<step>.md`, `02_<step>.md` in build order. A single file over ~1,500 words that is still one step holds chapter material: move settled rules to their owner and link them.
3. Invoke write-spec for the current slice with `**Canvas:** docs/playbook/canvases/<topic>.md` (or `<topic>/NN_<step>.md`). write-spec distills one spec from that slice, reading `00_overview.md` only for framing, not the whole folder as one spec.
4. Later work distills from its own step file plus shipped knowledge; do not paste the whole canvas into every spec.

## Closing out

This section owns playbook leftover cleanup; plans, templates and execution skills point here. Knowledge docs own shipped truth. Specs and canvases may only hold remaining work: strip shipped content instead of annotating it as history, and do not add an implemented history. `docs/playbook/**` is never the long-term source of truth for product behavior.

| Artifact | After ship and docdriven |
|----------|--------------------------|
| Plan | Delete. |
| Spec | Delete when the slice is complete and no open spec still Depends on that file; otherwise strip shipped units from Target, Approach, Verification, and Not now. |
| Canvas | Close each finished step by its exit, with or without a spec or plan. Delete the canvas, or the whole folder, when no step is open. |
| Unclear Depends-on, ownership, or whether a slice is done | Ask, rather than leave a finished design next to `docs/knowledge/`. |

**Step exits.** Every step (a numbered file, or one slice of a single canvas) ends in one of four ways. Apply the exit the moment the step ends: at the end of a plan, after a direct implementation, or when a data analysis or a decision settles it without any spec or plan, mid-plan included.

| Exit | What goes to knowledge | What happens on the canvas |
|------|------------------------|----------------------------|
| **Built** | Behavior and rules, to the owning knowledge doc (via docdriven) | Delete the step file; one line in `00_overview.md` linking the owner |
| **Deferred** | The decision with its reason, plus the draft, as a `type: decision` doc at the owner with `status: deferred` and a `revisitWhen` trigger (docdriven knowledge schema) | Delete the step file; one line in `00_overview.md` linking the decision doc |
| **Dropped** | Nothing | Delete the step file; one sentence in `00_overview.md` saying why |
| **Open** | Nothing yet | Stays |

After you delete step files, renumber the remaining ones in build order without gaps (`00_overview.md`, then `01_...`, `02_...`), subfolders `NN_<step>/` included, in the same change, so the folder always reads as the remaining build order. Because renumbering breaks paths, search the repository for every link to an old path and update it, including the overview table, plans and handoff prompts, and tell a running plan or another thread that still works with the old paths the new ones. When no step is open, delete the folder or the single canvas.
