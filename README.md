# Aurora Del Pino Gallardo — Product Designer

An Astro portfolio for Aurora Del Pino Gallardo, a product-focused UX/UI designer. Profile details are modeled as Markdown collections; the custom Gaze Girl avatar uses optimized sprite atlases generated from the supplied source artwork.

## Requirements

- Node.js 22.23.4 LTS or 24 LTS and newer
- pnpm 10
- ffmpeg with `libwebp` and `libaom-av1` encoders, plus `ffprobe`

Enable the pinned package manager with Corepack, then install and run:

```sh
corepack enable
corepack prepare pnpm@10.26.2 --activate
pnpm install
pnpm dev
```

`pnpm dev` generates the sprite variants and social preview image before starting Astro at `http://localhost:4321`. Production builds run the same asset generation automatically:

```sh
pnpm check
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build
pnpm preview
```

Run `pnpm exec playwright install chromium` once before the browser tests. `pnpm build` creates the static site in `dist/` and prints generated image dimensions.

## Project map

```text
src/
  components/       Astro components for navigation, avatar, projects and contact
  content/          Markdown experience, capabilities and optional projects
  content.config.ts Zod schemas for the content collections
  layouts/          Shared document shell and SEO metadata
  lib/avatar/       Typed Gaze Girl element and cursor math
  pages/            Landing page and optional project case-study routes
  styles/           Tailwind v4 entry point, tokens, responsive styles
scripts/            Sprite/social image generation and bundle budget
tests/
  unit/             Vitest tests for gaze math
  e2e/              Playwright smoke, keyboard, responsive and axe checks
assets/portfolio/   Unchanged supplied HTML source and embedded artwork
public/              Static files, cache headers and robots.txt
```

## Editing profile content

- Work history lives in `src/content/experience/`; each Markdown file contains a role, company, dates, location and description. The homepage orders these entries using the `order` field.
- Areas of focus live in `src/content/capabilities/` and are rendered from Markdown.
- Optional case studies live in `src/content/projects/`. Copy `project-template.md`, replace its TODO fields with verified and approved project details, then set `draft: false` and `featured: true` to publish it. Each published project gets a `/work/<slug>/` page.
- The contact CTA and progressively enhanced form use Aurora's profile email and include a spam honeypot. LinkedIn is linked from the profile's public URL.
- Update the name, email, LinkedIn URL, location, education and structured profile data in `src/pages/index.astro` when the profile changes.
- The canonical origin and `/auroragallardo/` base path in `astro.config.ts` are configured for this GitHub Pages repository. Update them if the repository name or domain changes.

## Avatar assets and behavior

`assets/portfolio/emma-lane-source.html` is the supplied HTML kept unchanged as a reproducible source for the embedded frames. The build script reads only its frame data; it does not execute or ship the standalone page. It extracts left frames `f11`–`f38`, upward frames `f132`–`f156`, and uses `f11` for the center poster. Keep source frames at 432 × 768 when replacing the artwork.

`pnpm sprites` generates:

- `public/sprites/sprite-left.{webp,avif}` — 28-frame left-gaze atlas
- `public/sprites/sprite-top.{webp,avif}` — 25-frame upward-gaze atlas
- `public/sprites/avatar-center.{webp,avif}` — high-priority poster shown before the avatar script loads

The Gaze Girl component uses the supplied 450 px radius for upward gaze and a 60 px vertical band aligned to the hero copy for left gaze. It preserves fractional frame blending, blink-safe playback, and spring motion, defers sprite loading, honors reduced motion, and pauses when the tab or hero is hidden. Unit and browser tests cover its gaze behavior.

## Deployment

The repository is configured to publish to GitHub Pages from `main`. In **Settings → Pages**, select **GitHub Actions** as the deployment source. The build workflow sets the project base path to `/auroragallardo/`.

The static output is also suitable for:

- **Vercel:** build command `pnpm build`, output directory `dist`. `vercel.json` applies immutable caching to generated sprites and hashed assets.
- **Cloudflare Pages:** build command `pnpm build`, output directory `dist`. `public/_headers` applies immutable caching to generated sprites and hashed Astro assets.

The GitHub Actions workflow runs Astro diagnostics, typecheck, Biome, unit tests, production build, a 60 KB gzipped JavaScript budget, Playwright/axe, and Lighthouse CI. Lighthouse asserts LCP under 2.0 seconds, CLS under 0.02, and at least 95 in every category.

## Conventions and hooks

Biome formats and lints the project. Husky runs lint-staged before commits and validates Conventional Commit messages. If Git has not been initialized in this directory, run `git init` so Git can install the hooks.
