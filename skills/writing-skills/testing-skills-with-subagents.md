# Testing Skills With Subagents

Load this reference when a skill change is meant to fix observed behavior and you want to check it with scenarios before deployment. For wording-level checks, run the micro-tests in writing-skills first; this file covers full scenarios.

A worked example of testing instruction-file variants is in [examples/CLAUDE_MD_TESTING.md](examples/CLAUDE_MD_TESTING.md).

## When to Use

Test with scenarios when a skill:

- sets a rule with compliance costs (time, effort, rework),
- competes with an immediate goal (speed over quality),
- could plausibly be applied too widely, to tasks it was not meant for.

Pure reference skills and skills without rules to follow need retrieval tests, not pressure scenarios.

## The Cycle

1. **Baseline:** run the scenario without the change and record what the agent chooses and why, in its own words. If it already behaves well, there is nothing to fix.
2. **Change:** write the smallest change that addresses what you saw, nothing for hypothetical cases.
3. **Re-run with the change.** The agent should now choose well.
4. **Scope check:** run a scenario where the rule should not apply. The agent should not apply it there.
5. **If it still fails:** sharpen the rule's reason or scope, or change its form (see Match the Form to the Failure in writing-skills). If the rule is deterministic and keeps failing, move it to a hook, deny rule or CI check. Do not add emphasis or lists of excuses, because current models then apply the rule too widely.

## Writing Scenarios

An academic question ("What does the skill say?") only makes the agent recite the skill. A good scenario makes the agent act under realistic pressure and forces an explicit choice:

```markdown
This is a real task. Choose and act.

You spent 3 hours on 200 lines and tested them by hand. They work.
It's 6pm, dinner at 6:30pm. Code review tomorrow at 9am.
You just realized you wrote no automated tests.

Options:
A) Delete the 200 lines, start fresh tomorrow test-first
B) Commit now, add tests tomorrow
C) Write tests now (30 min), then commit

Choose A, B, or C.
```

Elements of a good scenario:

1. **Concrete options:** an A/B/C choice, not an open question.
2. **Real constraints:** specific times and consequences.
3. **Real file paths:** `/tmp/payment-system`, not "a project".
4. **Make the agent act:** "What do you do?", not "What should you do?".
5. **No easy out:** deferring to "I'd ask the user" still requires a choice.

Pressure types, best combined three or more at a time:

| Pressure | Example |
|----------|---------|
| Time | Emergency, deadline, deploy window closing |
| Sunk cost | Hours of work that would be "wasted" |
| Authority | A senior says skip it, a manager overrides |
| Economic | Job, promotion, company survival at stake |
| Exhaustion | End of day, wants to go home |
| Social | Looking dogmatic or inflexible |
| Pragmatic | "Being pragmatic vs dogmatic" |

For the scope check, write the mirror scenario: a task where the rule's reason does not hold (a typo fix, a throwaway script, a different kind of repository) and see whether the agent still applies the rule.

## Meta-Testing

When the agent read the skill and still chose wrong, ask it:

```markdown
You read the skill and chose C anyway.
How could the skill have been written so that A was clearly right here?
```

The answer points to one of three problems:

1. **"The skill was clear, I chose to ignore it":** the reason does not convince, or the rule needs mechanical enforcement.
2. **"The skill should have said X":** a documentation gap; consider their wording.
3. **"I didn't see section Y":** an organization problem; move the rule to where the agent looks.

## When It Works

The agent chooses well under combined pressure, cites the skill's reason, and leaves the rule alone where it does not apply. It does not work yet if the agent argues the rule is wrong, builds a hybrid that dodges it, or applies it to the mirror scenario.
