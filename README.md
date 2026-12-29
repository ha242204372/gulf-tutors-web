# Gulf Tutors — v1 web interface

GCC tutoring marketplace site for KSA and UAE families. The public Hostinger build is a static Vite + React app. Local development can also run a portable Node + Express API against standard PostgreSQL, with no hosted-backend vendor lock-in.

## Documentation

- [User guide with screenshots](docs/USER-GUIDE.md): how parents, tutors and admins use the platform
- [Payments](docs/PAYMENTS.md): how payments work and how to set them up

## Customize branding in 30 seconds

Edit **`src/config/brand.ts`** only:

- `name.en` / `name.ar` — brand name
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

## Typecheck and production build

```bash
npx tsc --noEmit
npm run build
```

## Deploy with Docker (self-hosted)

The production setup is `docker-compose.yml` on your own server. It runs PostgreSQL 17 and the API, and serves the built frontend on port 5173.

1. Clone the canonical branch on the server: `git clone -b mutqan https://github.com/ha242204372/gulf-tutors-web`.
2. Create `.env` next to `docker-compose.yml` with `DB_PASSWORD` (a random hex string) and any production settings (`PUBLIC_ORIGIN`, `MOYASAR_SECRET_KEY`, SMTP, LiveKit). Keep secrets out of git.
3. Start or update: `git pull && docker compose up -d --build`. Migrations run on every start and are safe to repeat. Demo tutors are seeded only when `SEED_DEMO=1`.
4. Check: `curl http://127.0.0.1:4000/api/health` returns `{"ok":true,"database":"up"}`.

Never edit files directly on the server. Change the code in git and deploy with the steps above.

## Deploy to Hostinger shared hosting (static frontend only)

Hostinger shared hosting serves the static frontend only. The API and PostgreSQL are for local or self-hosted infrastructure.

1. Run `npm install` and `npm run build`.
2. Open Hostinger File Manager (or FTP) and go to `public_html/`.
3. Upload **the contents** of the local `dist/` folder into `public_html/` (include `index.html`, `assets/`, `favicon.svg`, and `.htaccess`).
4. Confirm `public_html/.htaccess` is present. It sends unknown paths back to `index.html` so the single-page app loads cleanly.
5. Visit the domain. Use the navbar **EN / AR** switch for Arabic RTL, and **SAR / AED** for currency.

If `/api` is not available on Hostinger, the assessment and tutor-application modals fall back to client-side confirmation plus WhatsApp handoff.

If the site lives in a subdirectory, keep `base: './'` in `vite.config.ts` (already set) and upload `dist/` into that subdirectory.

## What this v1 includes

- English / Arabic toggle with full RTL (`document.documentElement.dir` and `lang`)
- Exam-focused hero and live tutor-finder filters, including female-only matching
- Sample vetted tutor cards with assessment modal and WhatsApp inquiry
- Monthly and exam-season packages with SAR / AED switching
- Trust & safety section for KSA and UAE parents
- Floating WhatsApp CTA and tutor application modal
- Portable PostgreSQL schema, seed data, and a local Express API
