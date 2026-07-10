# Changelog

All notable changes to Photo Walk Bingo by Storitellah are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [1.0.0] — 2026-07-09

### Added
- Randomized bingo card generation with 3×3, 4×4, and 5×5 grids (5×5 default) and a free "Photographer's Choice" centre square on odd grids.
- 34 built-in prompts and 10 themed prompt packs (Street Photography, Documentary Photography, Community Stories, Home, Identity, Nature, Architecture, Markets, Portraits, Visual Storytelling).
- Unlimited custom prompts with optional description and example.
- Tap to complete / tap again to undo, with completion timestamps.
- Photo attachment per square: take photo, upload, replace, remove — stored locally in IndexedDB.
- Progress tracking: squares completed, percentage, time spent, start/end times, daily streak.
- Achievements with subtle animations and optional sound: first photo, first row, four corners, bingo, full card.
- Save unfinished walks and resume them later.
- Live local date, time and timezone display; optional GPS coordinates and city display (browser APIs only, no external services).
- Map mode: GPS markers per completed square, route sketch, distance and location count.
- Exports: PNG, JPG, PDF, JSON, CSV — all generated client-side, with optional photos, notes and location.
- Workshop mode: custom challenge builder, saved templates, shareable challenge codes/links, printable randomized paper sheets, participant result export.
- Settings: grid size, theme, auto/light/dark mode, large text, high contrast, sound, animations, map mode.
- Support the Creator section (Patreon, Ko-fi, M-Pesa) — links editable in `js/config.js`.
- PWA: web manifest, service worker with full offline support, install to home screen, splash/theme colour.
- Accessibility: keyboard navigation, ARIA labels and live announcements, high contrast, reduced motion support, semantic HTML.
- Mobile-first design with safe-area support for iPhone Dynamic Island and home indicator.
- Cloudflare Pages optimization: static, zero-build, `_headers` caching rules, deployment guide.
- Demo content for workshops (`demo/`).
