# Track manifests

Every track folder under `tracks/` has a `track.json` that describes how to provision a learner's
goat-app copy for that track and which guides and solutions to publish. The format is defined by
[`tracks/track.schema.json`](../../tracks/track.schema.json). `tracks/index.json` lists the
tracks in picker order and marks the default.

Two consumers read these files:

- `scripts/goat.mjs`, which learners, trainers and CI run against a goat-app checkout.
- The orchestration bootstrap, which provisions learner repositories from goat-app and publishes a
  track's exercises.

## Layout of a track

```text
tracks/<id>/
  track.json            the manifest
  README.md             track overview, the first page a learner reads
  exercises/01..05-*.md the five guides
  scenario/             files that setup applies to goat-app
  solutions/exercise-N/ reference files, laid out like a goat-app checkout
```

Shared material lives in `shared/`: the setup guide, the Exercise 5 design template
(`shared/docs/AGENT-SYSTEM.md`) and third-party skills (`shared/skills/`).

## Fields

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Folder name under `tracks/`. Lowercase words joined by `-`. |
| `title`, `summary` | yes | Picker label and one sentence for the picker. |
| `readme` | no | Track overview guide. Defaults to `README.md`. |
| `goatApp.repo`, `goatApp.ref` | yes | App template to copy, for example `copilot-co/goat-app` at `main`. |
| `goatApp.requires` | no | App capabilities the track needs. Today only `react-storefront`. Tooling refuses the track when the app lacks one. |
| `environments` | yes | Any of `codespaces`, `docker`, `fork`. |
| `requiredTools` | yes | Tool ids (`node`, `gh`, `copilot-cli`, `copilot-app`, `gh-aw`, `playwright`) with optional `version` and `for`. |
| `requiredFeatures` | no | Account features: `copilot-automations`, `copilot-projects`, `usage-based-billing`, `rulesets`. |
| `secrets` | no | Repository secrets the learner creates, with who sets them (`setBy`) and the exercise that needs them. |
| `repoSettings` | no | `actions` and `issues` booleans the learner repository needs enabled. |
| `labels` | no | Labels created during setup (`name`, six digit `color`, `description`). |
| `scenario` | yes | Ordered setup steps. See below. |
| `exercises` | yes | Exactly five entries `n` 1 to 5 with `title`, `guide`, `solution`, optional `sharedSkills`, and optional `remove` (app paths that catch-up deletes after copying the solution). |
| `catchUp.exclude` | no | Paths in solutions that catch-up never copies. A pattern ending in `/` matches a folder. |
| `fix` | no | Reference repair applied in Exercise 5. `from` is a folder, `onto` is `main` or `branch-pr`. |

Paths are relative to the track folder.

## Scenario steps

Steps run in order on a fresh goat-app copy with a clean working tree.

| `type` | Fields | What setup does |
|---|---|---|
| `overlay` | `from`, `commit` | Copies the folder over the app root and commits on `main`. |
| `assets` | `from`, `commit`, optional `to` | Copies the folder into `to` (default the app root) and commits on `main`. |
| `issues` | `from` | Opens one issue per `*.md` file. Front matter gives `title:` and `labels: [a, b]`. The rest is the body. |
| `branch-pr` | `from`, `branch`, `commit`, `title`, `body` | Pushes `main`, creates `branch`, copies the folder, commits, pushes and opens a pull request with the body file. Must be the last step. |

With `--local`, setup skips everything that contacts GitHub (labels, issues, pushes, pull
requests). `branch-pr` then leaves the checkout on the scenario branch.

## Example

```json
{
  "$schema": "../track.schema.json",
  "id": "broken-build",
  "title": "Broken build",
  "summary": "PR #42 fails the TypeScript build. Agents investigate it, automate the investigation, and fix it under plan approval.",
  "goatApp": { "repo": "copilot-co/goat-app", "ref": "main", "requires": [] },
  "environments": ["codespaces", "docker", "fork"],
  "requiredTools": [{ "id": "node", "version": ">=20" }, { "id": "gh-aw", "for": "Exercise 3A" }],
  "scenario": [
    { "type": "branch-pr", "from": "scenario/files", "branch": "scenario/pr-42-checkout-refactor",
      "commit": "Checkout refactor: represent order totals as Money",
      "title": "Checkout refactor", "body": "scenario/PR_BODY.md" }
  ],
  "exercises": [
    { "n": 1, "title": "Approaches to agent coordination",
      "guide": "exercises/01-approaches-to-agent-coordination.md", "solution": "solutions/exercise-1" }
  ],
  "catchUp": { "exclude": ["README.md", "automations/"] },
  "fix": { "from": "scenario/fix", "onto": "branch-pr" }
}
```

The example is shortened. A real manifest lists all five exercises.

## Commands

```bash
node scripts/goat.mjs list                                  # tracks and summaries
node scripts/goat.mjs validate [track]                      # schema, paths, index.json
node scripts/goat.mjs setup <track> [--local] [--app path] [--branch name]  # apply the scenario
node scripts/goat.mjs catch-up <track> <n> [--app path]     # copy solutions 1 to n and shared skills
node scripts/goat.mjs fix <track> [--app path]              # apply the reference repair
```

`--skip-requires` lets maintainers validate a track before goat-app has a capability in
`goatApp.requires`. Learners should not need it.

For tracks that open a pull request, `--branch <name>` overrides the manifest's scenario branch.
To repeat setup, start from `main` and pass an unused branch name without editing the manifest
or script.

## Provisioning order for the bootstrap

1. Read `tracks/index.json` and the chosen `tracks/<id>/track.json`.
2. Create the learner repository from `goatApp.repo` at `goatApp.ref`. Apply `repoSettings`.
3. Check `goatApp.requires` and `requiredTools` for the chosen environment.
4. Run `goat.mjs setup <id> --app <checkout>` with the learner's credentials, or replay the
   scenario steps above.
5. Publish `readme`, the five guides and `shared/exercises/00-setup.md`.
6. Tell the learner which `secrets` to create and in which exercise.
