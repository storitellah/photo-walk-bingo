# Deploying Photo Walk Bingo to Cloudflare Pages (via GitHub)

The app is a fully static site with **no build step**, which makes deployment very simple.

## 1. Push the repository to GitHub

If you haven't already:

```bash
git init
git add .
git commit -m "Photo Walk Bingo by Storitellah"
git remote add origin https://github.com/<your-username>/photo-walk-bingo.git
git push -u origin main
```

## 2. Create the Cloudflare Pages project

1. Log in to the [Cloudflare dashboard](https://dash.cloudflare.com/).
2. Go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Authorize Cloudflare to access your GitHub account and select the repository.
4. Configure the build settings:

   | Setting | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | **None** |
   | Build command | *(leave empty)* |
   | Build output directory | `/` |

5. Click **Save and Deploy**.

That's it. Cloudflare Pages will deploy the site to `https://<project-name>.pages.dev` and automatically redeploy on every push to `main`. Pull requests get free preview deployments.

## 3. After the first deployment

- **Verify HTTPS + PWA**: open the site on a phone, confirm the install prompt appears (Android/Chrome) or use *Share → Add to Home Screen* (iOS/Safari). Service workers require HTTPS, which Pages provides automatically.
- **Test offline**: load the site once, enable airplane mode, and reload — the app should work fully offline.
- **Update the GitHub link**: set `githubRepo` in `js/config.js` to your repository URL.
- **Update the Open Graph URL**: in `index.html`, set the `og:url` meta tag to your deployed URL so social sharing previews resolve correctly.

## 4. Custom domain (optional)

1. In your Pages project, open **Custom domains → Set up a custom domain**.
2. Enter your domain (e.g. `bingo.storitellah.com`) and follow the DNS instructions.
3. Cloudflare provisions the certificate automatically.

## 5. Releasing updates

1. Make your changes.
2. **Bump the version** in `js/config.js` (`version`) *and* in `sw.js` (`CACHE_VERSION`) — bumping the cache version is what causes installed PWAs to fetch the new files.
3. Update `CHANGELOG.md`.
4. Commit and push to `main`; Cloudflare redeploys automatically.

Users with the PWA installed will pick up the update the next time they open the app with a connection (the old cache is deleted on service-worker activation).

## Caching notes

The included `_headers` file tells Cloudflare Pages to:

- serve `sw.js` and `index.html` with `no-cache` revalidation (so updates roll out immediately), and
- cache icons and images for a year (they change rarely and are content-safe).

No further CDN configuration is needed — Cloudflare's edge caching plus the service worker gives extremely fast repeat loads worldwide.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Old version keeps loading | Bump `CACHE_VERSION` in `sw.js` and redeploy; hard-refresh once. |
| Install prompt never appears | Confirm the site is served over HTTPS and `manifest.webmanifest` loads (check DevTools → Application → Manifest). |
| Icons missing after deploy | Ensure the `icons/` folder and `favicon.ico` were committed to the repository. |
| Camera/photo picker doesn't open | Both require a user gesture and HTTPS; check browser permissions. |
| Geolocation always fails | GPS requires HTTPS and user permission. The app degrades gracefully and keeps using device time. |
