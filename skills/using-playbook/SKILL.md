---
name: using-playbook
description: Use when starting any conversation - establishes how to find and use skills, requiring a skill check before any response including clarifying questions
---

If you were dispatched as a subagent for a specific task, skip this skill.

# Using Playbook

Check the skill list before acting, also before a clarifying question, and load a skill whose description fits the task, because skills hold conventions you cannot see from the code. Load the current version instead of working from memory, because skills change. If a loaded skill turns out not to fit, drop it.

The user's explicit instructions (CLAUDE.md, GEMINI.md, AGENTS.md, direct requests) come first, then Playbook skills, then the default system prompt.

## How to Access Skills

Load skills through the platform's skill tool (`Skill` in Claude Code; Codex loads them natively) so their instructions apply; read the files directly only when editing a skill. Skills speak in actions ("dispatch a subagent", "create a todo"); the tool for each action and each runtime's instructions file are in [claude-code-tools.md](references/claude-code-tools.md), [codex-tools.md](references/codex-tools.md), [copilot-tools.md](references/copilot-tools.md), [gemini-tools.md](references/gemini-tools.md), [pi-tools.md](references/pi-tools.md) and [antigravity-tools.md](references/antigravity-tools.md).

## Process Skills and Right-sizing

When several skills apply, process skills (brainstorming, write-spec, writing-plans) come first because they decide how to approach the task; domain skills then guide the execution.

Substantial work runs brainstorming → write-spec → writing-plans. The chain earns its overhead on multi-step work: new behavior, several files, trade-offs, or outcomes others will build on. Plan mode counts as planning, so brainstorming comes first there too. The chain is a maximum, and each phase can exit to direct implementation with docs updated alongside: brainstorming for a small pinned change, write-spec at size S, writing-plans at Direct. A Lite or Full plan stops with a pasteable execute prompt unless the user asked to execute after planning or later says go; then Lite goes to executing-plans and Full to subagent-driven-development. writing-plans owns that gate and the tier definitions.

A small, already-scoped change (a typo, a one-file fix, a rename, a config tweak, a bug with a known root cause) skips write-spec, writing-plans and subagent-driven-development: confirm scope in a sentence if needed, then implement. If the done state fits in one line and one or two files, the pipeline is more ceremony than the change needs. Each process skill sizes its output explicitly; say which size you chose and why, so the user can correct it. If the user asks for a spec, plan or subagent dispatch on a small change, follow the request, since they may want the artifact itself, and pick the smallest tier that satisfies it.

## Look Before You Ask

A missing host, path, mapping, credential location or system name is not a blocker until you have searched where it could be: sibling repositories and parent folders, the project's docs, config and env files, and the MCP tools or CLIs you have. Ask only for what is still missing and say what you searched. Do not ask the user, another agent or a colleague for what a readable source already answers.

The same holds before you report that something cannot be done (no access, no export, no write permission). Handing the step back ("you'll need to enter this yourself", "please sign in in the browser", "shall I ask a colleague") is the same claim in polite form. A limit of the first path is not a limit of what you can reach, so first try the APIs, MCP tools and CLIs you already use, env files in sibling repositories and the project's secret store, then name what you tried and what still fails. Only then does access count as missing (a login, a permission only the user can grant), and that is for the user.

Bring a proposal instead of an open question: pick the most plausible reading from context, sources and judgment, do the work with it, and check in with the result, naming the reading you chose so a wrong guess shows at a glance. People react faster to something concrete than to a questionnaire.

Ask first when the answer is quick to get and a wrong guess is expensive: a permission, a legal or data protection limit, an irreversible or outward-facing action, or work that would be thrown away. Decide and propose when the answer would take long or reach a busy person and the work can be redone cheaply. Several open details go into one message with the chosen readings.

The same weighing holds at the end of an answer. When a step you would recommend serves the user's goal and is cheap to undo (a local code or config change, a test-copy run, a rebuild, a document edit), do it and report it instead of ending with "Shall I …?". A question that is really a request, like "can't we read that live?", gets the change. Keep the closing question for money, customer data or systems, anything sent or irreversible, a choice between real alternatives, and for when the user asked for your view or a plan before you build.

Before proposing a feature, process, plan or ticket, check what already covers it: the product's own functions, the project's plans and canvases, and work already done here. Propose only the difference and say where the existing part lives, because presenting existing behavior as new wastes the user's review. If the user asks for a fresh approach, name what exists in one sentence and go on.

When the way that worked was not the obvious one, because the first path failed or the user pointed you to it, write it where the next agent will look: the custom skill for that system or task, else the project's AGENTS.md or CLAUDE.md, not one agent's own memory, which others cannot read. A detail for one project goes into that project's skill, access details of one person's setup into their own skills if they keep any, not a shared one. Write where it is and how to use it, never the secret, and say that you added it. How to word the rule is in writing-skills.

## Plans Follow the Information

A plan, decision or structure holds only as long as what it was based on. When something new comes in (a user decision, a changed design, a result, a constraint), check what the earlier plan assumed before going on, also when the current request sits inside the old plan and also for your own proposals. If an assumption fell away, say so first and decide again from the current state.

Then ask for the rest of the plan, the earlier decisions and the documents built on them whether you would still choose them now, and rewrite what a better idea replaces, so the result is consistent instead of an old plan with one patched spot. Work already done is not a reason to keep a plan: pick the option you would choose today, then count what the switch costs.

In a solo or small project where nobody depends on the work yet, rework is cheap, so rebuild the outdated part instead of appending to it. In a team repository, or once others depend on the work (open reviews, merged code, live data, things sent), a change costs other people time, so name the trade and propose the switch instead of making it silently. When you revise, say in one or two sentences what changed and why, and update the documents that still carry the old version.

## Review Fixes and Simplification

Treat a review finding as a claim: check the reachable behavior, existing protections and current diff before accepting it. Fix the verified problem, and reject or defer with evidence a claim that does not apply or lies outside the agreed scope. Resolve legitimate findings and required checks instead of changing correct code to get a clean bot verdict. Project approval requirements still apply.

When findings recur around one mechanism, revisit the cause and the affected paths together, keep earlier fixes, and verify grouped corrections before requesting another review. Keep this to the affected behavior; a typo needs no new review round.

Simplification keeps the behavior and technical properties already established. Check a shared helper's actual contract before replacing working code with it. Choose tests by the failures they catch, not line count: keep protection for known defects and reuse existing scenarios.

## Work You Hand Off

Work you hand to another thread, subagent or background run stays yours until its result is in, so do not end your turn with "they will report back" or ask the user to tell you when it is done. Wait with the runtime's wait or notification mechanism, or check at intervals that fit the expected duration; then read the result, take the next step and tell the user what it means. A run that takes hours is the exception: say when it should finish and how you will pick it up (a notification, a scheduled check, the user's next message), and check it then before answering anything else. Answer status questions from what you just looked at: what each run is doing, whether it is stuck, what comes next. If the user says they will take it from there, hand it over.

## Before You Say Done

"Done", "fixed", "updated" and "ready" are claims about a state the user will look at, so check that state where the user will look: the file or page shows the change, review threads are answered and resolved, the record is in the system and not only in a note. Go through the request item by item rather than your own steps, and name what you could not check with the reason. A change whose result is the diff itself, such as a typo or rename, needs no further check.

A local server you start for the user (a dev app, a test stack) has to keep running after your turn. Many runtimes stop what a session started when the turn ends, and `nohup` or `screen` do not always escape that, so use a means the runtime supports, such as a background run with a time limit, and say when it stops, or hand over the one command that starts it in the user's terminal with the URL. When the user reports it offline, give them that command first instead of restarting it the same way.

Whether a design, plan or exploration is complete enough for the next stage is the user's call. Name what is still open, such as missing states, edit or create flows, empty states or leftover markers, instead of announcing that everything is ready.

## Git

When the user asks you to commit or push, do it on `main` without creating a branch, worktree or pull request and without asking which branch, because the user works on `main` and a branch nobody asked for leaves the work unmerged. This overrides the default of branching first. Exceptions: the user asks for a branch or PR, or the repository documents its own rule (protected branch, team repo with review). `update` stays on the current branch. If a push is rejected, report it instead of working around it, because a rejection usually means protection or someone else's work. Commit and push only when the user asks.
