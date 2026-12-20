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
- **Matching.** Run `goto|/docs`, `click|button[data-search-full]`, `waitfor|input[role="combobox"][aria-label="Search"]|3000`, `type|install`, `sleep|1500`, `assert-count|#fd-search-list [role="option"]|>=|1`, then `shot|results`. On build `9d971f2+dirty` the query `install` returns 60 rows, which is the cap (60 rows in all, at most 8 per page), led by the Getting Started page and its sections. A breadcrumb carries the section only (`Install`), no version. Nothing in the code orders results by version or by title, so assert at least one and at most 60.
- **Open a result.** Use a precise query, because a broad word ranks the Getting Started page first (`install` ends at `/docs`, and that moves with the content). Run `goto|/docs`, `click|button[data-search-full]`, `waitfor|input[role="combobox"][aria-label="Search"]|3000`, `type|Prerequisites`, `sleep|1500`, `press|Enter` (the first option is active, and reads `Install` then `Prerequisites`), `assert-url|/docs/Prerequisites` and `assert-text|h1|Prerequisites`.
- **Empty.** As above with `type|zzqxjvw`, then `assert-count|#fd-search-list [role="option"]|==|0` and `assert-text|#fd-search-list|No results found`.

- **Ctrl+K.** Run `goto|/docs`, `waitfor|#nd-sidebar|8000`, `assert-js|(window.dispatchEvent(new KeyboardEvent("keydown",{key:"k",ctrlKey:true,bubbles:true})),true)`, `sleep|800`, `assert-count|input[role="combobox"]|==|0`. `press` takes only `/`, `Escape`, `Enter` or one character, so a `press|Control+k` step proves nothing.

Recorded runs: all of the above passed on build `9d971f2+dirty` (run `20261220T084302Z`), with evidence in `.verify/evidence/<run-id>/`. `/` as a toggle was driven (`press|/` with the dialog open leaves no combobox).

## Gotchas

- **Static index.** Search is the managed static search (`type: 'static'` in `press.config.tsx`), so the client downloads the whole preset-generated index from `/api/search.json`. A near-empty `/api/search.json` means this regressed; the healthy index is about 5 MB (5.0 MB on 2026-12-20, and it grows with every frozen version).
- Results include frozen versions too, so `install` also matches v1.5.0 pages. Nothing ranks the current version first (latest and frozen pages have the same titles), so do not assert which one comes first.
- The homepage has two search buttons, a desktop one and a mobile one (`md:hidden`). Below 768px, `click|button[data-search-full]` hits the hidden first one and fails.
- Fetching `/api/search.json` is not a search proof. Always type into the dialog.
- The dialog input is created on open, so `waitfor` it after the click or key press.
