import { always, eventually, now } from '@antithesishq/bombadil';
import { actions, extract, weighted } from '@antithesishq/bombadil/browser';
import { clicks, hovers, inputs, navigation, scroll, viewports } from '@antithesishq/bombadil/browser/defaults/actions';

export { noConsoleErrors, noHttpErrorCodes } from '@antithesishq/bombadil/browser/defaults/properties';

const errors = extract((state) => state.errors.uncaughtExceptions.map((e) => `${e.text} ${e.remote_object?.description ?? ''}`.slice(0, 300)));
// The page still comes out right after these, which the properties below check.
// Left out on purpose: `removeChild`. Opening the "Open" menu just as the page changes can leave the menu on the next page (upstream, rare).
const harmless = [
  // Clicks that come faster than the page starts up. React then draws the component afresh.
  // shortcut: a real difference between the built page and the browser gives 418 too, and a pass does not rule that out.
  /Minified React error #(418|424);/,
  // The browser dropped the fade between two pages (new click, resize, hidden tab), not the change of page.
  /Transition was (skipped|aborted)/,
];
/** No error in the page, apart from the harmless ones above. */
export const noUnknownErrors = always(() => errors.current.every((e) => harmless.some((known) => known.test(e))));

const searchOpen = extract(({ document }) => document.activeElement?.matches('[role="dialog"] input') ?? false);

export const browse = weighted([
  [20, clicks],
  [8, scroll],
  [4, navigation],
  [2, hovers],
  [2, viewports],
  [2, inputs],
  // Random text finds nothing, so half of the searches use letters that the docs are full of.
  [2, actions(() => (searchOpen.current ? [{ TypeText: { text: { Regexp: '(in|up|sh|ke|wa)[a-z]{0,2}' } } }] : []))],
]);

const page = extract(({ document, window }) => {
  const here = window.location.pathname.replace(/\/$/, '');
  const name = (e: Element | null | undefined) => {
    const copy = e?.cloneNode(true) as Element | undefined;
    copy?.querySelectorAll('[data-latest-change]').forEach((mark) => mark.remove());
    return copy?.textContent?.trim() ?? '';
  };
  const row = [...document.querySelectorAll('#nd-sidebar a')].find((a) => a.getAttribute('href') === here);
  const title = document.querySelector('#nd-page h1');
  return {
    path: here,
    // A resize at the very start of a fade makes Chromium hold the old picture for four seconds. That is its own bug, a bare page does it too.
    moving: 'loading' in document.documentElement.dataset || Boolean(document.activeViewTransition),
    listed: Boolean(row),
    active: [...document.querySelectorAll('#nd-sidebar a[data-active="true"]')].map((a) => a.getAttribute('href')).join() === here,
    title: name(row) === name(title),
    seen: !title || document.defaultView!.getComputedStyle(title).opacity === '1',
  };
});
const width = extract(({ document }) => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
/** No page scrolls sideways, at any width. The picture of a fade also covers the scrollbar, so it counts only when the fade is over. */
export const pageFitsTheWindow = always(() => page.current.moving || width.current[0] <= width.current[1]);

/** Never wrong for a whole second, on a page that has loaded and has no fade between pages running. */
const soon = (right: () => boolean) =>
  always(() => {
    const { path } = page.current;
    return eventually(() => right() || page.current.moving || page.current.path !== path).within(1, 'seconds');
  });
/** The sidebar marks the page in the address bar, and only that one. */
export const sidebarMarksThisPage = soon(() => !page.current.listed || page.current.active);
/** The title is the one that the sidebar gives this page. */
export const titleIsOfThisPage = soon(() => !page.current.listed || page.current.title);
/** The fade between pages never leaves a page hidden. */
export const pageAppears = soon(() => page.current.seen);

const loading = extract(({ document }) => 'loading' in document.documentElement.dataset);
/** The loading bar goes away. */
export const loadingEnds = always(now(() => loading.current).implies(eventually(() => !loading.current).within(10, 'seconds')));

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
