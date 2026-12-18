# Playbook

Playbook is a set of agent skills for disciplined software work: find the right
skill, design before you build, write a spec, plan the work, then execute with
review gates.

It is process infrastructure for coding agents. Skills tell the agent *how* to
approach a task before it touches code. The goal is fewer guesses, fewer
parallel architectures, and changes that fit the system you already have.

## Quickstart

Install all skills:

```bash
npx skills add D3nnis72/Playbook
```

Install one skill:

```bash
npx skills add D3nnis72/Playbook --skill using-playbook
```

Then tell your coding agent to follow Playbook. Start with `using-playbook` so
it learns to invoke the right skill before acting.

If you do not know how to start, give this README to your coding agent and tell
it to install Playbook and use the skills for the next feature.

## How It Works

`using-playbook` is the entry skill. Before acting, the agent checks the skill
list and loads a skill whose description fits the task, because skills hold
conventions it cannot see from the code.

Substantive features follow a process chain:

```text
brainstorming → write-spec → writing-plans → wait (execute prompt)
                                            → executing-plans / subagent-driven-development
                                              only with explicit execute intent
```

**The chain is a maximum, not a minimum.** Every phase sizes its own output and
can exit early: `write-spec` sizes the spec S / M / L, and `writing-plans` sizes
the plan Direct (no plan, just implement), Lite (one page, one work unit), or
Full (work units, waves, checkpoint reviews). A typo, a one-file fix, or a known
bug goes straight to implementation after a short design check. A written Lite
or Full plan waits: the planning agent emits a pasteable execute prompt unless
the opening request asked to execute after planning, or the user later says go.

## What's Inside

### Skills

| Skill | Role |
|-------|------|
| `using-playbook` | Entry point — find and invoke skills before acting |
| `brainstorming` | Explore intent on a living canvas; design approval before building |
| `write-spec` | Author a temporary design spec after brainstorming |
| `writing-plans` | Size the plan, turn a spec into tasks, then wait with an execute prompt |
| `subagent-driven-development` | Execute a Full plan with work units and checkpoint reviews |
| `executing-plans` | Execute a Lite plan, or a Full plan in a separate session |
| `pr-stack-orchestrator` | Explicitly-invoked autonomous multi-PR orchestrator for large stacks (isolated worktrees, P1/P2 review gate, parallel bot-review/CI loop, coding-limit failover) |
| `writing-skills` | Create or improve skills: rules with reasons, baseline tests for behavior fixes, tooling for rules that must not break |
| `excel-workflow` | Read, validate, edit, and build `.xlsx` workbooks safely across tools |
| `figma-workflow` | Build and change Figma files components first, with themes as variable modes, Plugin API pitfalls, pixel exact checks and a token audit |
| `update` | Commit the current work, pull, and push the current branch |

### Process Chain

1. **Brainstorm** — understand the problem, propose approaches, get approval.
2. **Spec** — size the work, then write a temporary design spec distilled from
   the brainstorming canvas (not durable product docs).
3. **Plan** — size the plan, then break the work into tasks, and into work units
   with checkpoints when the tier calls for them. Stop here by default.
4. **Execute** — only when the user asked to execute, or pastes the handoff
   prompt into a fresh agent. Implement, review where the plan said to, update
   canonical knowledge via docdriven, then delete or strip leftover playbook
   files (specs, plans, canvases) so they hold remaining work only. Ask only
   when ownership is unclear.

```text
skill check → design → spec → plan → wait → implement + review → done
```

## Philosophy

- Skills before action. Check first; do not rationalize past the check.
- User instructions win. Project files and direct requests override Playbook.
- Process skills first, then implementation skills.
- Right-size the process. Every phase names its size and can exit early.
- Ceremony is a cost. Padding small work up to a bigger shape is a failure, not caution.
- Plans carry decisions, not transcriptions. A plan that pre-writes the code is the change written twice.
- Specs, plans, and brainstorming canvases under `docs/playbook/` are temporary working files. Knowledge docs own shipped truth. Specs and canvases may only hold remaining work — delete or strip leftovers after docdriven; ask only when ownership is unclear.
- Specs and plans earn their keep on multi-step work others will build on.
- Rigid skills (discipline) are followed exactly. Flexible skills adapt.

## Standalone Installs

`npx skills` installs one skill directory at a time. Each skill in this repo is
self-contained: references and scripts resolve inside that skill folder.

CI runs:

```bash
node scripts/verify-install.mjs
```

That copies each skill out of the repo on its own and fails when frontmatter is
invalid or a same-skill relative reference no longer resolves.

## Updating

```bash
npx skills update
```

Or re-add:

```bash
npx skills add D3nnis72/Playbook -y
```
