# Homepage

The homepage looks like the UmmItOS desktop: a hero over the Harbour wallpaper with the current release version and "Since 2023", shortcut keys that switch the clip in the window beside it, a `fastfetch` readout of what ships, the one-command install, an installer window that runs through its steps as the reader scrolls, a lazy-loaded demo video, and a clear path into the docs. The footer shows when the site was last built.

## Sub-features

- `home-hero` shows the headline "Built for power users" and "Since 2023".
- `home-version` shows the latest GitHub release in the hero, linked to the release.
- `home-shortcuts` shows one clip at a time in the hero window. A key (`Alt W`, `Super T`, `Super Return`, `Alt Tab`, `Super L`) or the arrow keys choose it, the chosen clip plays and the others stop and download nothing.
- `home-built` shows a "Last built" timestamp in the footer.
- `home-align` keeps the header search button, the hero and the footer on the same left and right edges, including on windows wider than the 1400px column.
- `home-install` shows the one-command install using the `HEAD/setup.sh` URL, with a Copy button.
- `home-installer` shows the installer's checklist, then its six steps, then the results, as the window scrolls by. With reduced motion the checklist stays.
- `home-video` shows a poster with a play button, and loads the YouTube player only after a click.
- `home-docs-cta` opens the install page from the `Install UmmItOS` button, the only button in the hero.
- `home-links` links to the docs from the hero (`Install UmmItOS`), the install section, and the rows under "Explore the documentation" (`/docs/Installation`, `/docs/configuration`, `/docs/configuration/keybindings`, `/docs/Packages`). The footer lists more docs pages. Nothing links to `/docs` itself.

## How to get to it (user POV)

- Open `/`.
- Choose the `UmmItOS` logo in the navigation from any page.

## Driving it with drive.mjs

Preconditions:

- `$S/doctor.sh` reports `DOCTOR: OK` and `api.github.com reachable`.
- `latest=$(gh api repos/UmmItOS/UmmItOS/releases/latest --jq .tag_name)` has been run, for the second view of the version.

- **Open the page.** Open `/`. Run `goto|/` then `waitfor|h1|8000`. The hero renders.
- **Read the hero.** Run `assert-text|h1|Built for power users` and `assert-text|main|Since 2023`. The headline and the year are present.
- **Read the version.** Run `"assert-text|main a[href$='/releases/latest']|$latest"`. The link shows the same tag as the independent `gh api` read.
- **Switch the clip.** With `V` as in the journey below (the clips that are on screen, each with whether it plays), run `sleep|1500` then `assert-js|$V === "/ummitos-wallpaper-carousel.webm true"`. Run `click|label[for="lock"]`, `sleep|1500`, and `assert-js|$V === "/ummitos-lock.webm true"`. Only the chosen clip is visible, and it plays.
- **Read the build time.** Run `assert-text|footer|Last built`.
- **Check the alignment.** Run `viewport|2560|900`, then the `assert-js` with `E` as in the journey below. The search button, the hero and the footer content end at the same x. The page has two `button[data-search-full]`: the desktop one (`md:inline-flex`) and a mobile one (`md:hidden`). Below 768px, `click|button[data-search-full]` hits the hidden first one and fails.
- **Read the install command.** Run `assert-text|main code|UmmItOS/HEAD/setup.sh` and `assert-js|document.querySelector('button[value^="bash"]').value === document.querySelector('main code').textContent`. The Copy button holds the command that is shown.
- **Watch the installer.** Run `assert-js|getComputedStyle(document.querySelector('.tui')).getPropertyValue('--step') === '0'` at the top of the page, then scroll `.tui` to the top edge and assert that `--step` is above 0. The window follows the scroll.
- **Check the video before play.** Run `assert-count|button[aria-label="Play UmmItOS Demo"]|==|1` and `assert-count|iframe[src^="https://www.youtube.com/embed/"]|==|0`. A play button is shown and no player is loaded yet.
- **Play the video.** Run `click|button[aria-label="Play UmmItOS Demo"]`, `waitfor|iframe[src^="https://www.youtube.com/embed/"]|5000`, then `shot|video-loaded`. The player iframe replaces the poster.
- **Read the links.** Run `count|a[href="/docs"]` and so on: `/docs` never, `/docs/Installation` four times, and two each of `/docs/configuration`, `/docs/configuration/keybindings` and `/docs/Packages` (2026-12-23).
- **Enter the docs.** Run `goto|/`, `click|a[href="/docs/Installation"]`, `assert-url|/docs/Installation`, `waitfor|#nd-sidebar|8000`, then `shot|after-cta`. The reader lands in the docs shell.

The whole journey, as it was run:

```sh
latest=$(gh api repos/UmmItOS/UmmItOS/releases/latest --jq .tag_name)
V='[...document.querySelectorAll(".screen")].filter((s) => s.getClientRects().length).map((s) => s.querySelector("source").getAttribute("src") + " " + !s.querySelector("video").paused).join()'
E='(() => { const end = (e) => e.getBoundingClientRect().right - parseFloat(getComputedStyle(e).paddingRight), x = end(document.querySelector("footer > div")), b = [...document.querySelectorAll("button[data-search-full]")].find((n) => n.getClientRects().length); return Math.abs(end(document.querySelector("main > section > .col")) - x) < 1 && Math.abs(b.getBoundingClientRect().right - x) < 1; })()'
$S/drive.mjs home-hero \
  'goto|/' \
  'waitfor|h1|8000' \
  'assert-text|h1|Built for power users' \
  'assert-text|main|Since 2023' \
  "assert-text|main a[href$='/releases/latest']|$latest" \
  'sleep|1500' \
  "assert-js|$V === '/ummitos-wallpaper-carousel.webm true'" \
  'click|label[for="lock"]' \
  'sleep|1500' \
  "assert-js|$V === '/ummitos-lock.webm true'" \
  'shot|lock-clip' \
  'assert-text|footer|Last built' \
  'viewport|2560|900' \
  "assert-js|$E" \
  'viewport|1500|1000' \
  'assert-text|main code|UmmItOS/HEAD/setup.sh' \
  'assert-js|document.querySelector(`button[value^="bash"]`).value === document.querySelector("main code").textContent' \
  'assert-count|button[aria-label="Play UmmItOS Demo"]|==|1' \
  'assert-count|iframe[src^="https://www.youtube.com/embed/"]|==|0' \
  'click|button[aria-label="Play UmmItOS Demo"]' \
  'waitfor|iframe[src^="https://www.youtube.com/embed/"]|5000' \
  'shot|video-loaded' \
  'goto|/' \
  'click|a[href="/docs/Installation"]' \
  'assert-url|/docs/Installation' \
  'waitfor|#nd-sidebar|8000' \
  'shot|after-cta'
```

Format of the timestamp: `assert-js|/Last built \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC/.test(document.querySelector("footer").textContent)`.

## Gotchas

- The hero clips have their own play buttons (`Play clip`, `Pause clip`), so `button[aria-label^="Play"]` matches several. Use the full label of the YouTube button.
- `click` calls `element.click()`, which is not a user gesture, so the browser refuses the clipboard and the Copy button does not change to `Copied`. Send a real mouse event over CDP to drive it.
- A clip plays only while its tab is in front. With several tabs open in one headless browser, the ones behind look stopped.
- Before a clip plays, its bar reads `0:00 / 0:00`. The homepage passes `preload="none"` so the hidden clips cost nothing, and the length is not known yet. On docs pages that readout is a defect (see [Embedded media](./embedded-media.md)).
- The version also appears in the `fastfetch` readout. The `releases/latest` link targets the hero only.
- The version is fetched at build time in the homepage frontmatter (`src/lib/version.ts` via `src/pages/index.astro`) from GitHub's `/releases/latest`, so it stays at what the build fetched until the next build; production likewise only refreshes on rebuild and deploy. In this isolated build it stays until `launch.sh --rebuild`. A mismatch is stale data first, not a bug.
- When the GitHub request fails or is rate limited, `version.ts` falls back to the `(latest)` title in `content/docs/(latest)/meta.json` (`v1.14.0` on 2026-12-20), and only if that cannot be read to `v0.7.0`. So the `$latest` assertion can pass on the docs version even when the lookup failed, and it cannot tell the two apart whenever GitHub's latest tag equals the docs title. A `v0.7.0` there means both failed. The fallback is not driven.
- `Last built` is the time of the isolated build, fixed in the footer's frontmatter when the build runs (`src/components/SiteFooter.astro`), and it is not production's time.
- The video thumbnail comes from `img.youtube.com`. Offline, the poster is empty but the play button and iframe logic still work.
- Astro's dev toolbar shows only in development; this skill runs the production build.
