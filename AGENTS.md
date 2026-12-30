# Working rules for this repository

These rules apply to people and to AI assistants (ChatGPT, Claude, Cursor, and others) that change this code.

## Source of truth

- The active branch is `claude/project-thread-q40x2q`. It holds the work of pull requests 2 to 17, and the live Docker deployment is built from it.
- Do not commit directly to it. Create a short-lived branch per change, for example `feature/short-name`, and open a pull request into it.
- When the owner merges that line of work into another branch, change the branch name here and in README.md in the same pull request.
- Do not change the server by hand. Every change goes through git.
- Do not push to `main`, `mutqan`, `refine/vizprolms-rename`, `cursor/gcc-tutoring-marketplace-a071`, or `claude/mutqan-pool-fix-1798120460`. Those are archives.

## Before you edit

1. `git fetch origin && git checkout -b feature/<short-name> origin/claude/project-thread-q40x2q`
2. Read the file you are changing before editing it. Keep existing line endings (some files use CRLF).

## Checks (must pass before a pull request)

```bash
npm ci
npm run typecheck
npm run build
npm run check-test       # the questions and scoring of the level check
npm run market-test      # needs a local PostgreSQL in DATABASE_URL (localhost only)
npm run payments-test
npm run web-test         # needs the build from the step above
npm run qa:adversarial   # the PostgreSQL restart check runs only when QA_PG_CTL and QA_PG_DATA are set
```

The test scripts create their own schemas and drop them afterwards. They do not touch other data.

## Commits and pull requests

- One fix per commit. The commit message states the bug and the fix in the first line.
- Do not add model names or session links to commit messages or pull request descriptions.
- Secrets never go in git. `.env` and `.env.*` are git-ignored; keep it that way.
- Do not change migrations that have already been merged. Add a new numbered file instead.

## Deployment

- Deploy with `git pull && docker compose up -d --build` on the server (see README, "Deploy with Docker").
- Run no database command by hand on production. Migrations run on container start.
- Demo data (`SEED_DEMO=1`, `SHOW_DEMO=1`) is for staging and local testing only. Demo flags (`VIZPROLMS_DEMO_EARLY`, `VIZPROLMS_TEST_HOLDS`) are for local testing only: the API refuses to start in production with a demo flag set.
