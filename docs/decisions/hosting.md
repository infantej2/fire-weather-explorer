# Hosting

Date: 2026-12-17 · Issues: #13, #67 · Status: **settled**

## Answer

The app is published at **<https://fireweatherexplorer.craegslab.com>**, by Cloudflare Workers with static assets, built from `main`.

## Why

- **It must open on work networks.** craegslab.com is kept for professional, scientific and civic tools only, so web filters can rate it that way. Entertainment projects live on a separate domain.
- **A subdomain, not a path.** A Cloudflare project serves the root of its domain, so the app builds for `/` with no base path, and sibling tools can have their own subdomains.
- **No GitHub Actions minutes.** Cloudflare builds and deploys on its own machines.
- GitHub Pages was considered and set aside for the same reasons.

## How

- `wrangler.jsonc` names the Worker, points it at `dist/` and attaches the custom domain.
- Cloudflare's build runs `npm run check && npm run build`, then `npx wrangler deploy`. A commit that fails the check is never published.
- Only `main` is built. Preview builds of other branches are off.
- `public/_headers` sets caching and a few safe security headers.

## Checks

- The live link opens on the target network with no warning (#13). This is tested by hand, on the network itself.
- After each change to hosting: the map data, hourly data, 3D view, share links, and English and French all work on the live site.
