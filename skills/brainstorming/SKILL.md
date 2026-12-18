---
name: brainstorming
description: "Use when a request for new or changed behavior still has open design choices, before building: creating features, building components, adding functionality, or modifying behavior. Explores user intent, requirements and design before implementation."
---

# Brainstorming Ideas Into Designs

Turn ideas into designs and specs through collaborative dialogue: understand the project, clarify the idea, propose approaches, present a design and get approval.

Present a design and get approval before building when choices are open, because a wrong guess there costs a rebuild. A pinned change ("fix this error", "rename X", "update this copy") needs only a one-line confirmation of what you will change. The design itself can be a few sentences for small work; unexamined assumptions in "simple" work still cause the most wasted effort.

**Pipeline vs. local fix.** The write-spec → writing-plans chain is for work large enough to need a written spec and plan, not for every approved design. For a small, pinned change, stop at design approval and implement; invoke write-spec only when the user wants a spec. writing-plans owns the Direct / Lite / Full tiers.

## Checklist

1. **Explore project context:** files, docs, design system, existing components, recent commits.
2. **Start a Brainstorming Canvas when useful:** early, when the idea is more than a pinned fix. Conventions in [references/canvas.md](references/canvas.md).
3. **Clarify:** purpose, constraints, success criteria; rewrite the canvas when answers change the map.
4. **Propose 2-3 approaches** with trade-offs and your recommendation; record the chosen direction on the canvas.
5. **Present the design** in sections scaled to their complexity and get approval; keep the canvas the consistent summary of what you agreed.
6. **Hand off:** mark the canvas approved and invoke write-spec, or implement directly when the change is small. The canvas is the approved summary the spec draws from, one spec at a time when it spans several deliveries.

## The Process

**Understanding the idea:**

- Check the current project state first (files, docs, recent commits).
- Assess scope before detailed questions. If the request describes several independent subsystems ("a platform with chat, file storage, billing, and analytics"), say so at once, because refining details of a project that needs decomposing first wastes the questions.
- When the idea is worth a real design conversation, start the canvas early so the current direction stays visible while you explore.
- Ask about what is still open. Several open details go in one message with the reading you would choose for each, so the user can confirm or correct them in one reply. A question whose answer changes the rest of the design goes first, on its own. Multiple choice is easier to answer than open-ended when it fits.
- When the conversation settles or revises something, rewrite the canvas in the same turn so the chat does not outrun the map.
- **Discussing is not building, and thinking out loud is not an edit order.** An opinion ("I think we should merge these"), a question, or a pick between your options ("B, but keep X in mind") is answered in chat. It does not start implementation, and it does not write your own proposal onto the canvas as if it were agreed. Write to the canvas what the user has settled or asked you to write, and build only after an explicit go ("build it", approval of the design). If you are unsure whether they decided or are still thinking, say what you would change and ask. A direct implementation request ("add that now", "ja mach das") is the approval itself; do not hold it behind a second confirmation.

**Language and requirement fidelity:**

- Treat spoken, mixed-language, typo-filled input as compressed intent. Normalize it internally without changing its meaning, then state the interpreted outcome in the user's language, in their natural tone, without copying typos or turning it into corporate language.
- Separate required behavior, optional suggestions, examples, preserved behavior, and open questions. Words such as "maybe", "could", or "what do you think?" do not become a committed design without marking the choice.
- If the wording supports materially different implementations, ask one focused question. If the user says "not what I meant", "where is it", "still there", "again", or an equivalent, stop defending the interpretation, compare the request with the delivered behavior, and rewrite the contract.

**Exploring approaches:**

- Propose 2-3 approaches with trade-offs, lead with your recommendation and say why.
- When the open question is a visual layout or a generative algorithm, build a small local playground with live measured numbers before drawing variants in a design tool, because the user reacts to what they see and a playground iterates in seconds where static frames take minutes. Validate it against the real constraints from the code first, since a prototype that ignores them misleads, then show 2-3 options as pictures with their numbers and recommend one.
- Record the chosen approach on the canvas and collapse the candidate list; rejected alternatives stay as one line each.
- Cut features the goal does not need (YAGNI), because each one adds build and review cost without serving the request.

**Presenting the design:**

- Scale each section to its complexity: a few sentences if straightforward, up to 200-300 words if nuanced, and ask after each whether it looks right so far.
- Cover architecture, components, data flow, error handling, testing.
- Go back and clarify when something does not make sense. The canvas should already reflect approved sections; a mismatch means you rewrite the canvas before moving on.

**UI and visual choices come from the project, not from arbitrary design:**

- Ground every layout or interaction choice in this project's existing shell, components, tokens, and patterns (read design-language and frontend docs first).
- Sketch UI as Markdown mockups on the canvas (structure, hierarchy, copy, which existing controls), so the conversation stays about this product and not a generic wireframe. Do not invent a parallel visual system or design in a disconnected companion UI.
- In-app or route-level mock pages come later and only when useful, typically during or after the spec, when committing to a real surface makes the choice clearer.

Before implementation, turn approved UI intent into a compact contract. Record the observable requirement, its consumer or surface, and what must remain unchanged:

| Requirement | Observable check | Consumer or surface | Preserve |
|-------------|------------------|--------------------|----------|
| visible control, copy, state, or motion | present, absent, enabled, disabled, ordered, or timed | route, component, locale, viewport, or build target | neighboring controls, labels, and unrelated states |

Use the matrix for both positive and negative assertions. A shared change is not closed while one relevant consumer still shows the old result, unless the matrix marks that consumer as intentionally different. If a user reports a missing control or stale copy after implementation, reopen the design and inspect the actual render path instead of treating the report as a new preference.

**Design for isolation and clarity:**

- Break the system into units that each have one clear purpose, communicate through well-defined interfaces, and can be understood and tested independently. For each unit you should be able to say what it does, how to use it, and what it depends on.
- If someone cannot understand a unit without reading its internals, or you cannot change the internals without breaking consumers, the boundaries need work.
- Smaller, well-bounded units are also easier for you: you reason better about code you can hold in context, and edits are more reliable when files are focused. A file that grows large is often doing too much.

**Working in existing codebases:**

- Explore the current structure before proposing changes and follow existing patterns.
- Where existing code has problems that affect the work (a file that has grown too large, unclear boundaries, tangled responsibilities), include targeted improvements in the design. Do not propose unrelated refactoring.

## After the Design

**The mechanism you reasoned through belongs on the canvas, not only in the transcript,** because anything that exists only in the chat is lost to the spec. When the conversation settled on a rule, named units, or a mechanism, fold them into the current direction, including what kind of thing each unit is and which area owns it. Include fields, types, asset names, or relationships only if you agreed them.

Do not invent source paths or code. Keep product names the conversation settled (assets, types, screens, fields, commands); the spec keeps those names and the plan adds source locations.

**Size** is your read on how much spec the work needs; write-spec confirms it. **S means no spec:** stop at design approval and implement, then close the step by its exit and delete the canvas when no step is open ([references/canvas.md](references/canvas.md#closing-out)), even when there was no spec or plan, because a fully implemented canvas is leftover. **Plan tier** is the expected writing-plans tier. Note both on the canvas when you mark it approved.

**Transition to write-spec** (substantive features only): invoke write-spec. It writes the spec from the canvas, runs review, and continues into writing-plans; canvas approval is the user gate, so do not wait for spec approval. Do not invoke writing-plans directly, because write-spec runs the spec review first. writing-plans then waits with an execute prompt unless the user asked to execute after the plan.
