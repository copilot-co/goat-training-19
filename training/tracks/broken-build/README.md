# Track: Broken build

A teammate opened **PR #42, "Checkout refactor"**, and the TypeScript build failed. Across five
exercises you build an agent system that investigates the failure, automates the investigation,
puts guardrails around it, and then fixes it with a person approving the plan.

**Best for:** teams that live in pull requests and CI, and want agents that explain failures.

## Setup

Follow the [training start guide](../../README.md).

## Exercises

| # | Exercise | You build |
|---|---|---|
| 1 | [Approaches to agent coordination](exercises/01-approaches-to-agent-coordination.md) | Three investigators, a coordinator and the `failed-build-brief` skill. One agent compared with three on why PR #42 fails. |
| 2 | [Coordinating multiple agents](exercises/02-coordinating-multiple-agents.md) | Missing tests with `/fleet`, eSIM activation with `/orchestrate`, and a "PR #42 recovery" Project. |
| 3 | [Automating workflows](exercises/03-automating-workflows.md) | CI Doctor (agentic workflow), `ci-triage` (dynamic workflow) and an hourly Copilot Automation. |
| 4 | [Guardrails and human control](exercises/04-guardrails-and-human-control.md) | An access audit, a one-output workflow and approval checkpoints. |
| 5 | [Design and run your agent system](exercises/05-design-your-agent-system.md) | A written design, and the full loop that closes PR #42. |

```mermaid
flowchart LR
  E0[0 Setup: PR #42 fails] --> E1[1 Agent team investigates]
  E1 --> E2[2 Fleet tests, orchestrated eSIM, Project]
  E2 --> E3[3 Investigation runs automatically]
  E3 --> E4[4 Least privilege and checkpoints]
  E4 --> E5[5 Fix under plan approval, CI green]
```

## Files

| Path | Contents |
|---|---|
| `track.json` | The manifest that setup, catch-up and the bootstrap read |
| `scenario/` | The PR #42 change, its description and a reference fix. Facilitator notes are in `scenario/README.md`. |
| `solutions/exercise-N/` | Reference files, laid out like a goat-app checkout |

## Catch up

Inside your goat-app copy, on `main`:

```bash
node "$PWD/training/scripts/goat.mjs" catch-up broken-build 3
git add -A && git commit -m "Catch up to exercise 3" && git push
```
