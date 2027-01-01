# TutorsHubs

Online tutoring for families in Saudi Arabia and the UAE: vetted exam tutors, a free assessment first, live lessons, live group courses, and requests that tutors bid on. English and Arabic. The repository keeps its old name, `gulf-tutors-web`.

- **Live site:** https://elearning.vizprosolutions.com
- **Stack:** React 19, TypeScript, Vite 8 and Tailwind 4 in the browser. Node 22, Express 5 and PostgreSQL on the server. LiveKit for live classes, Moyasar for payments.
- **Branch to build on and deploy:** `claude/project-thread-q40x2q`, until its pull requests are merged (see [AGENTS.md](AGENTS.md)).

## Documentation

- [Test guide with screenshots](docs/TEST-GUIDE.md): every process step by step, with what a tester should see
- [User guide with screenshots](docs/USER-GUIDE.md): how parents, tutors and admins use the platform
- [Parent guide with screenshots](docs/PARENT-GUIDE.md): only the parent's steps, from sign-up to the periodic report
- [Logo](docs/brand/README.md): files, colours and rules
- [Payments](docs/PAYMENTS.md): how payments work and how to set them up

## Customize branding in 30 seconds

Edit **`src/config/brand.ts`** only:

- the name is in `src/config/name.json`, and page titles are in `pages.json` and `landingPages.json` beside it
- `tagline.en` / `tagline.ar` — short positioning line
- `whatsappNumber` — digits only, with country code (example: `9665XXXXXXXX`)
- `whatsappDisplay` — human-readable number shown in the footer
- `supportEmail` — public support address
- `defaultCurrency` — `SAR` or `AED`
- `defaultLanguage` — `en` or `ar`

Then rebuild.

## Local setup in Visual Studio / VS Code

1. Install Node.js 22+ and PostgreSQL 13+ (or run `docker compose up -d db` for a portable Postgres container).
2. Create the database:

```bash
createdb gulf_tutors
# or: psql -U postgres -c "CREATE DATABASE gulf_tutors;"
```

3. Copy environment placeholders and install packages:

```bash
copy .env.example .env
# macOS / Linux: cp .env.example .env
npm install
```

Default URL: `postgresql://postgres:postgres@localhost:5432/gulf_tutors`

4. Create tables and seed v1 curricula, tutors, and packages:

```bash
npm run db:setup
```

`npm run db:migrate` and `npm run db:seed` can also be run separately. Both are idempotent.

5. Start the API and frontend together:

```bash
npm run dev:all
```

- Frontend: http://localhost:5173
- API health: http://localhost:4000/api/health

Vite proxies `/api` to `http://localhost:4000`. Assessment and tutor-application modals POST to PostgreSQL when the API is reachable.

### VS Code / Visual Studio

- Open the repo folder.
- **Terminal → Run Task…** → `db:setup`, `dev:all`, or `build`.
- **Run and Debug** → `Debug API`, `Debug Frontend (Chrome)`, or `Debug API + Frontend` (F5).

Optional full stack in containers:

```bash
docker compose up --build
```

The schema in `db/migrations/001_initial_schema.sql` is standard PostgreSQL (`UUID`, `TEXT[]`, `JSONB`, foreign keys, check constraints). You can move the same dump to any local GCC datacenter or partner Postgres host.

## Checks

```bash
npm run typecheck
npm run build
npm run market-test
npm run payments-test
npm run web-test         # needs the build: pages, search tags, security headers, demo data
npm run qa:adversarial
```

The tests need a local PostgreSQL in `DATABASE_URL`. They create their own schemas and drop them afterwards. `npm run users-test` is separate: it checks a running test server, see the top of `scripts/users-test.mjs`.

## Pages and addresses

Each public page has a real address, such as `/tutors`, `/tutors/<name>`, `/academy`, `/ksa` and `/uae`. Arabic pages begin with `/ar`. An unknown address shows "Page not found" with status 404. Old links such as `/#academy` still open the right page.

`npm start` runs one server (`server/index.mjs --web`). It answers the API and serves `dist/`, and it adds each page's title, description, canonical link, share picture and structured data, `robots.txt`, `sitemap.xml` and the security headers. The texts for search engines are in `src/config/pages.json` and `src/config/landingPages.json`.

## Deploy with Docker (self-hosted)

The production setup is `docker-compose.yml` on your own server. It runs PostgreSQL 17 and the API, and serves the built frontend on port 5173.

1. Clone the canonical branch on the server: `git clone -b claude/project-thread-q40x2q https://github.com/ha242204372/gulf-tutors-web`.
2. Create `.env` next to `docker-compose.yml` with `DB_PASSWORD` (a random hex string) and the production settings. Set `PUBLIC_ORIGIN=https://elearning.vizprosolutions.com`: the move from HTTP to HTTPS, the canonical links, payments and email depend on it. `MOYASAR_SECRET_KEY`, SMTP and LiveKit are described in `.env.example` and `docker-compose.yml`. Keep secrets out of git.
3. Back up the database, then start or update: `git pull && docker compose up -d --build`. Migrations run on every start and are safe to repeat.
4. Check: `curl http://127.0.0.1:4000/api/health` returns `{"ok":true,"database":"up"}`.

Never edit files directly on the server. Change the code in git and deploy with the steps above.

## Demo data

Demo tutors, courses and requests are marked in the database. In production they never appear on public pages, even if they are still in the database. On a staging server set `SHOW_DEMO=1` to show them and `SEED_DEMO=1` to load them. Never set `SHOW_DEMO=1` on the live site.
