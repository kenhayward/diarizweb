# Diariz public website (diariz.app) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the static marketing site for the open-source Diariz platform (diariz.app), a dark, gradient-forward Astro + Tailwind site that drives visitors to self-host, shipped as an nginx container behind the operator's own SSL nginx via a manual `deploy.sh`.

**Architecture:** Astro compiles `.astro` components + `src/data/*.ts` content into static HTML in `dist/`. A single shared `Base` layout wraps every page with `Nav`/`Footer`. The only client JS is a small vanilla `<script>` on the Screenshots page (gallery filter + lightbox), whose pure decision logic lives in `src/lib/gallery.ts` and is unit-tested with vitest. A multi-stage Dockerfile builds `dist/` and serves it with `nginx:alpine`.

**Tech Stack:** Astro 5, Tailwind CSS v4 (via `@tailwindcss/vite`), TypeScript, vitest, Docker (`nginx:alpine`), bash `deploy.sh` over SSH.

**Spec:** `docs/superpowers/specs/2026-07-06-diariz-marketing-site-design.md`. Approved mockups (visual source of truth for markup) are on disk at `.superpowers/brainstorm/1148-1783343373/content/homepage-c2.html` and `screenshots-page2.html` (gitignored).

**Testing note:** This is a static content site. Meaningful automated tests target (a) the one piece of interactive logic (gallery filter, TDD below) and (b) build integrity (`npm run build` must succeed and emit every page). We do **not** write contrived unit tests for static `.astro` markup - that is not good test design here.

**Working directory:** `D:\Repositories\DiarizWeb` (repo `github.com/kenhayward/diarizweb`, branch `main`). All paths below are relative to it. Commands are shown for bash (Git Bash); on PowerShell the `npm`/`git`/`docker` commands are identical.

---

## File structure

```
DiarizWeb/
  package.json  astro.config.mjs  tsconfig.json  vitest.config.ts
  Dockerfile  .dockerignore  nginx.conf  docker-compose.yml  .env.example
  deploy.sh  README.md
  public/
    logo.png            # copied from Diariz repo images/Diariz Logo.png
    favicon.png         # 64px downscale of the logo
    og.png              # social preview (logo on brand bg) - optional slot
    screenshots/        # real screenshots (owner-supplied; .gitkeep for now)
    media/              # teaser.mp4 + poster.jpg (owner-supplied; .gitkeep)
  src/
    styles/global.css   # Tailwind import + brand @theme tokens + component classes
    lib/gallery.ts      # pure shouldShow() filter helper (unit-tested)
    lib/gallery.test.ts
    data/features.ts    # the 9 homepage/feature cards
    data/screenshots.ts # gallery items (src, caption, category)
    layouts/Base.astro  # <head>, meta/OG, imports global.css, Nav + <slot/> + Footer
    components/
      Nav.astro  Footer.astro
      Button.astro  Eyebrow.astro  Pill.astro
      Terminal.astro
      FeatureCard.astro
      Step.astro
      LicenseCard.astro
      VideoPlayer.astro
      Gallery.astro
    pages/
      index.astro  features.astro  screenshots.astro
      licensing.astro  download.astro  404.astro
```

---

## Task 1: Scaffold the Astro + Tailwind project

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `.env.example`
- Create: `src/pages/index.astro` (temporary placeholder, replaced in Task 8)

- [ ] **Step 1: Write `package.json`**

```json
{
  "name": "diariz-web",
  "type": "module",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview",
    "test": "vitest run"
  },
  "dependencies": {
    "astro": "^5.6.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.0",
    "tailwindcss": "^4.1.0",
    "typescript": "^5.6.0",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 2: Write `astro.config.mjs`**

```js
import { defineConfig } from 'astro/config';
import tailwind from '@tailwindcss/vite';

// Static output (default). Tailwind v4 is wired through the Vite plugin,
// not @astrojs/tailwind (which targets v3).
export default defineConfig({
  site: 'https://diariz.app',
  vite: { plugins: [tailwind()] },
});
```

- [ ] **Step 3: Write `tsconfig.json`**

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

- [ ] **Step 4: Write a temporary `src/pages/index.astro`**

```astro
<html lang="en">
  <head><meta charset="utf-8" /><title>Diariz</title></head>
  <body>scaffold ok</body>
</html>
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`
Expected: completes without error; creates `node_modules/` and `package-lock.json`.

- [ ] **Step 6: Verify the build works**

Run: `npm run build`
Expected: PASS - "Complete!" / builds to `dist/`, with `dist/index.html` present.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json astro.config.mjs tsconfig.json src/pages/index.astro
git commit -m "chore: scaffold Astro + Tailwind v4 project"
```

---

## Task 2: Brand assets (logo + favicon)

**Files:**
- Create: `public/logo.png`, `public/favicon.png`
- Create: `public/screenshots/.gitkeep`, `public/media/.gitkeep`

- [ ] **Step 1: Copy the logo and generate a 64px favicon**

The source logo lives in the Diariz repo at `D:\Repositories\Diariz\images\Diariz Logo.png`. Copy it to `public/logo.png` and produce a downscaled favicon. Run this in **PowerShell** (System.Drawing is Windows-only; the site build itself is cross-platform):

```powershell
$src = 'D:\Repositories\Diariz\images\Diariz Logo.png'
Copy-Item $src 'D:\Repositories\DiarizWeb\public\logo.png' -Force
Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Image]::FromFile($src)
$bmp = New-Object System.Drawing.Bitmap 64,64
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode='HighQualityBicubic'; $g.SmoothingMode='HighQuality'; $g.PixelOffsetMode='HighQuality'
$g.Clear([System.Drawing.Color]::Transparent); $g.DrawImage($img,0,0,64,64)
$bmp.Save('D:\Repositories\DiarizWeb\public\favicon.png',[System.Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $bmp.Dispose(); $img.Dispose()
```

- [ ] **Step 2: Create asset placeholder folders**

```bash
mkdir -p public/screenshots public/media
touch public/screenshots/.gitkeep public/media/.gitkeep
```

- [ ] **Step 3: Verify**

Run: `ls -la public`
Expected: `logo.png` (~200 KB), `favicon.png` (small), `screenshots/`, `media/` present.

- [ ] **Step 4: Commit**

```bash
git add public/logo.png public/favicon.png public/screenshots/.gitkeep public/media/.gitkeep
git commit -m "chore: add brand logo and favicon assets"
```

---

## Task 3: Design system - global.css (tokens + component classes)

**Files:**
- Create: `src/styles/global.css`

- [ ] **Step 1: Write `src/styles/global.css`**

Tailwind v4 exposes the `@theme` tokens as utilities (`bg-bg`, `text-mut`, `border-line`, `text-teal-lt`, etc.). A handful of signature effects that are awkward as utilities live as component classes.

```css
@import "tailwindcss";

@theme {
  --color-teal: #22b7b5;
  --color-teal-lt: #5fe3d9;
  --color-orange: #f39a2b;
  --color-bg: #080b11;
  --color-bg2: #0d1117;
  --color-card: #111825;
  --color-line: #1e2733;
  --color-tx: #e6edf3;
  --color-mut: #8b98a5;
  --font-sans: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}

html { scroll-behavior: smooth; }
body {
  background: var(--color-bg);
  color: var(--color-tx);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  margin: 0;
  line-height: 1.55;
}

/* Gradient-clipped text (headline word, gradient headings) */
.grad {
  background: linear-gradient(90deg, var(--color-teal), var(--color-orange));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

/* Radial teal->orange glow behind the hero */
.glow-hero::before {
  content: "";
  position: absolute; inset: 0; pointer-events: none;
  background:
    radial-gradient(60% 55% at 50% -5%, #22b7b533 0%, transparent 60%),
    radial-gradient(40% 40% at 85% 15%, #f39a2b1f 0%, transparent 60%);
}

/* Buttons */
.btn { display:inline-flex; align-items:center; gap:8px; padding:12px 22px; border-radius:10px; font-weight:700; font-size:0.95rem; border:1px solid transparent; transition:.15s; text-decoration:none; cursor:pointer; }
.btn-primary { background:linear-gradient(90deg, var(--color-teal), var(--color-orange)); color:#04201f; }
.btn-primary:hover { filter:brightness(1.08); }
.btn-ghost { background:#ffffff0d; border-color:#ffffff26; color:#fff; }
.btn-ghost:hover { background:#ffffff17; }

/* Card hover lift */
.lift { transition:.15s; }
.lift:hover { transform:translateY(-3px); border-color:#2f4a4d; }
```

- [ ] **Step 2: Commit**

```bash
git add src/styles/global.css
git commit -m "feat: add design-system tokens and component classes"
```

---

## Task 4: Base layout + SEO

**Files:**
- Create: `src/layouts/Base.astro`

- [ ] **Step 1: Write `src/layouts/Base.astro`**

Every page renders through this. It owns `<head>`, meta/OG tags, imports `global.css`, and slots `Nav` + content + `Footer`. Props let each page set its title/description and mark the active nav item.

```astro
---
import '../styles/global.css';
import Nav from '../components/Nav.astro';
import Footer from '../components/Footer.astro';

interface Props {
  title?: string;
  description?: string;
  active?: string; // nav key: 'features' | 'screenshots' | 'licensing' | 'download'
}
const {
  title = 'Diariz - self-hosted meeting transcription',
  description = 'Record, transcribe with speaker diarization, summarize, and chat across every meeting - self-hosted on hardware you control. Open source, AGPLv3.',
  active,
} = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site).href;
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <link rel="icon" type="image/png" href="/favicon.png" />
    <link rel="canonical" href={canonical} />
    <title>{title}</title>
    <meta name="description" content={description} />
    <meta property="og:type" content="website" />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:image" content="/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
  </head>
  <body>
    <Nav active={active} />
    <slot />
    <Footer />
  </body>
</html>
```

- [ ] **Step 2: Verify (after Nav/Footer exist)** - deferred to Task 5 Step 3.

- [ ] **Step 3: Commit**

```bash
git add src/layouts/Base.astro
git commit -m "feat: add Base layout with SEO/OG head"
```

---

## Task 5: Nav + Footer

**Files:**
- Create: `src/components/Nav.astro`, `src/components/Footer.astro`
- Modify: `src/pages/index.astro` (temporary - render through Base to verify)

- [ ] **Step 1: Write `src/components/Nav.astro`**

```astro
---
interface Props { active?: string; }
const { active } = Astro.props;
const GITHUB = 'https://github.com/kenhayward/Diariz';
const links = [
  { key: 'features', label: 'Features', href: '/features' },
  { key: 'screenshots', label: 'Screenshots', href: '/screenshots' },
  { key: 'licensing', label: 'Licensing', href: '/licensing' },
  { key: 'download', label: 'Download', href: '/download' },
];
---
<nav class="sticky top-0 z-30 backdrop-blur border-b border-line" style="background:#080b11cc">
  <div class="max-w-[1140px] mx-auto px-6 h-16 flex items-center justify-between">
    <a href="/" class="flex items-center gap-2.5 font-extrabold text-lg text-tx">
      <img src="/logo.png" alt="Diariz" width="34" height="34" />
      Diariz
    </a>
    <div class="hidden md:flex gap-6 items-center text-mut font-semibold text-[0.92rem]">
      {links.map((l) => (
        <a href={l.href} class:list={["hover:text-white", active === l.key && "text-white"]}>{l.label}</a>
      ))}
      <a href={GITHUB} class="btn btn-ghost !py-2 !px-4">&#9733; GitHub</a>
    </div>
  </div>
</nav>
```

- [ ] **Step 2: Write `src/components/Footer.astro`**

```astro
---
const GITHUB = 'https://github.com/kenhayward/Diariz';
const cols = [
  { h: 'Product', links: [['Features','/features'],['How it works','/#how'],['Download','/download'],['Screenshots','/screenshots']] },
  { h: 'Develop', links: [['GitHub', GITHUB],['Documentation', GITHUB + '#readme'],['Self-host guide','/download'],['Worker / GPU', GITHUB]] },
  { h: 'Legal', links: [['Licensing','/licensing'],['AGPLv3','https://www.gnu.org/licenses/agpl-3.0.html'],['Commercial','/licensing'],['Contact','mailto:ken@stocks-hayward.com']] },
];
---
<footer class="border-t border-line py-12 text-mut text-[0.9rem]">
  <div class="max-w-[1140px] mx-auto px-6">
    <div class="flex justify-between flex-wrap gap-8">
      <div class="max-w-[280px]">
        <div class="flex items-center gap-2.5 font-extrabold text-lg text-tx mb-3">
          <img src="/logo.png" alt="Diariz" width="30" height="30" /> Diariz
        </div>
        <p>Self-hosted meeting transcription, diarization, and AI - on infrastructure you own.</p>
      </div>
      {cols.map((c) => (
        <div>
          <h4 class="text-white text-[0.85rem] mb-3 uppercase tracking-[0.1em]">{c.h}</h4>
          {c.links.map(([label, href]) => (
            <a href={href} class="block mb-2 hover:text-white">{label}</a>
          ))}
        </div>
      ))}
    </div>
    <div class="mt-9 pt-6 border-t border-line flex justify-between flex-wrap gap-2.5">
      <span>&copy; 2026 Diariz. Dual-licensed AGPLv3 / commercial.</span>
      <span>Built for people who keep their own data.</span>
    </div>
  </div>
</footer>
```

- [ ] **Step 3: Point `src/pages/index.astro` at Base to verify the shell**

```astro
---
import Base from '../layouts/Base.astro';
---
<Base>
  <main class="max-w-[1140px] mx-auto px-6 py-20">
    <h1 class="text-4xl font-extrabold">Shell check</h1>
  </main>
</Base>
```

- [ ] **Step 4: Verify in the browser**

Run: `npm run dev`
Open: http://localhost:4321
Expected: dark page, sticky nav with the real logo + links + GitHub button, footer with three columns. No console errors. Stop the dev server (Ctrl-C) when done.

- [ ] **Step 5: Commit**

```bash
git add src/components/Nav.astro src/components/Footer.astro src/pages/index.astro
git commit -m "feat: add Nav and Footer, render index through Base"
```

---

## Task 6: UI primitives (Button, Eyebrow, Pill, Terminal)

**Files:**
- Create: `src/components/Button.astro`, `Eyebrow.astro`, `Pill.astro`, `Terminal.astro`

- [ ] **Step 1: Write `src/components/Button.astro`**

```astro
---
interface Props { href: string; variant?: 'primary' | 'ghost'; class?: string; }
const { href, variant = 'primary', class: cls = '' } = Astro.props;
---
<a href={href} class:list={["btn", variant === 'primary' ? 'btn-primary' : 'btn-ghost', cls]}>
  <slot />
</a>
```

- [ ] **Step 2: Write `src/components/Eyebrow.astro`**

```astro
---
const { class: cls = '' } = Astro.props;
---
<span class:list={["text-[0.75rem] tracking-[0.18em] uppercase font-bold text-teal-lt", cls]}>
  <slot />
</span>
```

- [ ] **Step 3: Write `src/components/Pill.astro`**

```astro
<span class="inline-flex items-center gap-2 px-3.5 py-1.5 border border-line rounded-full text-[0.8rem] text-mut" style="background:#ffffff08">
  <slot />
</span>
```

- [ ] **Step 4: Write `src/components/Terminal.astro`**

The hero terminal snippet the user specifically liked. Content passed via slot as raw lines.

```astro
---
interface Props { class?: string; }
const { class: cls = '' } = Astro.props;
---
<div class:list={["max-w-[560px] mx-auto text-left rounded-xl overflow-hidden border border-line", cls]} style="background:#010409; box-shadow:0 30px 60px #000a">
  <div class="flex gap-1.5 px-3.5 py-2.5 border-b border-line" style="background:#0d1117">
    <i class="w-[11px] h-[11px] rounded-full" style="background:#ff5f56"></i>
    <i class="w-[11px] h-[11px] rounded-full" style="background:#ffbd2e"></i>
    <i class="w-[11px] h-[11px] rounded-full" style="background:#27c93f"></i>
  </div>
  <pre class="px-4.5 py-4 text-[0.86rem] whitespace-pre-wrap" style="font-family:ui-monospace,Menlo,Consolas,monospace;color:#7ee787;padding:16px 18px"><slot /></pre>
</div>
```

- [ ] **Step 5: Commit**

```bash
git add src/components/Button.astro src/components/Eyebrow.astro src/components/Pill.astro src/components/Terminal.astro
git commit -m "feat: add Button, Eyebrow, Pill, Terminal primitives"
```

---

## Task 7: Feature data + FeatureCard

**Files:**
- Create: `src/data/features.ts`, `src/components/FeatureCard.astro`

- [ ] **Step 1: Write `src/data/features.ts`**

Single source of truth for the 9 cards (used by the homepage grid and the features page). Icons are emoji to avoid an icon dependency (matches the mockup).

```ts
export interface Feature {
  icon: string;
  title: string;
  blurb: string;
}

export const features: Feature[] = [
  { icon: '\u{1F3A4}', title: 'Transcribe & diarize', blurb: 'WhisperX large-v3 with word-level timestamps and pyannote speaker diarization - editable, playable, speaker-labelled segments.' },
  { icon: '\u{1F464}', title: 'Identify speakers', blurb: 'Enrol a voice once and Diariz recognises that person across every later recording - ECAPA voiceprints in pgvector.' },
  { icon: '\u{1F4DD}', title: 'Summaries & minutes', blurb: 'Templated meeting minutes from reusable meeting types, an editable WYSIWYG editor, and one-click email.' },
  { icon: '\u{1F4AC}', title: 'Chat across meetings', blurb: 'Ask questions across your whole library with streaming, cited answers that link back to the exact moment.' },
  { icon: '\u{1F50D}', title: 'Semantic search', blurb: 'Optional embeddings give hybrid vector + keyword search, so a concept finds the right moment even without the words.' },
  { icon: '✅', title: 'Action items', blurb: 'Auto-extracted Action / Actor / Deadline, managed across every meeting, done-tracked, and folded into minutes.' },
  { icon: '\u{1F4C5}', title: 'Calendar-aware', blurb: 'Link recordings to the meeting they belong to - Google Calendar and any public iCal feed, colour-coded.' },
  { icon: '\u{1F916}', title: 'Connect Claude (MCP)', blurb: 'A built-in Model Context Protocol server lets Claude answer from your own transcripts - OAuth or a personal token.' },
  { icon: '\u{1F512}', title: 'Multi-user & private', blurb: 'Role-based access, per-user data isolation, storage quotas, backup/restore - all inside your own network.' },
];
```

- [ ] **Step 2: Write `src/components/FeatureCard.astro`**

```astro
---
interface Props { icon: string; title: string; blurb: string; }
const { icon, title, blurb } = Astro.props;
---
<div class="lift bg-card border border-line rounded-2xl p-6">
  <div class="w-[42px] h-[42px] rounded-[10px] flex items-center justify-center mb-3.5 text-xl" style="background:#22b7b51f">{icon}</div>
  <h3 class="text-[1.05rem] mb-1.5 font-semibold text-tx">{title}</h3>
  <p class="text-mut text-[0.9rem]">{blurb}</p>
</div>
```

- [ ] **Step 3: Commit**

```bash
git add src/data/features.ts src/components/FeatureCard.astro
git commit -m "feat: add feature data and FeatureCard"
```

---

## Task 8: Homepage

**Files:**
- Create: `src/components/Step.astro`
- Modify: `src/pages/index.astro` (final homepage)

Visual source of truth: `.superpowers/brainstorm/1148-1783343373/content/homepage-c2.html`. Port its sections into components + Tailwind.

- [ ] **Step 1: Write `src/components/Step.astro`**

```astro
---
interface Props { n: number; title: string; }
const { n, title } = Astro.props;
---
<div class="relative p-6 border border-line rounded-2xl" style="background:linear-gradient(180deg,#0f1622,#0b1017)">
  <div class="text-[0.8rem] font-extrabold w-[30px] h-[30px] rounded-lg flex items-center justify-center mb-3.5" style="color:#04201f;background:linear-gradient(90deg,#22b7b5,#f39a2b)">{n}</div>
  <h3 class="mb-1.5 text-tx font-semibold">{title}</h3>
  <p class="text-mut text-[0.9rem]"><slot /></p>
</div>
```

- [ ] **Step 2: Write the final `src/pages/index.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Button from '../components/Button.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Pill from '../components/Pill.astro';
import Terminal from '../components/Terminal.astro';
import FeatureCard from '../components/FeatureCard.astro';
import Step from '../components/Step.astro';
import { features } from '../data/features.ts';
const GITHUB = 'https://github.com/kenhayward/Diariz';
---
<Base>
  <!-- HERO -->
  <header class="glow-hero relative text-center pt-[90px] pb-[70px] overflow-hidden">
    <div class="relative z-10 max-w-[1140px] mx-auto px-6">
      <Pill><b class="text-teal-lt">Open source</b> &middot; AGPLv3 &middot; Self-hosted</Pill>
      <h1 class="text-[3.4rem] leading-[1.05] font-black tracking-[-0.03em] my-5">Own your <span class="grad">meeting transcripts.</span></h1>
      <p class="text-[1.18rem] text-mut max-w-[40rem] mx-auto mb-7">Record, transcribe with speaker diarization, summarize, and chat across every meeting - running entirely on hardware you control. No cloud. No per-seat fees. No audio ever leaving your walls.</p>
      <div class="flex gap-3.5 justify-center flex-wrap">
        <Button href="/download">Get started</Button>
        <Button href={GITHUB} variant="ghost">&#9733; Star on GitHub</Button>
      </div>
      <Terminal class="mt-9"><span style="color:#6e7681"># one command to run the whole stack</span>
<span style="color:#6e7681">$</span> git clone https://github.com/kenhayward/Diariz
<span style="color:#6e7681">$</span> cd Diariz/deploy && docker compose up -d</Terminal>
      <div class="flex gap-6 justify-center flex-wrap mt-9 text-mut text-[0.85rem] font-semibold">
        <span class="flex items-center gap-1.5"><i class="w-1.5 h-1.5 rounded-full bg-teal"></i> Speaker diarization</span>
        <span class="flex items-center gap-1.5"><i class="w-1.5 h-1.5 rounded-full bg-teal"></i> Runs on GPU or CPU</span>
        <span class="flex items-center gap-1.5"><i class="w-1.5 h-1.5 rounded-full bg-teal"></i> Your data stays yours</span>
        <span class="flex items-center gap-1.5"><i class="w-1.5 h-1.5 rounded-full bg-teal"></i> Connect Claude via MCP</span>
      </div>
      <p class="mt-5"><a href="/screenshots" class="text-teal-lt hover:text-white font-semibold text-[0.9rem]">Watch the tour &rarr;</a></p>
    </div>
  </header>

  <!-- FEATURES -->
  <section class="py-[76px]">
    <div class="max-w-[1140px] mx-auto px-6 flex flex-col items-center text-center">
      <Eyebrow>Everything, on your own server</Eyebrow>
      <h2 class="text-[2rem] font-extrabold tracking-[-0.02em] mt-2.5">A full meeting-intelligence stack</h2>
      <p class="text-mut max-w-[40rem] mt-2.5">From raw audio to speaker-labelled transcripts, minutes, actions, and a chat assistant grounded in your own meetings.</p>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-[18px] mt-11 text-left w-full">
        {features.map((f) => <FeatureCard icon={f.icon} title={f.title} blurb={f.blurb} />)}
      </div>
    </div>
  </section>

  <!-- HOW IT WORKS -->
  <section id="how" class="py-[76px] bg-bg2 border-y border-line">
    <div class="max-w-[1140px] mx-auto px-6 flex flex-col items-center text-center">
      <Eyebrow>How it works</Eyebrow>
      <h2 class="text-[2rem] font-extrabold tracking-[-0.02em] mt-2.5">Audio in, understanding out</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-[22px] mt-11 text-left w-full">
        <Step n={1} title="Capture">Record from your mic, capture Windows system audio via the desktop app, or upload existing audio files.</Step>
        <Step n={2} title="Transcribe & diarize">A GPU worker runs WhisperX + pyannote and posts back speaker-labelled, timestamped segments in the background.</Step>
        <Step n={3} title="Understand">Read, summarize, extract actions, generate minutes, and chat or search across everything you have recorded.</Step>
      </div>
    </div>
  </section>

  <!-- PRIVACY BAND -->
  <section class="py-[76px]">
    <div class="max-w-[1140px] mx-auto px-6">
      <div class="relative overflow-hidden rounded-[20px] border border-line p-[52px] text-center" style="background:linear-gradient(120deg,#0c1a1a,#0d1117)">
        <div class="relative flex flex-col items-center">
          <Eyebrow>Private by architecture</Eyebrow>
          <h2 class="text-[2rem] font-extrabold tracking-[-0.02em] my-3">Nothing leaves your walls</h2>
          <p class="text-mut max-w-[40rem] mb-6">Diariz runs as a handful of containers on your own machine. Transcription and diarization are fully local; summaries and chat use whatever OpenAI-compatible endpoint you point it at - including a local LLM. Ideal for regulated, sensitive, or air-gapped environments.</p>
          <Button href="/download">Read the self-host guide</Button>
        </div>
      </div>
    </div>
  </section>

  <!-- LICENSING TEASER -->
  <section class="py-[76px] bg-bg2 border-t border-line">
    <div class="max-w-[1140px] mx-auto px-6 flex flex-col items-center text-center">
      <Eyebrow>Licensing</Eyebrow>
      <h2 class="text-[2rem] font-extrabold tracking-[-0.02em] mt-2.5 mb-3">Free to self-host. Commercial when you need it.</h2>
      <p class="text-mut max-w-[40rem] mb-6">Personal, academic, and non-profit use is free under AGPLv3. For-profit use without copyleft obligations needs a commercial licence.</p>
      <Button href="/licensing" variant="ghost">See licensing</Button>
    </div>
  </section>
</Base>
```

- [ ] **Step 3: Verify**

Run: `npm run dev` and open http://localhost:4321
Expected: full homepage matching `homepage-c2.html` - gradient hero + terminal + trust strip + "Watch the tour", 9-card feature grid, 3-step how-it-works, privacy band, licensing teaser, footer. Resize narrow: nav links hide, grids collapse to one column. Stop the server when done.

- [ ] **Step 4: Commit**

```bash
git add src/components/Step.astro src/pages/index.astro
git commit -m "feat: build homepage (hero, features, how-it-works, privacy, licensing teaser)"
```

---

## Task 9: Features page

**Files:**
- Create: `src/pages/features.astro`

- [ ] **Step 1: Write `src/pages/features.astro`**

A deeper, sectioned tour. Reuses the same feature data as three grouped bands so it reads richer than the homepage grid.

```astro
---
import Base from '../layouts/Base.astro';
import Eyebrow from '../components/Eyebrow.astro';
import FeatureCard from '../components/FeatureCard.astro';
import Button from '../components/Button.astro';
import { features } from '../data/features.ts';

const groups = [
  { title: 'Capture & transcribe', eyebrow: 'The core', keys: ['Transcribe & diarize', 'Identify speakers', 'Action items'] },
  { title: 'Understand your meetings', eyebrow: 'AI, grounded in your data', keys: ['Summaries & minutes', 'Chat across meetings', 'Semantic search', 'Connect Claude (MCP)'] },
  { title: 'Run it your way', eyebrow: 'Ownership & control', keys: ['Calendar-aware', 'Multi-user & private'] },
];
const byTitle = (t) => features.find((f) => f.title === t);
---
<Base title="Features - Diariz" active="features" description="Everything Diariz does: transcription, diarization, speaker identification, summaries, minutes, chat, semantic search, MCP, and self-hosted privacy.">
  <header class="glow-hero relative text-center pt-[70px] pb-9 overflow-hidden">
    <div class="relative max-w-[1140px] mx-auto px-6">
      <Eyebrow>Features</Eyebrow>
      <h1 class="text-[3rem] font-black tracking-[-0.03em] mt-4 mb-3.5">Everything, <span class="grad">on your own server</span></h1>
      <p class="text-mut text-[1.12rem] max-w-[40rem] mx-auto">A full meeting-intelligence stack you host yourself - from raw audio to cited answers.</p>
    </div>
  </header>

  {groups.map((g, i) => (
    <section class:list={["py-14", i % 2 === 1 && "bg-bg2 border-y border-line"]}>
      <div class="max-w-[1140px] mx-auto px-6">
        <Eyebrow>{g.eyebrow}</Eyebrow>
        <h2 class="text-[1.7rem] font-extrabold tracking-[-0.02em] mt-2 mb-8">{g.title}</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-[18px]">
          {g.keys.map((k) => { const f = byTitle(k); return f && <FeatureCard icon={f.icon} title={f.title} blurb={f.blurb} />; })}
        </div>
      </div>
    </section>
  ))}

  <section class="py-16 text-center">
    <div class="max-w-[1140px] mx-auto px-6">
      <h2 class="text-[2rem] font-extrabold tracking-[-0.02em] mb-2.5">Ready to run it yourself?</h2>
      <p class="text-mut mb-6">Spin up the whole stack with one command.</p>
      <Button href="/download">Get started</Button>
    </div>
  </section>
</Base>
```

- [ ] **Step 2: Verify**

Run: `npm run build`
Expected: PASS; `dist/features/index.html` present. (Optionally `npm run dev` and open `/features`.)

- [ ] **Step 3: Commit**

```bash
git add src/pages/features.astro
git commit -m "feat: add features page"
```

---

## Task 10: Licensing page

**Files:**
- Create: `src/components/LicenseCard.astro`, `src/pages/licensing.astro`

- [ ] **Step 1: Write `src/components/LicenseCard.astro`**

```astro
---
interface Props { title: string; price: string; items: string[]; pro?: boolean; }
const { title, price, items, pro = false } = Astro.props;
---
<div class:list={["border rounded-2xl p-[30px]", pro ? "border-[#3a3020]" : "border-line bg-card"]} style={pro ? "background:linear-gradient(180deg,#171207,#111825)" : ""}>
  <h3 class:list={["text-[1.3rem] mb-1 font-bold", pro && "grad"]}>{title}</h3>
  <div class="text-mut text-[0.9rem] mb-4">{price}</div>
  <ul class="list-none text-mut text-[0.9rem] flex flex-col gap-2.5">
    {items.map((it) => <li class="flex gap-2.5"><span class="text-teal">&#10003;</span> {it}</li>)}
  </ul>
</div>
```

- [ ] **Step 2: Write `src/pages/licensing.astro`**

Content mirrors the Diariz README dual-license section, including the ML/storage caveats.

```astro
---
import Base from '../layouts/Base.astro';
import Eyebrow from '../components/Eyebrow.astro';
import LicenseCard from '../components/LicenseCard.astro';

const caveats = [
  ['Transcription & diarization', 'Whisper large-v3 (MIT) and the pyannote models are MIT-licensed. They are gated on Hugging Face (accept the terms, supply an HF token) - gating is an access step, not a licence restriction. Clear for commercial use.'],
  ['Speaker identification / voiceprints', 'Cross-recording speaker ID uses SpeechBrain ECAPA embeddings. The code is Apache-2.0 but the weights are trained on VoxCeleb (research / non-commercial). For commercial use, get your own legal read, swap the embedder for commercially-cleared weights, or disable the feature. Voiceprints are biometric data - enrol only with consent.'],
  ['Object storage (MinIO)', 'MinIO is AGPL-3.0. Used unmodified as a separate container it does not impose copyleft on Diariz’s own code; if AGPL is a concern, point storage at any S3-compatible store instead.'],
  ['Summaries & chat', 'These send transcript text to whatever OpenAI-compatible endpoint you configure; that provider’s terms govern the text you send. Point it at a local LLM to keep everything in-house.'],
  ['Uploaded audio formats', 'Decoding is ffmpeg in the worker. Royalty-free formats (WAV, FLAC, Ogg, Opus, WebM) plus MP3 always pass; M4A/AAC still carries patents and can be disabled for maximum caution.'],
];
---
<Base title="Licensing - Diariz" active="licensing" description="Diariz is dual-licensed: free under AGPLv3 for personal, academic, and non-profit use; commercial licence available for for-profit use.">
  <header class="glow-hero relative text-center pt-[70px] pb-9 overflow-hidden">
    <div class="relative max-w-[1140px] mx-auto px-6">
      <Eyebrow>Licensing</Eyebrow>
      <h1 class="text-[3rem] font-black tracking-[-0.03em] mt-4 mb-3.5">Free to self-host. <span class="grad">Commercial when you need it.</span></h1>
      <p class="text-mut text-[1.12rem] max-w-[40rem] mx-auto">Diariz is dual-licensed. Choose the option that fits your use.</p>
    </div>
  </header>

  <section class="py-12">
    <div class="max-w-[1140px] mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-[18px]">
      <LicenseCard title="Open Source" price="GNU AGPLv3 - free forever" items={["Personal, academic, and non-profit use","Full source, self-hosted, no seat limits","Modify and extend under AGPLv3"]} />
      <LicenseCard title="Commercial" price="Private licence for for-profit use" pro items={["Use without AGPLv3 copyleft obligations","Custom terms and exceptions","Talk to us: ken@stocks-hayward.com"]} />
    </div>
  </section>

  <section class="py-12 bg-bg2 border-y border-line">
    <div class="max-w-[1140px] mx-auto px-6">
      <h2 class="text-[1.6rem] font-extrabold tracking-[-0.02em] mb-2">Before you request a commercial licence</h2>
      <p class="text-mut mb-8 max-w-[46rem]">A few parts of the ML/storage stack carry caveats worth understanding. This is a summary for orientation, not legal advice.</p>
      <div class="flex flex-col gap-4">
        {caveats.map(([h, body]) => (
          <div class="bg-card border border-line rounded-xl p-5">
            <h3 class="text-tx font-semibold mb-1.5">{h}</h3>
            <p class="text-mut text-[0.92rem]">{body}</p>
          </div>
        ))}
      </div>
      <p class="text-mut mt-8">To discuss commercial licensing, custom terms, or an exception, contact <a class="text-teal-lt hover:text-white" href="mailto:ken@stocks-hayward.com">ken@stocks-hayward.com</a>.</p>
    </div>
  </section>
</Base>
```

- [ ] **Step 3: Verify**

Run: `npm run build`
Expected: PASS; `dist/licensing/index.html` present.

- [ ] **Step 4: Commit**

```bash
git add src/components/LicenseCard.astro src/pages/licensing.astro
git commit -m "feat: add licensing page with ML/storage caveats"
```

---

## Task 11: Download page

**Files:**
- Create: `src/pages/download.astro`

- [ ] **Step 1: Write `src/pages/download.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Terminal from '../components/Terminal.astro';
import Button from '../components/Button.astro';
const GITHUB = 'https://github.com/kenhayward/Diariz';
const RELEASES = GITHUB + '/releases';
---
<Base title="Download - Diariz" active="download" description="Run Diariz yourself: one docker compose command for the full stack, plus the Windows desktop app.">
  <header class="glow-hero relative text-center pt-[70px] pb-9 overflow-hidden">
    <div class="relative max-w-[1140px] mx-auto px-6">
      <Eyebrow>Download & self-host</Eyebrow>
      <h1 class="text-[3rem] font-black tracking-[-0.03em] mt-4 mb-3.5">Up and running <span class="grad">in one command</span></h1>
      <p class="text-mut text-[1.12rem] max-w-[40rem] mx-auto">The whole stack - web, API, Postgres, Redis, storage, and the GPU worker - runs as a single Compose project.</p>
    </div>
  </header>

  <section class="py-12">
    <div class="max-w-[1140px] mx-auto px-6">
      <h2 class="text-[1.6rem] font-extrabold tracking-[-0.02em] mb-4 text-center">Docker Compose</h2>
      <Terminal><span style="color:#6e7681"># clone and start everything</span>
<span style="color:#6e7681">$</span> git clone https://github.com/kenhayward/Diariz
<span style="color:#6e7681">$</span> cd Diariz/deploy
<span style="color:#6e7681">$</span> cp .env.example .env   <span style="color:#6e7681"># set JWT_KEY, CALLBACK_SECRET, HF_TOKEN, seed user</span>
<span style="color:#6e7681">$</span> docker compose up -d   <span style="color:#6e7681"># web UI on :8081, API on :8080</span></Terminal>
      <p class="text-mut text-center text-[0.9rem] mt-4">Diarization needs a Hugging Face token with the pyannote terms accepted. GPU (NVIDIA) is recommended; CPU works with <code>WORKER_DEVICE=cpu</code>. AMD ROCm has an experimental compose file.</p>
      <div class="text-center mt-6">
        <Button href={GITHUB} variant="ghost">&#9733; View on GitHub</Button>
      </div>
    </div>
  </section>

  <section class="py-12 bg-bg2 border-y border-line">
    <div class="max-w-[1140px] mx-auto px-6 grid grid-cols-1 md:grid-cols-2 gap-[18px]">
      <div class="bg-card border border-line rounded-2xl p-7">
        <h3 class="text-tx font-semibold text-[1.15rem] mb-1.5">Windows desktop app</h3>
        <p class="text-mut text-[0.92rem] mb-4">A system-tray shell that captures your mic and Windows system/loopback audio, records from the tray, and auto-updates. Point it at your server on first run.</p>
        <Button href={RELEASES}>Download installer</Button>
      </div>
      <div class="bg-card border border-line rounded-2xl p-7">
        <h3 class="text-tx font-semibold text-[1.15rem] mb-1.5">Requirements</h3>
        <ul class="text-mut text-[0.92rem] list-none flex flex-col gap-2">
          <li class="flex gap-2.5"><span class="text-teal">&#10003;</span> Docker (+ NVIDIA Container Toolkit for the GPU worker)</li>
          <li class="flex gap-2.5"><span class="text-teal">&#10003;</span> A Hugging Face token (pyannote terms accepted)</li>
          <li class="flex gap-2.5"><span class="text-teal">&#10003;</span> Any OpenAI-compatible LLM endpoint for summaries/chat (optional, can be local)</li>
        </ul>
      </div>
    </div>
  </section>
</Base>
```

- [ ] **Step 2: Verify**

Run: `npm run build`
Expected: PASS; `dist/download/index.html` present.

- [ ] **Step 3: Commit**

```bash
git add src/pages/download.astro
git commit -m "feat: add download / self-host page"
```

---

## Task 12: Screenshots page - gallery filter (TDD), video, lightbox

**Files:**
- Create: `src/lib/gallery.ts`, `src/lib/gallery.test.ts`, `vitest.config.ts`
- Create: `src/data/screenshots.ts`, `src/components/VideoPlayer.astro`, `src/components/Gallery.astro`, `src/pages/screenshots.astro`

- [ ] **Step 1: Write the failing test `src/lib/gallery.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { shouldShow } from './gallery.ts';

describe('shouldShow', () => {
  it('shows everything when the active filter is "all"', () => {
    expect(shouldShow('transcription', 'all')).toBe(true);
    expect(shouldShow('admin', 'all')).toBe(true);
  });
  it('shows only items whose category matches the active filter', () => {
    expect(shouldShow('transcription', 'transcription')).toBe(true);
    expect(shouldShow('admin', 'transcription')).toBe(false);
  });
});
```

- [ ] **Step 2: Write `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', include: ['src/**/*.test.ts'] } });
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `npm test`
Expected: FAIL - cannot resolve `./gallery.ts` (module/`shouldShow` not defined).

- [ ] **Step 4: Write minimal `src/lib/gallery.ts`**

```ts
// Pure decision used by the Screenshots gallery filter (and unit-tested).
export function shouldShow(itemCategory: string, active: string): boolean {
  return active === 'all' || itemCategory === active;
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `npm test`
Expected: PASS - 2 tests pass.

- [ ] **Step 6: Write `src/data/screenshots.ts`**

`src` points at owner-supplied files under `public/screenshots/`; until those exist the tiles render a gradient placeholder (the Gallery handles a missing image gracefully via CSS background).

```ts
export interface Shot {
  src: string;      // e.g. '/screenshots/transcript.png'
  title: string;
  caption: string;
  category: 'transcription' | 'ai' | 'speakers' | 'admin';
}

export const categories = [
  { key: 'all', label: 'All' },
  { key: 'transcription', label: 'Transcription' },
  { key: 'ai', label: 'AI & chat' },
  { key: 'speakers', label: 'Speakers' },
  { key: 'admin', label: 'Admin' },
];

export const shots: Shot[] = [
  { src: '/screenshots/transcript.png', title: 'Speaker-labelled transcript', caption: 'Timestamped segments you can rename, edit, translate, and play back per speaker.', category: 'transcription' },
  { src: '/screenshots/speakers.png', title: 'Speakers & talk time', caption: 'Per-speaker segment counts, total talk time, and one-click reassignment.', category: 'speakers' },
  { src: '/screenshots/minutes.png', title: 'Meeting minutes', caption: 'Templated, WYSIWYG-editable minutes generated from your chosen meeting type.', category: 'ai' },
  { src: '/screenshots/chat.png', title: 'Chat across meetings', caption: 'Streaming, cited answers across your whole library that link to the exact moment.', category: 'ai' },
  { src: '/screenshots/actions.png', title: 'Action items', caption: 'Auto-extracted Action / Actor / Deadline, tracked and done-marked across meetings.', category: 'transcription' },
  { src: '/screenshots/admin.png', title: 'Calendar & people', caption: 'Link recordings to meetings, manage enrolled voiceprints, users, and quotas.', category: 'admin' },
];
```

- [ ] **Step 7: Write `src/components/VideoPlayer.astro`**

Renders the teaser slot: if `public/media/teaser.mp4` is supplied it plays; otherwise a gradient poster with a play badge. `src`/`poster` are props so the page controls the asset paths.

```astro
---
interface Props { src?: string; poster?: string; }
const { src, poster } = Astro.props;
---
<div class="relative rounded-[18px] overflow-hidden border border-line" style="box-shadow:0 40px 80px #000b; aspect-ratio:16/9; background:radial-gradient(70% 90% at 30% 20%,#0c3b3a,#0a0e14 70%)">
  {src ? (
    <video class="w-full h-full object-cover" controls poster={poster} preload="none">
      <source src={src} type="video/mp4" />
    </video>
  ) : (
    <div class="absolute inset-0 flex flex-col items-center justify-center gap-4">
      <div class="w-[84px] h-[84px] rounded-full flex items-center justify-center" style="background:linear-gradient(135deg,#22b7b5,#f39a2b); box-shadow:0 12px 40px #22b7b566">
        <svg width="30" height="34" viewBox="0 0 30 34" style="margin-left:5px"><path d="M0 0l30 17L0 34z" fill="#04201f"/></svg>
      </div>
      <span class="text-[#cbd5e1] font-semibold text-[0.95rem] px-3.5 py-1.5 rounded-full border border-line" style="background:#0009">Teaser video - coming soon</span>
    </div>
  )}
</div>
```

- [ ] **Step 8: Write `src/components/Gallery.astro`**

Renders the filter chips + tile grid, and a lightbox overlay. A vanilla `<script>` (bundled by Astro) wires chip clicks to `shouldShow` and tile clicks to the lightbox. Tiles carry `data-category`; images use a gradient fallback background so missing screenshots still look intentional.

```astro
---
import { shots, categories } from '../data/screenshots.ts';
---
<div class="flex gap-2.5 justify-center flex-wrap mt-6" id="chips">
  {categories.map((c, i) => (
    <button data-cat={c.key} class:list={["chip px-4 py-1.5 rounded-full border border-line text-mut text-[0.85rem] font-semibold", i === 0 && "chip-on"]}>{c.label}</button>
  ))}
</div>

<div class="grid grid-cols-1 md:grid-cols-2 gap-5 mt-9 text-left" id="grid">
  {shots.map((s) => (
    <button class="shot lift bg-card border border-line rounded-2xl overflow-hidden text-left" data-category={s.category} data-src={s.src} data-title={s.title}>
      <div class="relative aspect-[16/10] bg-cover bg-center" style={`background-image:url('${s.src}'), linear-gradient(135deg,#0f1a24,#0b1017)`}>
        <div class="absolute top-0 left-0 right-0 h-[6px]" style="background:linear-gradient(90deg,#22b7b5,#f39a2b);opacity:.85"></div>
      </div>
      <div class="px-4 py-3.5">
        <h3 class="text-tx text-[0.98rem] mb-0.5 font-semibold">{s.title}</h3>
        <p class="text-mut text-[0.83rem]">{s.caption}</p>
      </div>
    </button>
  ))}
</div>

<div id="lightbox" class="fixed inset-0 z-50 hidden items-center justify-center p-6" style="background:#000000d9">
  <div class="max-w-[1100px] w-full">
    <img id="lightbox-img" alt="" class="w-full rounded-xl border border-line" />
    <p id="lightbox-cap" class="text-center text-mut mt-3"></p>
  </div>
</div>

<style>
  .chip { cursor:pointer; }
  .chip-on { background:#22b7b51f; border-color:#22b7b55c; color:var(--color-teal-lt); }
</style>

<script>
  import { shouldShow } from '../lib/gallery.ts';

  const chips = document.querySelectorAll<HTMLButtonElement>('#chips .chip');
  const tiles = document.querySelectorAll<HTMLElement>('#grid .shot');
  const lb = document.getElementById('lightbox')!;
  const lbImg = document.getElementById('lightbox-img') as HTMLImageElement;
  const lbCap = document.getElementById('lightbox-cap')!;

  chips.forEach((chip) => chip.addEventListener('click', () => {
    const active = chip.dataset.cat!;
    chips.forEach((c) => c.classList.toggle('chip-on', c === chip));
    tiles.forEach((t) => { t.style.display = shouldShow(t.dataset.category!, active) ? '' : 'none'; });
  }));

  tiles.forEach((tile) => tile.addEventListener('click', () => {
    lbImg.src = tile.dataset.src!;
    lbImg.alt = tile.dataset.title!;
    lbCap.textContent = tile.dataset.title!;
    lb.style.display = 'flex';
  }));
  lb.addEventListener('click', () => { lb.style.display = 'none'; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lb.style.display = 'none'; });
</script>
```

- [ ] **Step 9: Write `src/pages/screenshots.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Eyebrow from '../components/Eyebrow.astro';
import Button from '../components/Button.astro';
import VideoPlayer from '../components/VideoPlayer.astro';
import Gallery from '../components/Gallery.astro';
---
<Base title="Screenshots & video - Diariz" active="screenshots" description="See Diariz in action: a short tour and a screen-by-screen look at transcripts, speakers, minutes, chat, and admin.">
  <header class="glow-hero relative text-center pt-[70px] pb-8 overflow-hidden">
    <div class="relative max-w-[1140px] mx-auto px-6">
      <Eyebrow>See it in action</Eyebrow>
      <h1 class="text-[3rem] font-black tracking-[-0.03em] mt-4 mb-3.5">A <span class="grad">closer look</span> at Diariz</h1>
      <p class="text-mut text-[1.12rem] max-w-[38rem] mx-auto">Watch the tour, then browse the interface screen by screen.</p>
    </div>
  </header>

  <div class="py-5">
    <div class="max-w-[1140px] mx-auto px-6">
      <VideoPlayer />
      <p class="text-center text-mut text-[0.85rem] mt-3.5">Teaser video drops in here (self-hosted MP4 or an embed).</p>
    </div>
  </div>

  <section class="py-14">
    <div class="max-w-[1140px] mx-auto px-6 flex flex-col items-center text-center">
      <Eyebrow>Gallery</Eyebrow>
      <h2 class="text-[2.1rem] font-black tracking-[-0.025em] mt-2.5">Every screen, up close</h2>
      <div class="w-full"><Gallery /></div>
    </div>
  </section>

  <section class="py-14 text-center">
    <div class="max-w-[1140px] mx-auto px-6">
      <h2 class="text-[2rem] font-extrabold tracking-[-0.02em] mb-2.5">Ready to run it yourself?</h2>
      <p class="text-mut mb-6">Spin up the whole stack with one command.</p>
      <Button href="/download">Get started</Button>
    </div>
  </section>
</Base>
```

- [ ] **Step 10: Verify build + interactivity**

Run: `npm run build` (expected PASS; `dist/screenshots/index.html` present), then `npm run dev` and open `/screenshots`. Expected: video poster placeholder, filter chips switch which tiles show (click "AI & chat" -> only the two AI tiles remain), clicking a tile opens the lightbox, Escape/click closes it. No console errors. Stop the server.

- [ ] **Step 11: Commit**

```bash
git add src/lib/gallery.ts src/lib/gallery.test.ts vitest.config.ts src/data/screenshots.ts src/components/VideoPlayer.astro src/components/Gallery.astro src/pages/screenshots.astro
git commit -m "feat: add screenshots page with tested gallery filter, video slot, lightbox"
```

---

## Task 13: 404 page

**Files:**
- Create: `src/pages/404.astro`

- [ ] **Step 1: Write `src/pages/404.astro`**

```astro
---
import Base from '../layouts/Base.astro';
import Button from '../components/Button.astro';
---
<Base title="Not found - Diariz" description="That page could not be found.">
  <section class="glow-hero relative text-center py-[120px] overflow-hidden">
    <div class="relative max-w-[1140px] mx-auto px-6">
      <h1 class="text-[4rem] font-black grad">404</h1>
      <p class="text-mut text-[1.1rem] mt-2 mb-6">That page slipped out of the transcript.</p>
      <Button href="/">Back to home</Button>
    </div>
  </section>
</Base>
```

- [ ] **Step 2: Verify build**

Run: `npm run build`
Expected: PASS; `dist/404.html` present.

- [ ] **Step 3: Commit**

```bash
git add src/pages/404.astro
git commit -m "feat: add 404 page"
```

---

## Task 14: Docker image (nginx static)

**Files:**
- Create: `Dockerfile`, `.dockerignore`, `nginx.conf`

- [ ] **Step 1: Write `nginx.conf`**

Serves the static `dist/`, gzips, long-caches hashed assets, short-caches HTML, and serves `/404.html` for unknown paths. TLS/HSTS/hostname are the external nginx's job.

```nginx
server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;

  gzip on;
  gzip_types text/css application/javascript application/json image/svg+xml;
  gzip_min_length 512;

  # Astro emits directory-style routes: /features -> /features/index.html
  location / {
    try_files $uri $uri/ $uri.html /404.html;
  }

  # Hashed build assets: cache hard
  location /_astro/ {
    expires 1y;
    add_header Cache-Control "public, immutable";
  }

  error_page 404 /404.html;
}
```

- [ ] **Step 2: Write `Dockerfile`**

```dockerfile
# --- build stage ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# --- serve stage ---
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
```

- [ ] **Step 3: Write `.dockerignore`**

```
node_modules
dist
.astro
.git
.superpowers
docs
*.md
.env
.env.*
```

- [ ] **Step 4: Verify the image builds and serves**

```bash
docker build -t diariz-web:test .
docker run --rm -d -p 8088:80 --name diariz-web-test diariz-web:test
curl -sSI http://localhost:8088/ | head -1        # expect: HTTP/1.1 200 OK
curl -sS http://localhost:8088/features/ | grep -o '<title>[^<]*' | head -1  # expect: features title
docker rm -f diariz-web-test
```

Expected: 200 on `/`, features page title on `/features/`.

- [ ] **Step 5: Commit**

```bash
git add Dockerfile .dockerignore nginx.conf
git commit -m "feat: add nginx static Docker image"
```

---

## Task 15: Compose + env

**Files:**
- Create: `docker-compose.yml`, `.env.example`

- [ ] **Step 1: Write `docker-compose.yml`**

One service. The host port is configurable; the operator's external nginx proxies to it. The image is loaded onto the node by `deploy.sh` (no registry), so `image:` is a fixed local tag and there is no `build:`.

```yaml
name: diariz-web
services:
  web:
    image: diariz-web:latest
    container_name: diariz-web
    restart: unless-stopped
    ports:
      - "${WEB_PORT:-8088}:80"
```

- [ ] **Step 2: Write `.env.example`**

```bash
# Host + user the deploy script ships the image to (SSH key auth assumed).
DEPLOY_HOST=deploy@evo.local
# Directory on the node that holds docker-compose.yml + .env.
DEPLOY_DIR=~/diariz-web
# Host port the container binds; your external nginx proxies to this.
WEB_PORT=8088
# Local image tag built and shipped.
IMAGE=diariz-web:latest
```

- [ ] **Step 3: Commit**

```bash
git add docker-compose.yml .env.example
git commit -m "feat: add compose service and env example"
```

---

## Task 16: deploy.sh (build + ship over SSH)

**Files:**
- Create: `deploy.sh`

- [ ] **Step 1: Write `deploy.sh`**

The chosen pipeline: build locally, ship the image over SSH via `docker save | ssh docker load`, copy compose + env, `docker compose up -d`. No registry, no GitHub secrets.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Load config (DEPLOY_HOST, DEPLOY_DIR, WEB_PORT, IMAGE)
if [ -f .env ]; then set -a; . ./.env; set +a; fi
: "${DEPLOY_HOST:?set DEPLOY_HOST in .env}"
: "${DEPLOY_DIR:=~/diariz-web}"
: "${IMAGE:=diariz-web:latest}"

echo "==> Building site"
npm ci
npm run build

echo "==> Building image $IMAGE"
docker build -t "$IMAGE" .

echo "==> Shipping image to $DEPLOY_HOST"
docker save "$IMAGE" | gzip | ssh "$DEPLOY_HOST" 'gunzip | docker load'

echo "==> Copying compose + env"
ssh "$DEPLOY_HOST" "mkdir -p $DEPLOY_DIR"
scp docker-compose.yml "$DEPLOY_HOST:$DEPLOY_DIR/docker-compose.yml"
scp .env "$DEPLOY_HOST:$DEPLOY_DIR/.env"

echo "==> Starting container"
ssh "$DEPLOY_HOST" "cd $DEPLOY_DIR && docker compose up -d"

echo "==> Done. Container listening on port ${WEB_PORT:-8088} on the node."
```

- [ ] **Step 2: Make it executable**

```bash
chmod +x deploy.sh
git update-index --chmod=+x deploy.sh 2>/dev/null || true
```

- [ ] **Step 3: Verify the script parses**

Run: `bash -n deploy.sh`
Expected: no output (syntax OK). (A real deploy needs `.env` with a reachable `DEPLOY_HOST` and SSH key - not exercised here.)

- [ ] **Step 4: Commit**

```bash
git add deploy.sh
git commit -m "feat: add deploy.sh (build + ship over SSH)"
```

---

## Task 17: README + final verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write `README.md`**

```markdown
# diariz.app - Diariz public website

The marketing/landing site for [Diariz](https://github.com/kenhayward/Diariz),
the open-source self-hosted meeting-transcription platform. Built with Astro +
Tailwind, served as a static nginx container behind an external SSL reverse proxy.

## Develop

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # -> dist/
npm test         # vitest (gallery filter)
```

## Content

- Pages: `src/pages/*.astro` (`/`, `/features`, `/screenshots`, `/licensing`, `/download`, 404).
- Repeated content: `src/data/features.ts`, `src/data/screenshots.ts`.
- Design tokens + component classes: `src/styles/global.css`.
- Owner-supplied assets: `public/media/teaser.mp4` (+ poster) and `public/screenshots/*.png`.

## Deploy

Manual, over SSH to the node (`deploy@evo.local`), behind the operator's own nginx (which
terminates TLS and proxies to the container's `WEB_PORT`):

```bash
cp .env.example .env   # set DEPLOY_HOST, DEPLOY_DIR, WEB_PORT
./deploy.sh            # build -> docker save | ssh docker load -> compose up -d
```

The container serves plain HTTP on `WEB_PORT` (default 8088). Point the external nginx
`proxy_pass` at `http://<node>:<WEB_PORT>`.
```

- [ ] **Step 2: Full build + test gate**

Run: `npm run build && npm test`
Expected: build PASS with `dist/` containing `index.html`, `features/`, `screenshots/`, `licensing/`, `download/`, `404.html`; tests PASS.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add project README"
```

- [ ] **Step 4: Push the branch (only when the user asks)**

Do not push automatically. When the user asks to publish, `git push -u origin main`.

---

## Self-review (completed during planning)

- **Spec coverage:** purpose/audience (Tasks 8-11 copy) ✓; sitemap `/ /features /screenshots /licensing /download` + 404 (Tasks 8-13) ✓; direction-C visual + tokens + terminal + logo/favicon (Tasks 2-6, 8) ✓; Astro + Tailwind structure (Tasks 1-7) ✓; gallery/lightbox/filter + teaser-on-/screenshots (Task 12) ✓; Docker nginx behind external SSL + `deploy.sh` to `deploy@evo.local` (Tasks 14-16) ✓; non-goals (dark-only, no i18n, no analytics, docs external) respected ✓; open items (WEB_PORT, assets) surfaced in `.env.example` + data files ✓.
- **Placeholder scan:** no TBD/TODO; every code/config step contains full content. Owner-supplied media/screenshots are intentional runtime assets with graceful fallbacks, not plan placeholders.
- **Type consistency:** `shouldShow(itemCategory, active)` defined (Task 12 Step 4), tested (Step 1), used in `Gallery.astro` (Step 8) with matching arg order; `Feature`/`Shot` shapes match their consumers (`FeatureCard`, `Gallery`); `Button` prop `variant` used consistently; nav `active` keys (`features|screenshots|licensing|download`) match `Nav.astro`.
```
