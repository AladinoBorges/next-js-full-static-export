
# Full Static Webapp with Next.js

This repository is a small Next.js project configured to export a fully static site (via `output: "export"`) while still using some Pages Router pages for dynamic routes. It includes a tiny custom static server (`serve-rewrite.js`) that rewrites and serves exported HTML files so client-side routes and exported Pages Router routes can coexist in a static deployment.

## Table of contents

- Purpose
- Quick start
- Scripts
- serve-rewrite: what it does and why
- Routing notes and tradeoffs
- Development tips
- File map

## Purpose

The goal of this project is to experiment with a hybrid static strategy:

- Use the App Router for the main app pages (inside `app/`).
- Keep some dynamic Pages Router routes (inside `pages/`) for legacy reasons, including dynamic segments like `pages/projects/[id]` and `pages/users/[id]`.
- Export the site as static HTML (no Next server) but provide a small rewrite server to map clean URLs (e.g. `/projects/123`) to their exported HTML template.

This approach is useful when you want to deploy a static site (CDN-friendly) but still need readable, client-handled dynamic routes without pre-generating an infinite number of files.

## Quick start

Prerequisites:
- Node.js (recommended v18+)
- Bun (optional) — the project scripts use `bun` but you can run `npm`/`pnpm` equivalents.

Build and serve the exported site with the rewrite server:

```bash
# remove previous build, build and serve with the rewrite server
bun run reset:next && bun run build && node serve-rewrite.js
```

Open http://localhost:9000

You can also run the bundled convenience script (uses Bun):

```bash
bun run serve:local
```

For development with a real Next server (serverful, SSR/SSG/ISR), use the dev server:

```bash
bun run dev
# or with npm
# npm run dev
```

## Scripts (from package.json)

- `dev` — runs `next dev` (developer server)
- `build` — runs `next build` (generates static export because `output: "export"` is enabled)
- `reset:next` — removes `./build` and `.next`
- `serve:rewrite` — runs `node serve-rewrite.js` (the custom static server with rewrite rules)
- `serve:local` — helper that runs reset, build and `serve:rewrite`

Use the above scripts as convenience; the README commands use `node serve-rewrite.js` explicitly for clarity.

## serve-rewrite.js — what it does and why

`serve-rewrite.js` is intentionally small and documented. It:

1. Indexes all exported `.html` files inside `build/` at startup.
2. Converts exported file paths into matching regex patterns when the file name contains Next-style dynamic tokens (`[id]`, `[...slug]`, `[[...slug]]`).
3. On each request it: (a) tries the indexed patterns first, (b) tries direct file candidates (`path`, `path.html`, `path/index.html`), (c) falls back to `index.html` so the App Router client-side router can hydrate and handle the route.

Why this is needed: With `output: "export"`, Next produces static HTML and cannot render dynamic Pages Router routes on demand. The rewrite server maps clean dynamic URLs to the exported HTML templates so client-side code can read the real `id` from the path and render the correct content.

Limitations:
- The server is not a full Next runtime. No SSR, API routes, ISR, or middleware.
- When you add new routes, re-run `bun run build` so the server indexes the newly exported files (or restart the server if you rely on the current startup index).

## Routing notes and tradeoffs

- If you need SEO or server-side rendering for dynamic routes, switch to a serverful setup (remove `output: "export"` in `next.config.ts` and run `next start` after `next build`). That allows `getServerSideProps` and `fallback: 'blocking'` behavior.
- The current approach is great for static hosting and simple dynamic UI that runs client-side, but not for server-rendered content per-id.

## Development tips

- When you add pages under `pages/` that use bracket tokens (e.g. `pages/projects/[id].tsx`) run `bun run build` so `serve-rewrite.js` can serve them.
- If a route shows the homepage instead of the expected page, confirm:
	1. `build/` contains a corresponding `.html` file for that route (or a pattern like `build/projects/[id].html`).
	2. You re-ran `bun run build` after adding the route.
	3. You restarted `serve-rewrite.js` (it indexes files at startup).

## File map (important files)

- `app/` — App Router pages (recommended for new work)
	- `app/home/page.tsx` — example App Router page
	- `app/[[...slug]]/page.tsx` — optional catch-all example
	- `app/legacy/page.tsx` — example App Router page
	- `app/projects/page.tsx` — top-level projects list (App Router)
- `pages/` — Pages Router (dynamic) routes (legacy)
	- `pages/projects/[id]/index.tsx` — project detail (client-side reads `id`)
	- `pages/users/[id]/index.tsx` — user detail (client-side reads `id`)
- `serve-rewrite.js` — small static server that rewrites/serves exported pages
- `next.config.ts` — configured with `output: "export"` and `distDir: "build"`
- `package.json` — project scripts and dependencies

## Next steps you may want

- Add a small file watcher to `serve-rewrite.js` to re-index `build/` when files change during development.
- Add cache headers, gzip compression, and range support for production usage.
- If you decide you need SSR per-id, remove `output: "export"` and use `next start` or a serverless deployment.
