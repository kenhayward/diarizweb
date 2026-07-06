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
./deploy.sh            # macOS/Linux: build -> docker save | ssh docker load -> compose up -d
```

On Windows, run `deploy.cmd` instead (same steps, using OpenSSH `ssh`/`scp` and a temp tar
file to ship the image). It assumes the **node also runs Windows** (its SSH default shell is
`cmd.exe`), so keep `DEPLOY_DIR` a plain name (no `~`, no leading `/`) - relative to the SSH
login home:

```bat
copy .env.example .env
deploy.cmd
```

The container serves plain HTTP on `WEB_PORT` (default 8088). Point the external nginx
`proxy_pass` at `http://<node>:<WEB_PORT>`.
