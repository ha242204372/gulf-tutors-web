# Gulf Tutors — v1 web interface

Static marketing site for a GCC two-sided 1-on-1 online tutoring marketplace. Built with Vite, React, TypeScript, and Tailwind CSS so `npm run build` produces a self-contained `dist/` folder for Hostinger shared hosting.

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

## Local development

```bash
npm install
npm run dev
```

Typecheck and production build:

```bash
npx tsc --noEmit
npm run build
```

## Deploy to Hostinger shared hosting

1. Run `npm install` and `npm run build`.
2. Open Hostinger File Manager (or FTP) and go to `public_html/`.
3. Upload **the contents** of the local `dist/` folder into `public_html/` (include `index.html`, `assets/`, `favicon.svg`, and `.htaccess`).
4. Confirm `public_html/.htaccess` is present. It sends unknown paths back to `index.html` so the single-page app loads cleanly.
5. Visit the domain. Use the navbar **EN / AR** switch for Arabic RTL, and **SAR / AED** for currency.

If the site lives in a subdirectory, keep `base: './'` in `vite.config.ts` (already set) and upload `dist/` into that subdirectory.

## What this v1 includes

- English / Arabic toggle with full RTL (`document.documentElement.dir` and `lang`)
- Exam-focused hero and live tutor-finder filters, including female-only matching
- Sample vetted tutor cards with assessment modal and WhatsApp inquiry
- Monthly and exam-season packages with SAR / AED switching
- Trust & safety section for KSA and UAE parents
- Floating WhatsApp CTA and a client-side tutor application modal

Forms are front-end only in this v1: they validate in the browser and show a confirmation. Connect a backend or Hostinger form handler later if you want submissions stored or emailed.
