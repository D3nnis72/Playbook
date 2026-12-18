# Skill authoring best practices

Anthropic's full guide on skill structure, progressive disclosure, descriptions and evaluation: https://docs.claude.com/en/docs/agents-and-tools/agent-skills/best-practices. Read it when you need more detail than writing-skills gives.

The style rules in writing-skills follow the post "Rethinking Claude Code best practices": https://claude.dev/blog/rethinking-claude-code-best-practices/ (December 2026; recheck it after a model change). The points this skill relies on:

1. Write a rule as a normal sentence. All-caps emphasis such as IMPORTANT or MUST makes current models apply the rule too widely.
2. Give the reason. "Use the auth helper in API routes, because it refreshes expired tokens" also tells the model where it does not need the helper.
3. Give the goal and a done condition instead of steps, because the model picks the steps once it knows the goal. A real procedure, such as a release, fits in a skill.
4. Leave out what the model can see from the code, such as the folder structure, because it reads the code anyway and the description goes stale. Keep what it cannot see, such as the exact test command.
5. Drop "think hard" and "be thorough"; the effort level sets that.
6. A "never" or "always" in prose is still up to the model. A rule that must not break becomes a deny rule, a hook or a CI check, plus one plain sentence in the instructions, because some runtimes only read the prose. Cloud runs may not read the repository's settings, so CI catches what they miss. A hook blocks with exit code 2; exit code 1 counts as a broken hook and the agent carries on.
7. If a rule holds for one skill or subagent only, say so, because a deny rule applies all the time.
8. A skill is still an instruction the model can skip. Test a procedure skill by following it yourself in a fresh clone and fixing the steps that fail.
9. Instructions go stale when the model changes. For a rule that fixed an old mistake, check whether the mistake comes back without it before keeping it.
