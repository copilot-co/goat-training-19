# Exercise 1: Approaches to agent coordination

> Deck section: **Approaches to agent coordination** (exercise slide: Agents, Single, Multi)

PR #42 ("Checkout refactor") failed the TypeScript build. In this exercise you build a small team
of specialist agents, investigate the failure with one agent, then investigate it again with the
team, and compare the two approaches.

<!-- provisioned-note -->
> This repository includes the exercises, scripts, and reference files in `training/`.
> Run the commands in this guide from the repository root.
<!-- provisioned-note -->

## Goal

| Part | Slide text | You will |
|---|---|---|
| 1A Build Your Agent Team | Create and configure specialized agents. | Add three investigators, a coordinator, and a shared skill. |
| 1B Run the single-agent approach | Ask Copilot to review the application across the three areas. | Ask one agent to cover CI logs, the diff, and tests. |
| 1C Run the multi-agent approach | Delegate the independent investigations to multiple agents. | Have the coordinator delegate the same three areas in parallel. |

## Starting state

- You finished [Exercise 0: Setup](../../../shared/exercises/00-setup.md). `main` is green and PR #42 is open and failing.
- Write down your PR number. This guide calls it `PR #42`; replace `42` with your number.

## 1A: Build Your Agent Team

Custom agents give a specialist a role, instructions, and tools. Skills bundle a reusable process
that any agent can load. You will create both.

| File | Role |
|---|---|
| `.github/agents/ci-log-investigator.agent.md` | Reads the failed run and step log |
| `.github/agents/diff-investigator.agent.md` | Reads the PR diff and finds code still using the old contract |
| `.github/agents/test-investigator.agent.md` | Runs checks locally and explains test coverage |
| `.github/agents/pr-42-coordinator.agent.md` | Delegates to the three investigators and reconciles results |
| `.github/skills/failed-build-brief/SKILL.md` | The brief and report format every investigator uses |

1. Start a Copilot session on `main` in your goat-app copy (Copilot app, Copilot CLI, or preferred IDE).
2. Create the skill first. Paste this prompt:

   ```text
   Create a skill at .github/skills/failed-build-brief/SKILL.md for the GOAT repo.
   Frontmatter: name "failed-build-brief" and a description that says to use it whenever an agent
   investigates or delegates a CI failure.
   Body:
   - A brief template table with Goal, Context, Boundaries, Output, Success check.
     Context = failed run ID, PR commit SHA, failed step log, PR diff, .github/workflows/ci.yml.
     Boundaries = read only; do not edit code, rerun CI, publish comments, or merge.
     Output = likely cause, cited evidence, uncertainty, next useful check.
     Success check = evidence matches the run ID and commit; label anything not verified.
   - A Markdown report format with those four output sections.
   - GOAT-specific checks: Order field errors usually mean a rename in src/orders that a consumer
     (src/billing, web/src storefront types) did not follow; a compiler "Did you mean" is a hint, not a fix.
   ```

3. Create the three investigators. Paste this prompt:

   ```text
   Create three custom agents in .github/agents/ for the GOAT repo. Each file needs frontmatter
   with name, description, and tools: ["read", "search", "execute", "edit", "web"].
   Each agent must use the failed-build-brief skill and stay in its own scope.
   1. ci-log-investigator: finds the failed run with gh run list, reads only the failed step with
      gh run view <id> --log-failed, checks .github/workflows/ci.yml. Returns run ID, commit SHA,
      failing job and step, exact error lines, files referenced.
   2. diff-investigator: reads gh pr diff, and for every renamed or removed symbol searches the
      repo for remaining uses, including the web/src storefront. Returns changed contracts and every
      consumer still using the old contract with file and line.
   3. test-investigator: checks out the PR branch, runs npm ci, npm run typecheck, npm test, and
      compares tests/ with the modules in the failure. Returns commands and results, untested
      modules, and why npm test did or did not catch the failure.
   ```

4. Create the coordinator. Paste this prompt:

   ```text
   Create .github/agents/pr-42-coordinator.agent.md with tools: ["read", "search", "agent",
   "execute", "edit"]. It writes one failed-build-brief per specialist, delegates in parallel to
   ci-log-investigator, diff-investigator, and test-investigator, then reconciles their evidence
   into one report in the skill's format. It must call out disagreements between specialists.
   ```

5. Review the files. The `tools` lists are broader than these agents need. **That is on purpose:** you will audit and trim them in Exercise 4.
6. Run `/agent` and confirm all four agents appear. Run `/skills` and confirm `failed-build-brief` is listed. If you don't see them, reload so Copilot sees the new files (restart the CLI, or start a new app session). 
7. Commit the files to `main` and push:

   ```bash
   git add .github/agents .github/skills
   git commit -m "Add PR investigation agent team"
   git push
   ```

## 1B: Run the single-agent approach

Use one agent with no custom role. Start a **new** session on `main` (no agent selected) and paste:

```text
PR #42 in this repository failed its CI build. Review the application across three areas and
find the likely cause:
1. CI logs: the failed run and step for PR #42.
2. The diff: what PR #42 changed and what still depends on the old code.
3. Tests: run the checks on the PR branch and explain why tests did or did not catch it.
Read only. Do not edit code, rerun CI, comment, or merge.
Return a likely cause, cited evidence, uncertainty, and the next useful check.
```

While it runs, note how long it takes and how much of its context goes to each area.
Save the answer as `notes/1b-single-agent.md`. The `notes/` folder is in `.gitignore`, so your notes
stay local.

## 1C: Run the multi-agent approach

Now delegate the same three investigations. Start a **new** session and pick the coordinator.

- Copilot CLI: run `/agent`, choose `pr-42-coordinator`, then paste the prompt below. Or run
  `copilot --agent pr-42-coordinator` and paste it.
- Copilot app: start a session and select the `pr-42-coordinator` agent, then paste the prompt.

```text
Investigate the failed CI build on PR #42. Delegate the CI log, diff, and test investigations to
the specialist agents at the same time, then reconcile their findings into one failed build report.
```

Watch the subagents start. Each one gets its own brief and its own context window.
Save the answer as `notes/1c-multi-agent.md`.

## Compare the two runs

Fill in this table. There is no single right answer; the point is to choose the smallest effective
system.

| Question | Single agent (1B) | Multi agent (1C) |
|---|---|---|
| Did it cite the TS2551 line in `src/billing/invoice.ts`? | | |
| Did it warn that the suggested `subtotalCents` fix is wrong (drops sales tax)? | | |
| Did it find `web/src` (`types.ts`, `OrderConfirmation.tsx`) still reading `order.totalCents`? | | |
| Did it explain why `npm test` passed? | | |
| Time to answer | | |
| Anything a human had to correct? | | |

Discussion: this is a small, tightly linked failure. Many teams find one agent is enough here, and
that the team adds value when the areas are larger or need different tools. Keep that in mind for
Exercise 5.

## You should now have

- [ ] Four agents in `.github/agents/` and one skill in `.github/skills/failed-build-brief/`, on `main`
- [ ] Two investigation reports for PR #42 and a completed comparison table
- [ ] A qualified cause: an incomplete rename; billing still reads `order.totalCents`

## Catch up

If you fell behind, copy the reference files into your goat-app copy and commit them. Run this
inside your copy:

```bash
node "$PWD/training/scripts/goat.mjs" catch-up broken-build 1
git add .github && git commit -m "Catch up to exercise 1" && git push
```

Reference files: [`solutions/exercise-1`](../solutions/exercise-1).

Next: [Exercise 2: Coordinating multiple agents](02-coordinating-multiple-agents.md)
