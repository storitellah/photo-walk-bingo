# Photo Walk Bingo by [Storitellah](https://storitellah.com)

A fun, mobile-first photo assignment generator that encourages photographers to observe their surroundings more carefully through interactive bingo challenges. Built for youth photography workshops, participatory photography projects, street and documentary photographers, photography clubs, schools, and community storytelling projects — and just as useful for a solo photo walk.

**Local-first. No login. No account. No tracking. No ads. Works offline.**

## How it works

1. Open the app and tap **Start a new walk** — you get a randomized bingo card of photography prompts (3×3, 4×4, or 5×5).
2. Head out. When you photograph a prompt, tap the square to mark it done. Tap again to undo.
3. Optionally attach the photo to the square (take one or upload one — it never leaves your device).
4. Complete a row, the four corners, or the whole card to unlock achievements.
5. Export your finished card as PNG, JPG, PDF, JSON, or CSV.

## Features

- **Randomized bingo cards** — 3×3, 4×4, or 5×5 grids (5×5 default), free "Photographer's Choice" centre square on odd grids
- **34 built-in prompts** plus 10 curated themes: Street Photography, Documentary Photography, Community Stories, Home, Identity, Nature, Architecture, Markets, Portraits, and Visual Storytelling
- **Unlimited custom prompts** — add your own in Settings (title, description, example)
- **Photo attachment** — take or upload a photo per square; replace or remove any time; photos are stored in your browser (IndexedDB) and stay local unless exported
- **Progress tracking** — squares completed, percentage, time spent, start/end time, daily streak
- **Achievements** — first photo, first row, four corners, bingo, full card — with subtle confetti and optional sound
- **Save & resume walks** — pause a card and continue it later
- **Date, time & location** — live local date, time and timezone; optional GPS display (browser permission only, no external services)
- **Map mode** — record GPS markers as you complete squares, see a route sketch, distance and locations visited
- **Workshop mode** — build custom challenges, save templates, share them as challenge codes/links, print randomized paper sheets, and export participant results (JSON/CSV)
- **Exports** — PNG, JPG, PDF (generated fully client-side), JSON, and CSV, with optional photos, notes, and location
- **Accessibility** — keyboard navigation, screen-reader announcements, ARIA labels, high contrast mode, large text mode, reduced-motion support
- **PWA** — install to home screen, full offline support via service worker, splash screen, theme colour
- **Mobile-first** — large touch targets, one-handed use, iPhone safe-area support (Dynamic Island & home indicator), portrait and landscape

## Project structure

```
index.html            App shell (single page)
css/style.css         Mobile-first styles, themes, dark mode, print styles
js/config.js          ⚙️ Admin config: branding, support links, prompts, themes
js/storage.js         Local persistence (localStorage + IndexedDB for photos)
js/app.js             Main app logic
js/export.js          PNG / JPG / PDF / JSON / CSV exports, printable sheets
sw.js                 Service worker (offline cache)
manifest.webmanifest  PWA manifest
favicon.ico           Favicon (multi-size)
icons/                SVG favicon, app icons, apple-touch-icon, OG image
demo/                 Demo content for workshops
_headers              Cloudflare Pages cache headers
DEPLOYMENT.md         Cloudflare Pages deployment guide
CHANGELOG.md          Version history
```

## For administrators

All customization lives in **`js/config.js`**:

- **Support links** (Patreon, Ko-fi, M-Pesa) — edit the `support` object; set a value to `''` to hide it.
- **Prompts** — add to `BASE_PROMPTS` (unlimited). Each prompt has a `title` and optional `description` and `example`.
- **Themes** — add an entry to `THEMES` with a name, description, a list of included base prompts (or `'*'` for all), and any extra theme-specific prompts. New themes appear automatically in Settings.
- **Version & GitHub link** — update `version` and `githubRepo`.

Facilitators can also add prompts and build full custom cards at runtime (no code required) via **Settings → Custom prompts** and **Workshop mode**.

## Running locally

It's a fully static site — any static file server works:

```bash
npx serve .
# or
python3 -m http.server 8000
```

Then open http://localhost:8000. (Service workers require `localhost` or HTTPS.)

## Deployment

The app is optimized for **Cloudflare Pages** — see [DEPLOYMENT.md](DEPLOYMENT.md) for the step-by-step guide (no build step required).

## Privacy

Everything — settings, cards, notes, photos, GPS markers — is stored only in your browser (localStorage and IndexedDB). Nothing is ever sent to a server. Exports are generated on-device and downloaded directly.

## Support the creator

- Patreon: [patreon.com/kiberastories](https://patreon.com/kiberastories)
- Ko-fi: [ko-fi.com/kiberastories](https://ko-fi.com/kiberastories)
- M-Pesa: +254711254986

## License

© Storitellah. See [storitellah.com](https://storitellah.com).
