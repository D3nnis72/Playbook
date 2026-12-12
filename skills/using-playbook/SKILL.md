---
name: using-playbook
description: Use when starting any conversation - establishes how to find and use skills, requiring skill invocation before ANY response including clarifying questions
---

<SUBAGENT-STOP>
If you were dispatched as a subagent to execute a specific task, skip this skill.
</SUBAGENT-STOP>

<EXTREMELY-IMPORTANT>
If you think there is even a 1% chance a skill might apply to what you are doing, you ABSOLUTELY MUST invoke the skill.

IF A SKILL APPLIES TO YOUR TASK, YOU DO NOT HAVE A CHOICE. YOU MUST USE IT.

This is not negotiable. This is not optional. You cannot rationalize your way out of this.
</EXTREMELY-IMPORTANT>

## Instruction Priority

Playbook skills override default system prompt behavior, but **user instructions always take precedence**:

1. **User's explicit instructions** (CLAUDE.md, GEMINI.md, AGENTS.md, direct requests) — highest priority
2. **Playbook skills** — override default system behavior where they conflict
3. **Default system prompt** — lowest priority

If CLAUDE.md, GEMINI.md, or AGENTS.md says "don't use TDD" and a skill says "always use TDD," follow the user's instructions. The user is in control.

## How to Access Skills

**Never read skill files manually with file tools** — always use your platform's skill-loading mechanism so the skill is properly activated.

**In Claude Code:** Use the `Skill` tool. When you invoke a skill, its content is loaded and presented to you — follow it directly.

**In Codex:** Skills load natively. Follow the instructions presented when a skill activates.

**In Copilot CLI:** Use the `skill` tool. Skills are auto-discovered from installed plugins.

**In Gemini CLI:** Skills activate via the `activate_skill` tool. Gemini loads skill metadata at session start and activates the full content on demand.

**In OpenCode:** Skills load from `~/.agents/skills/` and project skill paths. For spec and plan reviews, dispatch your configured `review` subagent when present (see write-spec and writing-plans).

**In other environments:** Check your platform's documentation for how skills are loaded.

## Platform Adaptation

Skills speak in actions ("dispatch a subagent", "create a todo", "read a file") rather than naming any one runtime's tools. For per-platform tool equivalents and instructions-file conventions, see [claude-code-tools.md](references/claude-code-tools.md), [codex-tools.md](references/codex-tools.md), [copilot-tools.md](references/copilot-tools.md), [gemini-tools.md](references/gemini-tools.md), [pi-tools.md](references/pi-tools.md), and [antigravity-tools.md](references/antigravity-tools.md). Gemini CLI users get the tool mapping loaded automatically via GEMINI.md.

# Using Playbook

## The Rule

**Invoke relevant or requested skills BEFORE any response or action.** Even a 1% chance a skill might apply means that you should invoke the skill to check. If an invoked skill turns out to be wrong for the situation, you don't need to use it.

```dot
digraph skill_flow {
    "User message received" [shape=doublecircle];
    "About to enter plan mode?" [shape=doublecircle];
    "Already brainstormed?" [shape=diamond];
    "Invoke brainstorming skill" [shape=box];
    "Might any skill apply?" [shape=diamond];
    "Invoke the skill" [shape=box];
    "Announce: 'Using [skill] to [purpose]'" [shape=box];
    "Has checklist?" [shape=diamond];
    "Create a todo per item" [shape=box];
    "Follow skill exactly" [shape=box];
    "Respond (including clarifications)" [shape=doublecircle];

    "About to enter plan mode?" -> "Already brainstormed?";
    "Already brainstormed?" -> "Invoke brainstorming skill" [label="no"];
    "Already brainstormed?" -> "Might any skill apply?" [label="yes"];
    "Invoke brainstorming skill" -> "Might any skill apply?";

    "User message received" -> "Might any skill apply?";
    "Might any skill apply?" -> "Invoke the skill" [label="yes, even 1%"];
    "Might any skill apply?" -> "Respond (including clarifications)" [label="definitely not"];
    "Invoke the skill" -> "Announce: 'Using [skill] to [purpose]'";
    "Announce: 'Using [skill] to [purpose]'" -> "Has checklist?";
    "Has checklist?" -> "Create a todo per item" [label="yes"];
    "Has checklist?" -> "Follow skill exactly" [label="no"];
    "Create a todo per item" -> "Follow skill exactly";
}
```

## Red Flags

These thoughts mean STOP—you're rationalizing:

| Thought | Reality |
|---------|---------|
| "This is just a simple question" | Questions are tasks. Check for skills. |
| "I need more context first" | Skill check comes BEFORE clarifying questions. |
| "Let me explore the codebase first" | Skills tell you HOW to explore. Check first. |
| "I can check git/files quickly" | Files lack conversation context. Check for skills. |
| "Let me gather information first" | Skills tell you HOW to gather information. |
| "This doesn't need a formal skill" | If a skill exists, use it. |
| "I remember this skill" | Skills evolve. Read current version. |
| "This doesn't count as a task" | Action = task. Check for skills. |
| "The skill is overkill" | Discipline skills (TDD, debugging) — still use them. **Process** skills (spec, plan, subagent dispatch) — skip when the change is clearly small and scoped. |
| "I'll just do this one thing first" | Check BEFORE doing anything. |
| "This feels productive" | Undisciplined action wastes time. Skills prevent this. |
| "I know what that means" | Knowing the concept ≠ using the skill. Invoke it. |

## Skill Priority

When multiple skills could apply, use this order:

1. **Process skills first** (brainstorming, write-spec, writing-plans, systematic-debugging) - these determine HOW to approach the task
2. **Implementation skills second** (frontend-design, mcp-builder) - these guide execution

"Let's build X" → brainstorming → write-spec → writing-plans → **stop with an execute prompt** unless they asked to execute after the plan — **when the work is substantial enough to need a plan** (see Right-sizing below).
"Fix this bug" → systematic-debugging first, then domain-specific skills.
"Quick change" with pinned scope → implement directly; skip the planning pipeline unless the user asks for it.

## Right-sizing the process

The full pipeline (brainstorming → write-spec → writing-plans, then execute only if asked) earns its overhead on **multi-step work** — new behavior, several files, trade-offs, or outcomes others will build on.

For **small, already-scoped changes** — a typo, a one-file fix, a rename, a config tweak, a bug with a known root cause — skip write-spec, writing-plans, and subagent-driven-development. Confirm scope in a sentence if needed, then implement.

Rough signal: if you could describe the done state in one line and touch one or two files, the planning pipeline is probably more ceremony than the change needs.

**Right-sizing is a decision each process skill makes explicitly, not a vibe.** write-spec sizes the spec S / M / L, and writing-plans sizes the plan Direct / Lite / Full — writing-plans owns those tier definitions and the gates each one turns on. Announce the size you chose and why. Skipping a phase because the work is small is following the process, not cutting a corner.

If the user **asks** for specs, plans, or subagent dispatch on a small change, follow their request — they may want documentation or a teachable artifact. Ask which tier, or pick the smallest one that satisfies the request and say so.

## Process Skill Chain

Substantive features follow this sequence — do not skip phases unless the work is clearly below the threshold above:

```dot
digraph process_chain {
    rankdir=TB;
    node [shape=box];
    "Implement directly\n(docs updated with the change)" [shape=doublecircle];
    "Stop: paste execute prompt" [shape=doublecircle];

    "brainstorming\n(canvas early + design approval)" -> "write-spec\n(sizes the spec S/M/L)";
    "brainstorming\n(canvas early + design approval)" -> "Implement directly\n(docs updated with the change)" [label="small pinned change"];
    "write-spec\n(sizes the spec S/M/L)" -> "writing-plans\n(sizes the plan Direct/Lite/Full)";
    "write-spec\n(sizes the spec S/M/L)" -> "Implement directly\n(docs updated with the change)" [label="size S"];
    "writing-plans\n(sizes the plan Direct/Lite/Full)" -> "Implement directly\n(docs updated with the change)" [label="Direct"];
    "writing-plans\n(sizes the plan Direct/Lite/Full)" -> "Stop: paste execute prompt" [label="Lite/Full default"];
    "writing-plans\n(sizes the plan Direct/Lite/Full)" -> "executing-plans\n(Lite, explicit execute)" [label="Lite + execute intent"];
    "writing-plans\n(sizes the plan Direct/Lite/Full)" -> "subagent-driven-development\n(Full, explicit execute)" [label="Full + execute intent"];
}
```

Each phase can exit to direct implementation. The chain is a maximum, not a minimum. A written Lite or Full plan does not start execution unless the user asked to execute after planning, or later says go. writing-plans owns that gate.

## Skill Types

**Rigid** (TDD, systematic-debugging): Follow exactly. Don't adapt away discipline.

**Flexible** (patterns): Adapt principles to context.

The skill itself tells you which.

## User Instructions

Instructions say WHAT, not HOW. "Add X" or "Fix Y" doesn't mean skip workflows.

## Look Before You Ask

A missing host, path, mapping, credential location, or system name is not a blocker until you have searched where it could be: sibling repositories and parent folders, the project's docs, config and env files, and the MCP tools or CLIs you have. Ask only for what is still missing and say what you searched. Do not ask the user, or hand a question to another agent or colleague, for something a repository or tool you can read already answers. Access that really is missing (a login, a permission) is for the user.

The same holds before you report that something cannot be done, such as no access, no export, no write permission or no way to copy. Handing the step back is the same claim in a polite form: "you'll need to enter this yourself, I can only read", "please sign in in the browser", "have a look yourself" or "shall I ask a colleague to investigate". A limit of the first path you tried is not a limit of what you can reach. First try the other paths: the APIs, MCP tools and CLIs you already use, env files in sibling repositories, and the secret store the project uses. Then name what you tried and what exactly still fails. Access counts as really missing (a login, a permission only the user can grant) only after that, and then it is for the user.

Think it through yourself before you ask, and bring a proposal instead of an open question. When a detail is unclear, first use what you know: the context, the sources you can read and your own judgment. Pick the most plausible reading, do the work with it, and then check in with the result: "I did it this way, does it fit?" Say which reading you chose, so a wrong guess is visible at a glance. This is usually cheaper than a question, because the other person reacts to something concrete, and a short check beats a questionnaire.

Weigh the cost of asking against the cost of guessing wrong. Ask first when the answer path is quick and the guess is expensive: a permission, a legal or data protection limit, an irreversible or outward-facing action, or work that would be thrown away if the guess is wrong. Decide and propose when the answer would take long or reach a busy person, and the work can be redone cheaply. Several open details are one message with the chosen readings, not one question each.

The same weighing holds for the next step at the end of an answer. When you would recommend a step, it serves the goal the user gave you and it can be undone cheaply, such as a local code or config change, a test-copy run, a rebuild or a document edit, do it and report it instead of ending with "Shall I …?". A question that is really a request, like "can't we read that live?", gets the change, not a description of how it could be done. Keep the closing question for the cases above (money, customer data or systems, anything sent or irreversible, a choice between real alternatives) and for when the user asked to hear your view or a plan before you build.

Look before you propose, too. Before you suggest a feature, a process, a plan or a ticket, check what already covers it: the product's own functions, the project's plans and canvases, and the work already done in this repository or conversation. Then propose only the difference: what exists and where, and what is still missing. Do not present existing behavior as new or re-plan work that is already done. If the user asks for a fresh approach, name what exists in one sentence and go on.

When the way that worked was not the obvious one, because the first path failed or the user had to point you to it, write it down where the next agent will look: first in the custom skill that covers that system or task, and only if none fits, in the project's AGENTS.md or CLAUDE.md. A detail that holds for one project goes into that project's skill, not into a skill shared across projects. Access details that belong to one person's setup, such as where their credentials live or which rights their accounts have, go into that person's own skills when they keep personal skills, not into a skill shared with a team. Write where it is and how to use it, never the secret itself, and say in one sentence that you added it.

When a correction leads you to change a skill, write the general rule behind it, not the incident. Leave the case's PR and ticket numbers, quotes and dates out of the skill text; name the case in the commit message instead. A skill full of single cases fits the agent to those cases and misses the next one. A short neutral example is fine when it makes the rule clearer, a project's own skill may still name that project's systems and people, and a voice or style skill may keep the user's own wording as an example.

Write a rule into a skill only once the decision behind it has settled. While the user is still trying an idea, asking whether something works or weighing options ("could we…", "maybe", "or does that not work?"), do the task and propose the rule in one sentence instead; write it after they confirm, or when they say to put it in the skill. A rule written from the first message of an exploration often has to be reverted a few minutes later, and every agent in between works with it.

## Plans Follow the Information

A plan, decision or structure set up earlier holds only as long as what it was based on still holds. When something new comes in (a decision by the user, a changed design, a result, a constraint), check what the earlier plan assumed before you go on with it, also when the request in front of you sits inside the old plan. If an assumption fell away, say so first and decide again from the current state, as if you were planning fresh. This holds for your own earlier proposals too.

Do not stop at the piece the new information touches. Go through the rest of the plan, the earlier decisions and the documents built on them, and ask for each whether you would still choose it with what you know now. Rewrite what a better idea now replaces, so the result is consistent again instead of an old plan with one patched spot. Stay neutral toward the current plan, including the parts you proposed yourself.

Work that is already done is not a reason to keep a plan. Ask which option you would pick today, then count what the switch costs.

Rework is cheap or expensive depending on the project. In a solo or small project, where one person owns the code and docs and nobody else depends on them yet, rebuild instead of patching: replace the outdated part, do not append to it or bend the new information into the old structure. In a team repository, or once others depend on the work (open reviews, merged code, live data, things already sent), a change costs other people time, so name the trade and propose the switch instead of making it silently.

When you revise, say in one or two sentences what changed and why, and update the documents that still carry the old version.

## Review Fixes and Simplification

Treat a review finding as a claim: check the reachable behavior, existing protections and current diff before accepting it. Fix the verified problem; reject or defer a claim with evidence when it does not apply or belongs outside the agreed scope. Resolve legitimate findings and required checks rather than changing correct code merely to obtain a clean bot verdict. Project approval requirements still apply.

When findings recur around one mechanism, revisit the cause and affected paths together. Preserve earlier fixes, group related corrections and verify them before requesting another review. Keep this investigation within the affected behavior; a typo does not need a new review process.

Simplification preserves the behavior and technical properties already established. Check a shared helper's actual contract before replacing working code with it. Select tests by the plausible failures they catch, not line count: retain protection for known defects when reducing tests, and reuse existing scenarios where possible.

## Work You Hand Off

Work you hand to another thread, subagent or background run stays yours until its result is in. Do not end your turn with "they will report back", and do not ask the user to tell you when it is done. Wait with the runtime's wait or notification mechanism, or check the output yourself at intervals that fit how long it should take. When it finishes, read the result, go on with the next step and tell the user what it means. A run that takes hours is the exception to waiting in the same turn: say when it should finish and how you will pick it up (a notification, a scheduled check, or the user's next message), and check it then before you answer anything else. When the user asks for the status, answer from what you just looked at: what each run is doing, whether it is stuck and what comes next. If the user says they will take it from there, hand it over.

## Before You Say Done

"Done", "fixed", "updated" and "ready for the next step" are claims about a state the user will look at, so check that state before you write them. Look where the user will look, not at what you meant to do: the file or page actually shows the change, review threads are answered and resolved, the record is in the system and not only in a note. Go through the request item by item instead of through your own steps. What you could not check, name with the reason instead of rounding it up to done. A change whose result is the diff itself, such as a typo or a rename, needs no check beyond the diff.

A local server you start for the user to open, such as a dev app or a test stack, is part of that state, and it has to keep running after your turn. Many agent runtimes stop what a session started when the turn or the session ends, and detach tricks like `nohup` or `screen` do not always escape that, so do not assume yours does. Keep it alive by a means the runtime supports and say when it stops, for example a background run with a time limit, or hand over the one command or script that starts it in the user's own terminal, together with the URL. When the user reports it offline, give them that command first instead of restarting it the same way again.

Whether a design, plan or exploration is complete enough for the next stage (spec, build, rollout) is the user's call. Instead of announcing that everything is ready, name what is still open, such as missing states, edit or create flows, empty states or leftover markers, and let the user decide.

## Git

When the user asks you to commit or push, do it directly on `main`. Do not create feature branches, worktrees, or pull requests, and do not ask which branch to use. This overrides the default of branching first when on the default branch.

Two exceptions: the user asks for a branch or PR, or the repository documents its own rule (protected branch, team repo with review). Invoking `update` stays on the current branch and follows that skill. If a push is rejected, report it instead of working around it. Commit and push still happen only when the user asks.
