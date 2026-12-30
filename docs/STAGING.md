# Staging: a safe copy for testing

Staging is a second copy of the site on the same PC, with its own empty database. Nothing done there reaches the live site.

1. In `.env`, add `STAGING_PASSWORD=` with at least 12 characters. For card tests, also add `STAGING_MOYASAR_SECRET_KEY=` with a `sk_test_` key.
2. Start it:

   ```bash
   docker compose -p vizprolms-staging -f docker-compose.yml -f docker-compose.staging.yml up -d --build
   ```

3. Open http://localhost:5174 and sign in with `STAGING_PASSWORD`:

   | Role | Email |
   | --- | --- |
   | Parent, with a student | `parent@staging.invalid` |
   | Tutor, published, with open times | `tutor@staging.invalid` |
   | Second tutor, for bids and replacements | `tutor2@staging.invalid` |
   | Admin | `admin@staging.invalid` |

4. Stop it and delete its data. Keep `-p vizprolms-staging`: without it, this command deletes the live database.

   ```bash
   docker compose -p vizprolms-staging -f docker-compose.yml -f docker-compose.staging.yml down -v
   ```

The script that makes the accounts (`npm run staging:accounts`) stops if `APP_ENV` is not `staging`, if `PUBLIC_ORIGIN` is the live address, if the Moyasar key is a live key, or if the database has any real account.

What to check: post a request as the parent, bid as both tutors, award one, accept it, pay with a Moyasar test card, book a lesson, join the class from two devices, write the report as the tutor, then open Reports as the parent and Finance as the admin.
Moyasar sends its answer to a public address, so on `localhost` the payment is confirmed by the site's own check within a few minutes.
