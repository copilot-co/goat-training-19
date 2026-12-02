# GOAT agent system design

Design the smallest system that can succeed. Write the operating decisions before choosing how
many agents to run.

## Outcome + inputs

- **Outcome**: every failed CI run on a GOAT pull request gets one diagnosis, and a developer
  fixes the cause under plan approval. Done means CI is green and no checks were weakened.
- **Inputs**: the PR number, head commit, failed CI log, and PR diff.
- **Output format**: one comment with Evidence, Qualified cause (with confidence), and Next step,
  as defined in the `failed-build-brief` skill.

## Roles + handoffs

| Role | Agent, workflow, or person | Scope | Hands off to | Definition of done |
|---|---|---|---|---|
| Detect | `ci-doctor` agentic workflow | Failed CI runs on PRs | PR author, through one comment | One comment with evidence, cause, next step |
| Sweep | Hourly Copilot Automation | Failed runs CI Doctor missed | PR author, through one comment | No failed PR left without a diagnosis |
| Deep triage | `ci-triage` dynamic workflow | One PR, on request | Owner, at the approval checkpoint | Verified verdict, posted only after approval |
| Investigate | `ci-log-investigator`, `diff-investigator`, `test-investigator` | Logs, diff, tests (independent) | `pr-42-coordinator` | Findings with file, line, and command output |
| Reconcile | `pr-42-coordinator` | Combine findings | Developer | One report; disagreements named |
| Fix | Developer with Copilot in plan mode | The cause only | Reviewer, through the PR | CI green, plan approved, no `@ts-ignore` |

Why this many agents: detection needs no handoffs, so CI Doctor is one agent. The three
investigations share no files, so they run in parallel under one coordinator. The fix touches
linked files (`invoice.ts`, `web/src/types.ts`), so it stays with one session.

## Controls + owner

| Control | Setting |
|---|---|
| Access (read, write, run) | Investigators: read, search, execute. Coordinator: read, search, agent. CI Doctor: read permissions, one `add-comment`. `ci-triage`: five allowlisted `gh` commands. |
| Acceptance checks | `npm run check` passes in CI. Billing tests assert the total including tax. |
| Limits | CI Doctor: 1 comment, 10 minute timeout, `network: defaults`. `ci-triage`: dry run by default. |
| Escalation | Low confidence or disagreeing findings go to the owner instead of a fix. |
| Owner (reviews results, can pause runs) | GOAT platform team lead. Can disable `ci-doctor` (`gh aw disable ci-doctor`), pause the Automation, and approve or reject plans. |

## Execution approach

Event-driven detection (agentic workflow), a scheduled sweep (Automation), on-demand deep triage
(dynamic workflow with a checkpoint), and a human-approved fix (plan mode).
