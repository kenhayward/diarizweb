# Diariz public website (diariz.app) - design spec

**Date:** 2026-07-06
**Repo:** `DiarizWeb` (`github.com/kenhayward/diarizweb`, branch `main`)
**Status:** Design approved (mockups validated in the visual companion). Ready for implementation planning.

## 1. Purpose & audience

The public marketing/landing site for the open-source **Diariz** platform, hosted at **diariz.app**. It is
**separate** from the in-app SPA (`apps/web` in the Diariz repo) - this repo is a standalone static site.

**Primary goal:** get people **self-hosting** Diariz. The audience is developers, tinkerers, and
privacy-conscious teams evaluating a tool they can run themselves. Every page nudges toward the GitHub repo,
the `docker compose` quickstart, and the docs. Commercial licensing is present but secondary.

**Success criteria:** a first-time visitor immediately understands what Diariz is, sees it is self-hosted and
private, watches/sees the product, and lands on a one-command quickstart + GitHub. Fast (near-zero JS), good
SEO, trivially self-hostable behind the operator's own nginx.

## 2. Sitemap

Landing page plus a few subpages; shared header/footer. Docs link out to the Diariz GitHub (repo README /
wiki), not hosted here.

| Route | Page | Purpose |
|---|---|---|
| `/` | Landing | Hero + terminal, feature grid, how-it-works, privacy band, quickstart, licensing teaser, footer |
| `/features` | Features | Deeper, sectioned tour of the capability set |
| `/screenshots` | Screenshots & video | Teaser video + filterable screenshot gallery (lightbox) |
| `/licensing` | Licensing | AGPLv3 vs commercial, the ML/storage caveats, contact |
| `/download` | Download | `docker compose` quickstart, desktop installer (GitHub releases), requirements |
| (external) | Docs | Links to `github.com/kenhayward/Diariz` README / wiki |

Header nav: **Features · Screenshots · Licensing · Download · [★ GitHub]**. Logo (top-left) links to `/`.

## 3. Visual design

Approved direction: **"C" - bold, gradient-forward, dark**. Reference mockups live in
`.superpowers/brainstorm/**/content/` (`homepage-c2.html`, `screenshots-page2.html`).

**Palette (dark theme, single theme - no light mode):**

| Token | Value | Use |
|---|---|---|
| `--teal` | `#22b7b5` | Primary brand (from the logo glyph) |
| `--teal-lt` | `#5fe3d9` | Eyebrows, accents on dark |
| `--orange` | `#f39a2b` | Gradient partner |
| brand gradient | `linear-gradient(90deg,#22b7b5,#f39a2b)` | Headlines (clip), primary buttons, logo accents |
| `--bg` / `--bg2` | `#080b11` / `#0d1117` | Page / alternating section background |
| `--card` | `#111825` | Cards |
| `--line` | `#1e2733` | Borders/dividers |
| `--tx` / `--mut` | `#e6edf3` / `#8b98a5` | Text / muted text |

**Signature elements:** radial teal→orange glow behind the hero; gradient-clipped headline word; a **terminal
card** in the hero showing the one-command install (kept - the user specifically liked it); pill/eyebrow
labels; cards that lift on hover.

**Type:** system font stack (`system-ui, -apple-system, Segoe UI, Roboto, sans-serif`) - matches the app, no
web-font dependency (keeps it self-contained and fast). Large, tight headlines (`letter-spacing:-.03em`).

**Logo & favicon:** the actual `images/Diariz Logo.png` from the Diariz repo (document + mic + speech-bubbles
mark). Copied into the Astro `public/` folder; used as the nav logo and the favicon. A downscaled 64px copy is
fine for the favicon.

**Copy:** hero headline **"Own your meeting transcripts."** Body copy drafted from the Diariz `README.md`
Features list; owner edits freely. **No em/en dashes** in user-facing copy (plain hyphens) - carried over from
the Diariz house style.

### Page-level content decisions

- **Homepage** keeps the terminal snippet in the hero; adds a secondary text link **"Watch the tour →"** to
  `/screenshots`. Feature grid = **9 cards** (transcribe/diarize, identify speakers, summaries & minutes, chat
  across meetings, semantic search, action items, calendar-aware, connect Claude/MCP, multi-user & private).
- **Screenshots page**: teaser video at the top (16:9 player, gradient poster, play button); below it a
  **filterable** gallery (chips: All / Transcription / AI & chat / Speakers / Admin) as a **2-up grid**;
  clicking a tile opens a **lightbox**. The teaser lives here (not autoplaying on the homepage).
- **Licensing page** mirrors the README's dual-license section, including the ML/storage caveats
  (pyannote/Whisper cleared; ECAPA/VoxCeleb voiceprint caveat; MinIO AGPL; AAC toggle) and the
  `ken@stocks-hayward.com` contact.
- **Download page**: the `docker compose` quickstart, GPU/CPU note, and the Windows desktop installer from
  GitHub releases.

**Assets to be supplied by the owner later** (clean slots left in the build): the teaser **video** (self-hosted
MP4 + poster, or an embed) and the real **screenshots**. Until then, placeholders/poster frames stand in.

## 4. Tech stack & project structure

**Astro + Tailwind**, compiled to static HTML in `dist/`. Astro ships ~zero JS by default (only the lightbox +
gallery filter need a sprinkle of client JS via an Astro island or a tiny inline script). Content in `.astro`
components; shared layout for header/footer.

```
DiarizWeb/
  astro.config.mjs
  tailwind.config.mjs          # brand tokens (teal/orange/bg/line) as theme colors
  package.json
  tsconfig.json
  public/
    logo.png                   # copied from Diariz repo (images/Diariz Logo.png)
    favicon.png
    screenshots/               # real screenshots (owner-supplied)
    media/teaser.mp4 + poster  # owner-supplied
  src/
    layouts/
      Base.astro               # <head>, meta/OG tags, theme CSS vars, Nav + Footer slots
    components/
      Nav.astro  Footer.astro
      Hero.astro  Terminal.astro
      FeatureCard.astro  FeatureGrid.astro
      Step.astro  (how-it-works)
      LicenseCard.astro
      Gallery.astro  Lightbox (island)  VideoPlayer.astro
      Button.astro  Eyebrow.astro  Pill.astro
    pages/
      index.astro
      features.astro
      screenshots.astro
      licensing.astro
      download.astro
    styles/global.css          # Tailwind + brand CSS variables
    data/
      features.ts              # the 9 features (icon, title, blurb) as data
      screenshots.ts           # gallery items (src, caption, category)
```

Content that repeats (features, gallery items) lives in `src/data/*.ts` so pages map over it - single source of
truth, easy to extend. Every page sets its own `<title>` + meta description + Open Graph tags via `Base.astro`.

## 5. Build, Docker & deployment

**Container = nginx serving the static `dist/`.** The owner's **external nginx** terminates SSL and reverse-
proxies to this container over plain HTTP. So the image only needs to serve static files on port 80.

```
Dockerfile              # multi-stage: node build -> nginx:alpine copy dist/ to /usr/share/nginx/html
nginx.conf              # static serving, gzip, cache headers, SPA-less 404 -> /404.html
docker-compose.yml      # one service `web`, maps host port -> :80, restart: unless-stopped
deploy.sh               # local build + ship over SSH (chosen pipeline)
.env.example            # DEPLOY_HOST=deploy@evo.local, WEB_PORT=..., IMAGE tag
```

**`deploy.sh` (manual, run from the owner's machine):**

1. `npm ci && npm run build` -> `dist/`
2. `docker build -t diariz-web:<tag> .`
3. `docker save diariz-web:<tag> | gzip | ssh deploy@evo.local 'gunzip | docker load'`
4. `scp docker-compose.yml deploy@evo.local:~/diariz-web/` (idempotent)
5. `ssh deploy@evo.local 'cd ~/diariz-web && docker compose up -d'`

No registry, no GitHub secrets, nothing pushed automatically. SSH key auth to `deploy@evo.local` is assumed
(already available). The host port the container binds is configurable (`WEB_PORT` in `.env`); the owner's
external nginx `proxy_pass`es to `http://evo.local:<WEB_PORT>` (or localhost if co-located).

**nginx (container) responsibilities:** serve `dist/` static, gzip, long-cache hashed assets, short-cache HTML,
send `/404.html` for unknown paths. SSL, HSTS, and the public hostname are the **external** nginx's job.

## 6. Non-goals / deferred

- No hosted docs (docs stay on the Diariz GitHub); revisit only if desired later.
- No i18n on the marketing site initially (the app is localized; the site ships English first).
- No analytics initially; if added later, a privacy-respecting/self-hosted option (e.g. Plausible), never
  Google Analytics - consistent with the product's privacy stance.
- No light theme (dark-only, matching direction C).
- No CMS - content is in-repo (`.astro` + `src/data`), edited via PRs/commits.
- No live demo instance wired from the site (CTAs go to GitHub/quickstart); can add later.

## 7. Open items to confirm during build

- Exact host port for the container (`WEB_PORT`) and whether the external nginx reaches it via `evo.local` or
  localhost.
- Final teaser video source (self-hosted MP4 vs embed) and the screenshot set - slots are ready regardless.
