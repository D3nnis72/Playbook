---
name: writing-skills
description: Use when creating new skills, editing existing skills, or verifying skills work before deployment
---

# Writing Skills

## Overview

A skill is a reusable technique, pattern, tool or convention that a future agent cannot see from the code and would otherwise get wrong. It is not a narrative about how one problem was solved once.

Current models understand intent, and emphasis written for older models makes them apply rules too widely. So write each rule as a plain sentence with its reason, give the goal instead of steps unless it is a real procedure, and leave out what the agent can read itself. The sources and the points this skill relies on are in [anthropic-best-practices.md](anthropic-best-practices.md).

Personal skills live in your runtime's skills directory; the `using-playbook` skill's `references/` folder lists the paths per platform. Codex, Copilot CLI and Gemini CLI also read `~/.agents/skills/`.

Edit a skill in its source repository, not in the installed copy. When skills are installed from a source repository (for example with a skills CLI), change the source, commit, push and update the installation, because an edit in the installed copy is overwritten by the next update and never reaches the other runtimes.

## When to Create a Skill

Create one when the technique was not obvious, you would use it again across projects, and others would benefit. Do not create one for a one-off solution, a standard practice documented elsewhere, or a project-specific convention (that goes in the project's instructions file). A constraint a regex, hook or validator can enforce belongs in tooling, see Rules That Must Not Break.

Skill types, which decide how you test them:

- **Technique:** a concrete method with steps (condition-based-waiting, root-cause-tracing).
- **Pattern:** a way of thinking about a problem (flatten-with-flags, test-invariants).
- **Reference:** API docs, syntax guides, tool documentation.

## Structure and Files

```
skill-name/
  SKILL.md          # required
  supporting-file.* # only heavy reference (100+ lines) or reusable tools
```

Skills live in one flat namespace. Keep principles, concepts and code patterns under 50 lines inline. Split out heavy reference (an API reference, an XML schema) and reusable scripts or templates.

**Frontmatter:** `name` and `description` are required (see [agentskills.io/specification](https://agentskills.io/specification) for all fields), 1024 characters at most. `name` uses letters, numbers and hyphens only.

A typical body:

```markdown
# Skill Name

## Overview
What this is, core principle in 1-2 sentences.

## When to Use
Symptoms and use cases; when not to use. Small flowchart only if the decision is non-obvious.

## Core Pattern
Before/after comparison (techniques and patterns).

## Quick Reference
Table or bullets for scanning.

## Implementation
Inline code for simple patterns, links to heavy reference or tools.
```

## Skill Discovery

An agent reads the description to decide whether to load the skill now, then scans the overview and quick reference, and loads examples only when implementing. Put searchable terms early.

### Description: when to use, not what it does

Start with "Use when…", write in third person (it is injected into the system prompt), and name concrete triggers, symptoms and situations. Keep it under 500 characters if possible.

Do not summarize the skill's process or workflow in the description, because an agent may follow the summary instead of reading the body. A description saying "code review between tasks" made an agent run one review where the skill's flowchart showed two; with only the triggering conditions, the agent read the flowchart and ran both.

```yaml
# Bad: summarizes the workflow, agents follow this instead of the skill
description: Use when executing plans - dispatches subagent per task with code review between tasks

# Bad: too abstract, no trigger
description: For async testing

# Bad: names a technology the skill is not specific to
description: Use when tests use setTimeout/sleep and are flaky

# Good: triggering conditions only
description: Use when executing implementation plans with independent tasks in the current session

# Good: describes the problem
description: Use when tests have race conditions, timing dependencies, or pass/fail inconsistently

# Good: technology-specific skill with explicit trigger
description: Use when using React Router and handling authentication redirects
```

Describe the problem (race conditions, inconsistent behavior), not language-specific symptoms, unless the skill is technology-specific; then say so in the trigger.

### Keywords and naming

Use words an agent would search for: error messages ("Hook timed out", "ENOTEMPTY"), symptoms ("flaky", "hanging"), synonyms ("timeout/hang/freeze"), commands, library names and file types.

Name by what you do or the core insight, active and verb-first: `condition-based-waiting` over `async-test-helpers`, `root-cause-tracing` over `debugging-techniques`. Gerunds work well for processes (`creating-skills`, `debugging-with-logs`).

### Token efficiency

Frequently loaded skills enter every conversation, so every word costs.

- Getting-started workflows: under 150 words each.
- Frequently loaded skills: under 200 words total.
- Other skills: under 500 words where possible.

Check with `wc -w skills/<name>/SKILL.md`. Ways to stay small:

- Point to `--help` instead of listing every flag.
- Point to another skill instead of repeating its workflow.
- Compress examples to the lines that carry the pattern.
- Do not repeat what a cross-referenced skill says, explain what the command already shows, or give several examples of the same pattern.

### Cross-referencing other skills

Name the skill by its plain name and say when and why to load it, for example "Before writing the plan, load writing-plans, because it sets the plan tier." Skills are installed flat, so use `docdriven-audit`, not `playbook:docdriven-audit`. Do not use `@` links to skill files, because `@` force-loads the file into context before it is needed.

## How to Write a Rule

- Give the reason in the same or the next sentence. The reason also tells the agent where the rule does not apply.
- State the scope. If a rule holds for one skill, tool or kind of repository, say so.
- Write it as a normal sentence, without all-caps words, warning blocks or "no exceptions", because current models apply emphasized rules too widely.
- Give the goal and a done condition, not steps, unless it is a real procedure such as a release, a login path or an exact command sequence.
- Leave out what the agent can discover itself (folder tours, flag lists, inventories), because it reads the code anyway and the description goes stale. Keep exact IDs, paths, commands, ports, credential locations (never values) and gotchas the tool's help does not show.
- Write the general rule behind a correction, not the incident. Leave PR and ticket numbers, quotes and dates out of the skill and name the case in the commit message instead, because a skill full of single cases fits the agent to those cases and misses the next one. A short neutral example is fine when it makes the rule clearer; a project's own skill may name that project's systems and people, and a voice or style skill may keep the user's own wording as an example.
- Write a rule only once the decision behind it has settled. While the user is still trying an idea or weighing options ("could we…", "maybe"), do the task and propose the rule in one sentence; write it after they confirm or tell you to put it in the skill, because a rule written from the first message of an exploration often gets reverted minutes later and every agent in between works with it.
- Keep each rule in one place. Within a skill, state it once where it fits best; across skills, keep it in the owning skill and point to it in one line from the others.

## Match the Form to the Failure

Before writing guidance, classify the baseline failure, because the form that fixes one failure type measurably backfires on another.

| Baseline failure | Right form | Wrong form |
|---|---|---|
| Skips or violates a rule under pressure (knows better, does it anyway) | Rule with reason and scope; mechanical enforcement if still violated | Soft guidance ("prefer...", "consider...") |
| Complies, but output has the wrong shape (bloated prompt, buried verdict, restated spec) | Positive recipe or contract: state what the output is, its parts, in order | Prohibition list ("don't restate", "never narrate") |
| Omits a required element from something they already produce | Structural: a required field or slot in the template they fill in | Prose reminders near the template |
| Behavior should depend on a condition | Conditional keyed to an observable predicate ("if the brief exists, reference it") | Unconditional rule + exemption clauses |

Prohibitions backfire on shaping problems because, under a competing incentive ("make the prompt self-contained"), agents negotiate with "don't X". In head-to-head wording tests on dispatch-prompt guidance, the prohibition arm produced clearly more of the unwanted content than the recipe arm and trended worse than the no-guidance control. Micro-test your own case rather than assuming, and do not reach for the prohibition by default. A recipe leaves nothing to negotiate.

For whichever form you pick:

- **No nuance clauses.** "Don't X unless it matters" reopens the negotiation; one nuance clause on a winning recipe made it noisy in the same tests. Write a real exception as its own conditional on an observable predicate.
- **Exemption clauses don't scope.** "This limit doesn't apply to code blocks" still suppresses code blocks. If part of the output must be exempt, restructure so the rule cannot reach it.

## Rules That Must Not Break

Write the rule with its reason and scope. If it still gets violated, enforce it with a hook, a permission deny rule or a CI check instead of more prose or emphasis, because prose stays up to the model and a mechanism does not. Keep one plain sentence in the skill anyway, because runtimes without the hook or setting only see the prose. A deterministic rule (a forbidden command, character or file pattern) goes to tooling from the start.

## Testing

When a change is meant to fix observed behavior, check it against a no-guidance baseline: run the scenario without the change, write the smallest change that addresses what you saw, and run it again with the change. If the baseline does not show the failure, there is nothing to fix. Path, reference and wording fixes need no test.

If a rule still fails, sharpen its reason or scope, or change its form per Match the Form to the Failure. Also check the opposite failure: whether the agent now applies the rule outside its scope.

### Micro-test wording first

Full scenario runs are slow, so verify the wording with micro-tests:

1. **One fresh-context sample per call:** a raw API call, or a single-shot subagent without API access. System prompt = the realistic context the guidance will live in (the full skill or prompt template, not the guidance alone); user message = a task that tempts the failure.
2. **Include a no-guidance control.** If the control does not show the failure, stop and do not write the guidance.
3. **5+ reps per variant**, because single samples lie.
4. **Read every flagged match yourself.** Template echoes and quoted counter-examples look like hits, so automated counts alone overstate both failure and success.
5. **Variance is a metric.** When guidance lands, reps converge on one shape. Five interpretations across five reps means the wording is not binding; tighten the form before adding words.

Micro-tests verify wording; for rules an agent has an incentive to skip, follow up with a pressure scenario.

### What to test per skill type

- **Rules** (verification before completion, design before code): pressure scenarios combining time, sunk cost and authority. Success: the agent follows the rule under pressure and does not apply it where it does not belong.
- **Techniques:** application and variation scenarios, plus a check for missing information. Success: the agent applies the technique to a new case.
- **Patterns:** recognition, application and counter-examples. Success: the agent knows when and when not to apply it.
- **References:** retrieval and application, plus gaps in common use cases. Success: the agent finds and applies the right information.

Scenario design, pressure types and meta-testing are in [testing-skills-with-subagents.md](testing-skills-with-subagents.md).

## Flowcharts and Examples

Use a small flowchart only for a non-obvious decision, a loop where the agent might stop too early, or an "A vs B" choice. Use tables or lists for reference material, code blocks for code and numbered lists for linear steps. Give nodes semantic labels, not `step1` or `helper2`, and keep code out of flowcharts because it cannot be copied. Style rules are in `graphviz-conventions.dot`; `render-graphs.js` renders a skill's flowcharts to SVG for a human reader:

```bash
./render-graphs.js ../some-skill           # each diagram separately
./render-graphs.js ../some-skill --combine # all diagrams in one SVG
```

One excellent example beats several: complete, runnable, commented on why, from a real scenario, in the most fitting language. Do not port it into five languages or write fill-in-the-blank templates, because the agent ports well and copies become a maintenance burden.

## Deployment Checklist

- [ ] `name` uses only letters, numbers and hyphens; frontmatter has `name` and `description`, at most 1024 characters.
- [ ] Description starts with "Use when…", is third person, names triggers and symptoms, and does not summarize the workflow.
- [ ] Each rule carries its reason and, where it is not universal, its scope.
- [ ] No all-caps emphasis, warning blocks, "no exceptions", rationalization tables or red-flag lists.
- [ ] Goal instead of steps, unless it is a real procedure.
- [ ] No incident history, dates of decisions or quoted user messages.
- [ ] Nothing the agent can discover itself.
- [ ] Deterministic rules moved to a hook, deny rule or CI check, with at most one sentence left in the skill.
- [ ] No rule duplicated in another skill; cross-references by plain skill name with when and why.
- [ ] Always-loaded skills stay word-neutral or shrink; word count checked against the budget above.
- [ ] Guidance form matches the failure type; behavior-fixing changes checked against a no-guidance baseline.
- [ ] Supporting files only for heavy reference or reusable tools; relative links resolve.
- [ ] The repository's own checks pass.
