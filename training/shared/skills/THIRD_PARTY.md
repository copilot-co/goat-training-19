# Third-party skills

The skill in this folder was written by another team and copied here as is. It shows a common
practice: you do not have to write every skill yourself. Find a published skill that fits, copy it
into `.github/skills/`, keep its license and attribution, and pin the version you reviewed.

The files are unchanged. Do not edit them here. If you want different behavior, write your own
skill that builds on it, as the UI track does with `design-image-to-code`.

| Skill | Source | Pinned commit | License |
|---|---|---|---|
| `web-design-guidelines` | [vercel-labs/agent-skills, `skills/web-design-guidelines`](https://github.com/vercel-labs/agent-skills/tree/53b6e3ddf96b3fa83af97b1783ed805b582ad3a7/skills/web-design-guidelines) | `53b6e3ddf96b3fa83af97b1783ed805b582ad3a7` | MIT, see `web-design-guidelines/LICENSE` |

`web-design-guidelines/references/command.md` is a snapshot of
[vercel-labs/web-interface-guidelines `command.md`](https://github.com/vercel-labs/web-interface-guidelines/blob/434b7f91364665f2f733b310ec54809bf8f37937/command.md)
at commit `434b7f91364665f2f733b310ec54809bf8f37937`. The `LICENSE` file next to it is the MIT
license from that repository. The SKILL.md records the snapshot's SHA-256, so you can confirm the
file was not changed:

```bash
shasum -a 256 shared/skills/web-design-guidelines/references/command.md
```

## Notices

- `web-design-guidelines`: Copyright (c) 2025 Vercel Labs. Licensed under the MIT License.
  Distributed here without modification.

## Updating a copied skill

1. Read the upstream changes since the pinned commit.
2. Copy the new files over the old ones, with no local edits.
3. Update the pinned commit in this table and, for `web-design-guidelines`, confirm the SHA-256.
4. Re-run the track that uses the skill to confirm the agents still behave as the guide expects.

## How a track installs them

A track lists shared skills per exercise in its `track.json`, for example
`{ "n": 1, ..., "sharedSkills": ["web-design-guidelines"] }`. The Exercise 1
guide shows how to copy them by hand. `goat.mjs catch-up <track> <n>` copies every shared skill
listed for exercises 1 to n into `.github/skills/<name>/` in the learner's goat-app copy, with
their license files.
