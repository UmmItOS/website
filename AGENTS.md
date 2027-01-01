# UmmItOS Docs — Agent Guide

**Astro 7 + Fumapress (managed Fumadocs) + Tailwind v4.** Docs site for the UmmItOS Linux distro.

## Commands

| Action | Command | Note |
|---|---|---|
| Dev | `bun run dev` | `astro dev` on `:4321` |
| Build | `bun run build` | `astro build` → `dist/` |
| Preview | `bun run preview` | `astro preview` serves `dist/` |
| Install | `bun install` | No `postinstall`; nothing is generated on install |

`bun run test` runs the property-based tests in `bombadil/specification.ts` with [Bombadil](https://antithesishq.github.io/bombadil/): one minute of random clicks, typing, scrolling and resizing against `http://localhost:4321`, so run `bun run build` and `bun run preview` first. It needs a Chromium browser; name another one with `CHROME=/usr/bin/brave`. Exit code 2 means a property failed. The output names the trace and the command that shows it. A headless browser has no mouse, so rules for `:hover` are not tested. The runs are random, so a pass is not proof, and CI does not run them.

No `typecheck` or `lint` scripts, and `astro build` does not typecheck. `tsconfig.json` extends `astro/tsconfigs/strict` and includes the generated `.astro/types.d.ts`.

## CI / Deploy

- **CI** (`.github/workflows/ci.yml`): push/PR to `master` → `bun install --frozen-lockfile` → `bun run build`.
- **Pre-commit** (`.husky/pre-commit`): `bun run build` (Husky v9).
- **Deploy**: Vercel auto-deploys on push to `master` (dashboard-connected).

## Content

- **MDX**: `content/docs/` — edit `.mdx` and `meta.json` alongside.
- **GPU passthrough**: a separate guide in `content/gpu-passthrough/`, served at `/gpu-passthrough/...` with the docs layout and its own sidebar. It has no versions, so a freeze leaves it alone. Its `"root": true` puts it last in the version dropdown. `vercel.json` redirects the old `/docs/gpu-passthrough` addresses.
- **`meta.json`** controls sidebar nav. Keys match directory basenames or `.mdx` filenames (no extension).
- **Versions**: Docs are versioned: `content/docs/(latest)/` holds the current docs at unversioned URLs (`/docs/Installation`; the `(latest)` folder name is not part of the URL), and each `content/docs/vX.Y.Z/` is a frozen older version at `/docs/vX.Y.Z/...`. Each has `"root": true` in its `meta.json`, which makes Fumadocs list it in the version dropdown at the top of the sidebar; the `(latest)` title is the current UmmItOS version. Edit `(latest)` for new content. Freeze a version with `.claude/skills/release/freeze-docs-version.sh vX.Y.Z` (see the `release` skill).
- **Content collections**: `src/content.config.ts` defines the `docs` and `meta` collections over `content/docs/`, and `gpu` and `gpuMeta` over `content/gpu-passthrough/` (Fumadocs Astro loaders). Astro syncs them into the gitignored `.astro/` cache during dev/build; add/rename/delete of MDX needs no extra step.
- **Routing**: There is no catch-all page. Docs pages are served by the managed Fumapress routes configured in `press.config.tsx`; the homepage is `src/pages/index.astro`.
- **Frontmatter**: Fumadocs default schema (`title`, `description`).

## Style rules

The owner chose these. Follow them in every visual change, and ask before you break one.

- **Colour**: a near-black page (`#0d0d16`), panels in the dark tones of the desktop shell's `Theme.qml`, and purple only on small things: icons, links, the selected row, progress. No other colours, no glows, no gradient fills. Take colours from the variables in `src/app.css`, never a new hex value. Exceptions: the `fastfetch` window on the homepage keeps the four colours of the real config, and clips, screenshots and the logo keep theirs.
- **No lines**: no borders or dividers between parts. `--color-fd-border` is transparent, so use a lighter or darker background instead (`bg-fd-card`, `bg-fd-popover`, `bg-fd-secondary`), and alternate rows in tables. Two lines stay because they carry meaning: the timeline of the Changelog and the reading position in "On this page".
- **Window border**: only the windows on the homepage (`.win`) have the coloured border of the active Hyprland window. It is always visible and never turns. Never use it on docs or news pages.
- **Hover**: change the background or text colour only. Never move, lift or scale anything.
- **Fonts**: large titles in EB Garamond, text and docs section headings in Atkinson Hyperlegible Next, code and the `fastfetch` window in JetBrains Mono, as on the desktop. If you change a web font, measure its fallback in `src/fonts.css` again.
- **Code**: Astro and CSS first. Use TypeScript or a React island only when those cannot do the job.
- **Check** a visual change in pictures at desktop and phone width before you commit it.

## Architecture

- **Config**: `astro.config.mjs` registers the Fumapress integration (collections `content/docs` and `content/gpu-passthrough`, `lastModified: true`) and the Tailwind Vite plugin. `press.config.tsx` holds the managed route config: SEO head tags, version-change marks, search and theme provider props, and the preset sitemap/OG overrides.
- **Source**: `src/lib/source.ts` builds the Fumadocs `source` from the Astro content collections. Each section's `baseDir` starts its URLs. The custom OG endpoint and SEO helpers read pages from it.
- **News**: one `.mdx` file per post in `content/news/` (`title`, `description` of 50 to 160 characters, `date`, and `tags` for search engines), served at `/news/<file name>` by `src/pages/news/`. The list, share image and sitemap entry follow from the file. A clip needs `client:visible` and its import in the post, or it does not play. Search covers the docs and the GPU passthrough guide only. `vercel.json` redirects the old `/blog` addresses.
- **Aliases**: `@/` → `src/` (tsconfig `paths`). There is no `@/.source` alias.
- **Components**: Astro layouts/pages plus React islands via `@astrojs/react`. The homepage YouTube player hydrates with `client:load` and its shortcut clips with `client:visible`; switching between them is plain CSS on radio inputs. `video.tsx`, `repo-card.tsx`, `releases.tsx` and `shot.tsx` are used as MDX components through `src/components/mdx.tsx`. The Fumadocs template scaffold (theme-toggle, collapsible, scroll-area, popover, button, toc-thumb, cn/is-active/merge-refs helpers) was deleted as unused.
- **CSS**: Tailwind v4 via the `@tailwindcss/vite` plugin in `astro.config.mjs` (`src/app.css` is the entry; it imports `src/motion.css`, the bars and transitions of the docs, and `src/fonts.css`, system fonts scaled to the web fonts so text stays in place while those load). Write scroll timelines in longhands: the build folds them into the `animation` shorthand, which browsers reject. Fumadocs CSS vars (`bg-fd-background`, `text-fd-foreground`, etc.). No `tailwind.config.*` or PostCSS config.
- **Icons**: `@iconify/react`.
- **Theme**: Dark-only. The homepage layout hardcodes `class="dark"` on `<html>`; docs pages get `defaultTheme: 'dark'` with system theme disabled and the theme switch off in `press.config.tsx`. `src/app.css` sets the Fumadocs colour variables, and `codeTheme` in `astro.config.mjs` colours the code blocks. The window border, opening curve and `fastfetch` groups on the homepage come from `configs/hypr` and `configs/fastfetch` in the UmmItOS repo. The look follows the style rules above.
- **Version badge and build time**: Fetched/computed at build time in the `src/pages/index.astro` frontmatter. The version comes from `src/lib/version.ts` (GitHub `/releases/latest`, falling back to the `(latest)` title and then `v0.7.0`); `Last built` is the build timestamp, in `src/components/SiteFooter.astro`, the footer of the homepage and the news pages. There is no revalidation or Suspense boundary.
- **Search**: Managed static search from the Fumapress preset (`type: 'static'` in `press.config.tsx`). The preset generates one static index at build (`/api/search.json`), which the docs and the homepage both use. It holds the latest docs only: `buildIndex` in `press.config.tsx` leaves the frozen versions out. Vim-style `/` hotkey.
- **SEO and link previews**: `src/lib/seo.ts` holds the site URL, the title and description limits (60 and 160 characters), the search-title overrides and the data for each card. A page's search title and description come from its frontmatter (`description` is rewritten per page; `SEARCH_TITLES` overrides short titles). Docs and homepage cards come from the custom prerendered endpoint `src/pages/og/[...slug].png.ts` (takumi-js; Inter and JetBrains Mono in `src/assets/og/`, with their licences in `NOTICE.md`), drawn from the first clip poster or still on the page; the preset WebP image route is disabled and head tags point at the PNG paths. Frozen versions use a canonical link to the latest page and its image, and are left out of the sitemap (the preset's sitemap entry returns nothing for frozen pages, so the sitemap lists the latest docs only). `robots.txt` is preset-managed with `/api/` disallowed. Check it with `.claude/skills/verify-ummitos-docs/scripts/seo-check.mjs`.
