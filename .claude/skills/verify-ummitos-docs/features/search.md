# Search

The site has a search dialog, opened from the navbar search button or by pressing `/`. Typing shows matching pages, and `Escape` closes it.

## Sub-features

- `search-hotkey` opens the dialog with `/` and closes it with `Escape`. **Passes.** Only `/` opens it: Ctrl+K does not (the layout replaces the default hotkeys). `/` is a toggle: pressing it with the dialog open closes it, so a query cannot contain `/`.
- `search-match` shows results for a typed query such as `install`. **Passes.**
- `search-open-result` opens a result. **Passes.**
- `search-empty` shows "No results found" for a query with no match. **Passes.**

## How to get to it (user POV)

- Choose the search button in the navbar of any page.
- Press `/` anywhere.

## Driving it with drive.mjs

Preconditions:

- `$S/doctor.sh` reports `DOCTOR: OK`.

- **Hotkey.** Run `goto|/docs`, `waitfor|#nd-sidebar|8000`, `press|/`, `waitfor|input[role="combobox"][aria-label="Search"]|3000`, `shot|open`, `press|Escape`, `sleep|1000` (the dialog fades out; asserting at once finds it still there), `assert-count|input[role="combobox"][aria-label="Search"]|==|0`.
- **Matching.** Run `goto|/docs`, `click|button[data-search-full]`, `waitfor|input[role="combobox"][aria-label="Search"]|3000`, `type|install`, `sleep|1500`, `assert-count|#fd-search-list [role="option"]|>=|1`, then `shot|results`. On build `9d971f2+dirty` the query `install` returns 60 rows, which is the cap (60 rows in all, at most 8 per page), led by the Installation page. No page is listed twice. Assert at least one and at most 60, not an exact number.
- **Open a result.** Use a precise query, because a broad word ranks the Getting Started page first (`install` ends at `/docs`, and that moves with the content). Run `goto|/docs`, `click|button[data-search-full]`, `waitfor|input[role="combobox"][aria-label="Search"]|3000`, `type|Prerequisites`, `sleep|1500`, `press|Enter` (the first option is active, and reads `Install` then `Prerequisites`), `assert-url|/docs/Prerequisites` and `assert-text|h1|Prerequisites`.
- **Empty.** As above with `type|zzqxjvw`, then `assert-count|#fd-search-list [role="option"]|==|0` and `assert-text|#fd-search-list|No results found`.

- **Ctrl+K.** Run `goto|/docs`, `waitfor|#nd-sidebar|8000`, `assert-js|(window.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true})),true)`, `sleep|800`, `assert-count|input[role="combobox"]|==|0`. `press` takes only `/`, `Escape`, `Enter` or one character, so a `press|Control+k` step proves nothing.

Recorded runs: all of the above passed on build `9d971f2+dirty` (run `20261220T084302Z`), with evidence in `.verify/evidence/<run-id>/`. `/` as a toggle was driven (`press|/` with the dialog open leaves no combobox).

## Gotchas

- **Static index.** Search is the managed static search (`type: 'static'` in `press.config.tsx`), so the client downloads the whole preset-generated index from `/api/search.json`. A near-empty `/api/search.json` means this regressed; the healthy index is about 0.6 MB (621 KB on 2026-12-22). About 5 MB means the frozen versions are back in it. The homepage loads the same file.
- Search holds the latest docs only (`buildIndex` in `press.config.tsx`). On a frozen page it also finds, and opens, latest pages. A clip or a picture is found by its caption, and no result may show component source such as `<Video mp4=...`.
- The homepage has two search buttons, a desktop one and a mobile one (`md:hidden`). Below 768px, `click|button[data-search-full]` hits the hidden first one and fails.
- Fetching `/api/search.json` is not a search proof. Always type into the dialog.
- The dialog input is created on open, so `waitfor` it after the click or key press.
