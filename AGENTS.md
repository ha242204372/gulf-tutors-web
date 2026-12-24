# Working rules for this repository

These rules apply to people and to AI assistants (ChatGPT, Claude, Cursor, and others) that change this code.

## Source of truth

- The canonical branch is `mutqan`. The live Docker deployment is built from it.
- Do not commit directly to `mutqan`. Create a short-lived branch per change, for example `feature/short-name`, and open a pull request into `mutqan`.
- Do not change the server by hand. Every change goes through git.
- Do not push to `main`, `cursor/gcc-tutoring-marketplace-a071`, or `claude/mutqan-pool-fix-1798120460`. Those are archives.

## Before you edit

1. `git fetch origin && git checkout -b feature/<short-name> origin/mutqan`
2. Read the file you are changing before editing it. Keep existing line endings (some files use CRLF).

## Checks (must pass before a pull request)

```bash
npm ci
npm run typecheck
npm run build
npm run market-test      # needs a local PostgreSQL in DATABASE_URL (localhost only)
npm run qa:adversarial   # the PostgreSQL restart check runs only when QA_PG_CTL and QA_PG_DATA are set
```

The `market-test` and `qa:adversarial` scripts create their own schemas and drop them afterwards. They do not touch other data.

## Commits and pull requests

- One fix per commit. The commit message states the bug and the fix in the first line.
- Do not add model names or session links to commit messages or pull request descriptions.
- Secrets never go in git. `.env` and `.env.*` are git-ignored; keep it that way.
- Do not change migrations that have already been merged. Add a new numbered file instead.

## Deployment

- Deploy with `git pull && docker compose up -d --build` on the server (see README, "Deploy with Docker").
- Run no database command by hand on production. Migrations run on container start.
- Demo data (`SEED_DEMO=1`) and demo flags (`VIZPROLMS_DEMO_EARLY`, `VIZPROLMS_TEST_HOLDS`) are for local testing only. The API refuses to start in production with a demo flag set.
