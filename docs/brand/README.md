# TutorsHubs logo

The master is the Figma file [TutorsHubs logo](https://www.figma.com/design/QNu65ocdlFjz5qV1vupbSJ). The SVG files here are the same drawing.

| File | Use |
| --- | --- |
| `logo.svg`, `logo-on-dark.svg` | Normal logo, on white and on navy |
| `logo-tagline.svg`, `logo-tagline-on-dark.svg` | Large sizes only: posters, share images |
| `mark.svg`, `mark-on-dark.svg` | TH letters only, for tight places |
| `logo-one-colour.svg` | One-colour printing |
| `app-icon.svg`, `app-icon-square.svg` | Browser tab, home screen, social profile |

- Colours are the website's own: navy `#233D78`, aqua `#00C2A8`, coral `#FF7D6B`.
- Keep empty space around the logo, at least as wide as one leg of the T.
- On the website use `src/components/Logo.tsx`. `public/` holds the browser icon, the share image and the email logo.
- The name in text comes from `src/config/name.json`. Page titles are in `src/config/pages.json` and `src/config/landingPages.json`.
- The words are set in Figtree SemiBold and turned into shapes, so no font file is needed.
