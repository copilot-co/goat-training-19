# Automation spec: Hourly CI failure check

Copilot Automations are configured in GitHub or the Copilot app, not stored in Git. Keep this spec
in the repository so the team can review it and recreate the automation the same way.

| Setting | Value |
|---|---|
| Name | GOAT hourly CI failure check |
| Repository | your copy of this repository |
| Trigger | Schedule, every hour |
| Tools | `github/actions_list`, `github/actions_get`, `github/get_job_logs`, `github/pull_request_read`, `github/add_issue_comment` |
| Owner | the person who completes Exercise 3 |

## Prompt

```text
You are GOAT's CI watcher. Look at runs of the "CI" workflow that failed in the last hour.
For each failed run that belongs to an open pull request:
1. Read the logs of the failed job and find the exact error lines.
2. Read the pull request diff and match the errors to the change that caused them.
3. If this pull request already has a comment that starts with "### Hourly CI check" for the same
   commit, skip it.
4. Otherwise post one comment that starts with "### Hourly CI check" with three sections:
   Evidence, Qualified cause (with confidence), and Next step.
If nothing failed in the last hour, do nothing.
```

## Why an Automation and not an agentic workflow

- It runs on a schedule you choose and repeats the same job, without a workflow file in the repo.
- It is configured where Copilot runs, so you can change the prompt or schedule without a commit.
- An agentic workflow (Exercise 3A) reacts to each CI event as it happens. This automation sweeps
  up anything that was missed, once an hour.
