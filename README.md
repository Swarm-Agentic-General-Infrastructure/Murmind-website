# Murmind website

The landing page and documentation of [Murmind](https://github.com/Swarm-Agentic-General-Infrastructure/Murmind), built with [Astro](https://astro.build) and [Starlight](https://starlight.astro.build).

**[Website](https://swarm-agentic-general-infrastructure.github.io/Murmind-website/)** · **[Documentation](https://swarm-agentic-general-infrastructure.github.io/Murmind-website/docs/)**

```bash
npm install
npm run dev        # http://localhost:4321/Murmind-website/
npm run build      # static site in dist/
npm run preview
```

## Layout

- `src/pages/index.astro`: the landing page.
- `src/content/docs/docs/`: the documentation (getting started, concepts, examples).
- `src/lib/examples.ts`: the example cards on the landing page.
- `public/media/`: clips (WebM and MP4 converted from the GIFs, poster frames, the original GIFs as fallback).
- `src/assets/figures/`: figures from the examples, optimized at build time.
- `src/styles/palette.mjs`: the site's colors. Three palettes (A graphite and safety orange, B drawing paper and signal red, C steel and hazard yellow); `PALETTE` picks one. `node scripts/visuals.mjs` writes it into `src/styles/palette.css` (landing page and docs), `public/visuals/palette.css`, the diagrams and the favicon; then rebuild and re-export the PNGs. `MURMIND_PALETTE=B` overrides it for a preview build.
- `src/visuals/`: the landing page's diagrams as standalone SVGs (light and dark), served at `/visuals/<name>.svg` next to the robot renders they use. `node scripts/visuals.mjs` regenerates them.
- `public/visuals/renders/`: renders of open robot models (top views for the swarm, product shots, task scenes), with their licenses in `LICENSES/`.
- `public/visuals/`: the swarm backdrop (`swarm.js`, and `swarm.html` full screen with `?theme=`, `?title=`, `?sub=`), and PNG exports in `png/`.

## Media

Clips are converted from the GIFs in the Murmind repository with ffmpeg:

```bash
ffmpeg -i x.gif -movflags +faststart -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -crf 23 -preset slow -an x.mp4
ffmpeg -i x.gif -pix_fmt yuv420p -c:v libvpx-vp9 -crf 34 -b:v 0 -an x.webm
ffmpeg -i x.gif -vf "select=eq(n\,20)" -frames:v 1 -q:v 4 x.jpg
```

## Deploy

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main` (Settings, Pages, Source: GitHub Actions). The address is set by `SITE_URL` in `astro.config.mjs`; for a custom domain, change that line and add `public/CNAME`.
