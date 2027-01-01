# Staging: a safe copy for testing

Staging is a second copy of the site on the same PC, with its own empty database. Nothing done there reaches the live site.

1. In `.env`, add `STAGING_PASSWORD=` with at least 12 characters. For card tests, also add `STAGING_MOYASAR_SECRET_KEY=` with a `sk_test_` key and the `https://` address below: without both, payment stays switched off. Classes use the `LIVEKIT_…` settings that are already in `.env`. The AI summary in the parent's report uses `REPORT_AI_URL` from `.env`, the same Ollama on this PC as the live site.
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

   **After every change to the code, update the test copy the same way,** in PowerShell, from the project folder:

   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts\staging.ps1
   ```

   It gets the newest code, rebuilds only the test copy and says which version is running. The live site keeps running the version it has. The test accounts and what testers made stay.

4. For a testing team on other computers, give the copy its own `https://` address. The ports above answer only on this PC, and browsers allow the camera and microphone only on `https://` or `localhost`. With Cloudflare Tunnel, in the Cloudflare dashboard: **Networking**, **Tunnels**, your tunnel, **Routes**, **Add route**, **Published application**, with the hostname `staging.your-domain.com` and the service URL `http://localhost:5174`. Then add `STAGING_ORIGIN=https://staging.your-domain.com` to `.env` and run the command in step 2 again. Anyone with the address can open the page, so choose a strong `STAGING_PASSWORD` and send it privately.

5. Stop it and delete its data. Keep `-p vizprolms-staging`: without it, this command deletes the live database.

   ```bash
   docker compose -p vizprolms-staging -f docker-compose.yml -f docker-compose.staging.yml down -v
   ```

The script that makes the accounts (`npm run staging:accounts`) stops if `APP_ENV` is not `staging`, if `PUBLIC_ORIGIN` is the live address, if the Moyasar key is a live key, or if the database has real accounts and was not set up by this script. Accounts that testers create on the test copy do not stop it.

What to check: follow the [test guide](TEST-GUIDE.md), process by process.
Moyasar sends its answer to a public address. If that answer does not arrive, the site's own check confirms the payment within a few minutes.
No email leaves the test copy, so a password reset link cannot be tested there.
