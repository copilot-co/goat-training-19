# Start the Broken build exercises

Fork and clone this repository to your computer.

This repository is public. Codespaces attendees need write access to their assigned repository,
which the trainer grants. Fork and Docker attendees can fork it without extra access.

## Set up

Check that Node.js 20 or later, Git, GitHub CLI, and Copilot CLI are available. Sign in with
`gh auth login` if needed. Other account features and tools are listed in
[`track.json`](tracks/broken-build/track.json); some are needed only in later exercises.

Any file-based scenario changes are already included in this repository.
After forking and cloning, enable Issues and GitHub Actions in your fork's settings. Then run this
command from the repository root to create the remaining issues or pull requests:

```bash
node training/scripts/goat.mjs setup broken-build
```

Run `npm ci` if your environment has not already installed dependencies, then run
`npm run check` on `main`. For the broken-build track, the scenario pull request is expected
to fail its build; use its actual number instead of 42.

## Exercises

Start with [Exercise 1](tracks/broken-build/exercises/01-approaches-to-agent-coordination.md). All five guides and their
reference files are in `training/tracks/broken-build/`. Run commands from the repository root.

To catch up, run `node training/scripts/goat.mjs catch-up broken-build N`, then review,
commit, and push the changes. Exercise 3 requires your own GitHub authentication and secrets;
the provisioning workflow does not install a Copilot token.
