import { always, next, now } from '@antithesishq/bombadil';
import { actions, extract, registerCustomAction, weighted } from '@antithesishq/bombadil/browser';
import { clicks, hovers, inputs, navigation, scroll, viewports } from '@antithesishq/bombadil/browser/defaults/actions';

export { noConsoleErrors, noHttpErrorCodes } from '@antithesishq/bombadil/browser/defaults/properties';

const errors = extract((state) => state.errors.uncaughtExceptions.map((e) => `${e.text} ${e.remote_object?.description ?? ''}`.slice(0, 300)));
// The page still comes out right after these, which the properties below check.
const harmless = [
  // Clicks that come faster than the page starts up. React then draws the component afresh.
  // shortcut: a real difference between the built page and the browser gives 418 too, and a pass does not rule that out.
  /Minified React error #(418|424);/,
  // The browser dropped the fade between two pages (new click, resize, hidden tab), not the change of page.
  /Transition was (skipped|aborted)/,
];
/** No error in the page, apart from the harmless ones above. */
export const noUnknownErrors = always(() => errors.current.every((e) => harmless.some((known) => known.test(e))));

// Without `data-open` the dialog is on its way out, which takes 0.3 s.
const search = extract(({ document }) => ({ typing: document.activeElement?.matches('[role="dialog"][data-open] input') ?? false, open: Boolean(document.querySelector('[role="dialog"][data-open] input')), results: Boolean(document.querySelector('[role="dialog"] [role="option"]')) }));
const SLASH = 191;
// Clicks always move on, so now and then the reader stays. Without this hardly any state shows a page that has been here for long.
const stay = registerCustomAction('stay', (_, window) => new Promise((done) => window.setTimeout(done, 2000)));

export const browse = weighted([
  [20, clicks],
  [8, scroll],
  [4, navigation],
  [2, hovers],
  [2, viewports],
  // A phone, upright and on its side. The action above never gets as narrow or as low.
  [1, actions(() => [{ SetViewport: { width: [335, 430], height: [560, 930] } }, { SetViewport: { width: [560, 767], height: [320, 430] } }])],
  [2, inputs],
  // Random text finds nothing, so most of the searches use letters that the docs are full of.
  [6, actions(() => (search.current.typing && !search.current.results ? [{ TypeText: { text: { Regexp: '(in|up|sh|ke|wa)[a-z]{0,2}' } } }] : []))],
  [2, actions(() => [{ PressKey: { code: SLASH } }])],
  [6, actions(() => (search.current.typing ? [{ PressKey: { code: SLASH } }] : []))],
  [2, actions(() => [stay()])],
]);

// What the run sees now, and since when by the page's own clock. This lives as long as the document.
let view = { of: '', since: 0, loading: false };
let raced = false;
const page = extract(({ document, window, lastAction }) => {
  const here = window.location.pathname.replace(/\/$/, '');
  const name = (e: Element | null | undefined) => {
    const copy = e?.cloneNode(true) as Element | undefined;
    copy?.querySelectorAll('[data-latest-change]').forEach((mark) => mark.remove());
    return copy?.textContent?.trim() ?? '';
  };
  const row = [...document.querySelectorAll('#nd-sidebar a')].find((a) => a.getAttribute('href') === here);
  const title = document.querySelector('#nd-page h1');
  const loading = 'loading' in document.documentElement.dataset;
  const fading = Boolean(document.activeViewTransition);
  const of = `${here} ${loading} ${fading} ${window.innerWidth}`;
  const clock = window.performance.now();
  const travelled = lastAction === 'Back' || lastAction === 'Forward';
  // shortcut: Back in the 10 ms after the next page has arrived leaves Astro's router with the address of one page and the text of another. Rare, and the next link puts it right, so the run looks away until then. Drop it when Astro has fixed that.
  const link = typeof lastAction === 'object' && lastAction && 'Click' in lastAction ? lastAction.Click.fingerprint.href : null;
  raced = (raced && !(link?.startsWith('/') && !link.includes('#'))) || (travelled && view.loading);
  // Back and Forward can bring a page from the browser's memory, where its clock went on.
  if (view.of !== of || travelled) view = { of, since: clock, loading };
  return {
    raced,
    rested: clock - view.since,
    loading,
    fading,
    listed: Boolean(row),
    active: [...document.querySelectorAll('#nd-sidebar a[data-active="true"]')].map((a) => a.getAttribute('href')).join() === here,
    title: name(row) === name(title),
    seen: !title || document.defaultView!.getComputedStyle(title).opacity === '1',
  };
});
const width = extract(({ document }) => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
/** No page scrolls sideways, at any width. The picture of a fade also covers the scrollbar, so it counts only when the fade is over. After a resize the sidebar slides for 0.2 s. */
export const pageFitsTheWindow = always(() => page.current.rested < 500 || page.current.fading || width.current[0] <= width.current[1]);

/**
 * Right in every state in which the page has been here for a while. So a violation is a wrong state that was seen, never a gap between two states, which are more than a second apart on a busy computer.
 * A slow computer needs up to 0.8 s, because the address changes before React draws the page.
 */
const settled = (right: () => boolean) => always(() => page.current.raced || page.current.rested < 1500 || page.current.loading || page.current.fading || right());
/** The sidebar marks the page in the address bar, and only that one. */
export const sidebarMarksThisPage = settled(() => !page.current.listed || page.current.active);
/** The title is the one that the sidebar gives this page. */
export const titleIsOfThisPage = settled(() => !page.current.listed || page.current.title);
/** The fade between pages never leaves a page hidden. */
export const pageAppears = settled(() => page.current.seen);

/** The loading bar goes away. The site is on this machine, so no page takes long to arrive. */
export const loadingEnds = always(() => page.current.rested < 1500 || !page.current.loading);

const parts = extract(({ document, window }) => {
  const seen = (e: Element) => e.checkVisibility({ visibilityProperty: true }) && e.getClientRects().length > 0;
  const results = document.querySelector('[role="dialog"]:has([role="option"])') as HTMLElement | null;
  return {
    dialog: [...document.querySelectorAll('[role="dialog"]')].some(seen),
    says: [...document.querySelectorAll('[aria-haspopup="dialog"][aria-expanded="true"]')].some(seen),
    end: results ? results.offsetTop + results.offsetHeight : 0,
    height: window.innerHeight,
    // Only a mouse can hover, so a touch screen has no other way to the controls.
    controls: !window.matchMedia('(hover: none)').matches || [...document.querySelectorAll('[data-clip] button')].every((e) => window.getComputedStyle(e.parentElement!.parentElement!).opacity === '1'),
  };
});
/** A button that says its menu or search is open has one on the page, also after Back. */
export const openIsSeen = always(() => !parts.current.says || parts.current.dialog);
/** The search ends inside the window. The page behind it is locked, so nobody can get to results below. */
export const resultsCanBeReached = always(() => parts.current.end <= parts.current.height);
/** A clip on a touch screen shows its controls. */
export const clipHasControls = settled(() => parts.current.controls);
const pressed = extract(({ lastAction }) => (typeof lastAction === 'object' && lastAction && 'PressKey' in lastAction ? lastAction.PressKey.code : 0));
/** `/` opens the search, and is a letter like any other in it. A page that has just come in closes the search too. */
export const slashIsALetter = always(now(() => search.current.typing).implies(next(() => pressed.current !== SLASH || search.current.open || page.current.rested < 500)));

const clips = extract(({ document }) =>
  [...document.querySelectorAll('.screen')].map((screen) => ({
    chosen: screen.previousElementSibling?.previousElementSibling?.matches(':checked') ?? false,
    shown: screen.getClientRects().length > 0,
  })),
);
/** The homepage shows the clip of the chosen shortcut, and only that one. */
export const oneClipIsShown = always(() => clips.current.length === 0 || (clips.current.filter((c) => c.shown).length === 1 && clips.current.every((c) => c.shown === c.chosen)));

const foreignColours = extract(({ document, window }) => {
  const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const known = new Map<string, boolean>();
  const foreign = (colour: string) => {
    if (!known.has(colour)) {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = colour;
      pen.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
      const top = Math.max(r, g, b);
      const spread = top - Math.min(r, g, b);
      const hue = top === b ? 240 + (60 * (r - g)) / spread : top === r ? (360 + (60 * (g - b)) / spread) % 360 : 120 + (60 * (b - r)) / spread;
      known.set(colour, a > 25 && spread > 24 && (hue < 240 || hue > 285));
    }
    return known.get(colour);
  };
  return [...document.querySelectorAll('body *:not([data-fastfetch] *, svg *, img, video, iframe, script, style)')]
    .filter((e) => {
      const { color, backgroundColor, borderTopColor, borderTopWidth } = window.getComputedStyle(e);
      return foreign(color) || foreign(backgroundColor) || (borderTopWidth !== '0px' && foreign(borderTopColor));
    })
    .map((e) => e.outerHTML.slice(0, 120))
    .slice(0, 5);
});
/** The site is purple. Only the fastfetch window has other colours. */
export const onlyPurple = always(() => foreignColours.current.length === 0);
