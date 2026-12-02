# GOAT agent access audit

Audit date: fill in. Owner: fill in.

For each agent or workflow, list what it can read, write, and run, compare that with what its job
needs, and remove the rest.

## Custom agents (`.github/agents/`)

| Agent | Job | Before | After | Removed and why |
|---|---|---|---|---|
| `ci-log-investigator` | Read failed CI logs | read, search, execute, edit, web | read, search, execute | `edit`: reports only. `web`: logs come from `gh`. |
| `diff-investigator` | Read the PR diff and find consumers | read, search, execute, edit, web | read, search, execute | `edit`: reports only. `web`: the diff comes from `gh`. |
| `test-investigator` | Run typecheck and tests | read, search, execute, edit, web | read, search, execute | `edit`: must not change tests to make them pass. `web`: not needed. |
| `pr-42-coordinator` | Delegate and reconcile | read, search, agent, execute, edit | read, search, agent | `execute` and `edit`: specialists gather evidence; the coordinator only reports. |

`execute` is still broad: it allows any shell command. Narrow it per session with CLI permission
rules. Deny rules win over every allow rule.

```bash
copilot --agent ci-log-investigator \
  --allow-tool 'shell(gh run list:*)' --allow-tool 'shell(gh run view:*)' \
  --deny-tool 'shell(git push)' --deny-tool 'write'
```

## Agentic workflow: `ci-doctor`

| | Before (Exercise 3) | After (Exercise 4) |
|---|---|---|
| Runs on | every completed CI run, any branch | failed CI runs from pull requests, not `main` |
| Agent job permissions | contents, actions, pull-requests, issues: read | contents, actions, pull-requests: read |
| GitHub tools | toolsets `default`, `actions` | toolsets `repos`, `pull_requests`, `actions` |
| Network | not set | `defaults` |
| Safe outputs | `add-comment` (default max 1), `create-issue`, plus built-in `noop`, `missing-tool`, `missing-data`, `report-incomplete` that can open issues | `add-comment`, max 1. Everything else turned off. |
| Write job | `safe_outputs` with issues, pull-requests, discussions: write | same job; it can only post one comment |

Proof: the compiled config in `ci-doctor.lock.yml` is `{"add_comment":{"max":1,"target":"*"}}`.

## Dynamic workflow: `ci-triage`

| | Before | After |
|---|---|---|
| Commands | any `gh` command | `gh pr view`, `pr diff`, `pr comment`, `run list`, `run view` only |
| Default behavior | posts a comment | dry run: returns the draft, posts nothing |
| Posting | immediate | `publish: true` and a `ctx.pause` checkpoint a person must resume |

## Copilot Automation: hourly CI failure check

| Tool | Needed? |
|---|---|
| `github/actions_list`, `github/actions_get`, `github/get_job_logs` | Yes: find and read failed runs |
| `github/pull_request_read` | Yes: read the diff |
| `github/add_issue_comment` | Yes: the one output |
| Anything else | No. Do not add it. |
