import { getCollection } from 'astro:content';
import { createPress, recommendedPreset } from '@fumapress/astro/config';
import { docsSource } from './src/lib/source';
import { AUTHOR, OG_COMMON, SITE_NAME, isFrozen, latestEquivalent, ogImageFor, searchTitle } from './src/lib/seo';
import { getVersionChanges } from './src/lib/version-changes';
import { markVersionChanges } from './src/lib/version-change-marks';
import { PRODUCTION_GA_LOADER } from './src/lib/analytics';
import { SEARCH_KEYS } from './src/lib/search-keys';
import type { HeadTag, Plugin } from '@fumapress/core';

const FONT_LINKS: HeadTag[] = [
  { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' } },
  { tag: 'link', attrs: { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' } },
  { tag: 'link', attrs: { rel: 'preconnect', href: 'https://fonts.googleapis.com' } },
  {
    tag: 'link',
    attrs: { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
  },
  {
    tag: 'link',
    attrs: {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@200..800&family=EB+Garamond&family=JetBrains+Mono:wght@400..700&display=swap',
    },
  },
  // Inline, because Chrome drops the fade when it styles a page before the stylesheet with this rule is there.
  { tag: 'style', attrs: {}, children: '@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }' },
  {
    // CSS cannot see that Astro is fetching the next page. The swap clears the attribute; the rest are a hash link during a load, and Back to a page that was left while it loaded.
    tag: 'script',
    attrs: {},
    children: `{const {dataset} = document.documentElement, done = () => delete dataset.loading;
document.addEventListener('astro:before-preparation', (e) => { dataset.loading = ''; e.signal.addEventListener('abort', done); });
addEventListener('pageshow', done);}`,
  },
  {
    // Astro keeps the React island of the page when the page changes, and throws away the rest of the body. Five things go wrong then. It has to run before the listener of @fumadocs/astro, so it is in the head.
    // 1. An open menu or search is in the body, but its state and the blur behind it are in the island. So Escape closes them, at the start and once more for one that was opened meanwhile. One that opens in the very moment of the change is not drawn yet, so its state is closed when the new page is there.
    // 2. A link at the foot of the page keeps the focus, and Chromium scrolls the new page down to it.
    // 3. Before React has drawn the island it would show the old title and sidebar mark over the new text, so then the new page brings its own.
    // 4. The phone menu stays open over the next page after a tap on the version that is open already. After another version it stays on purpose.
    // 5. React draws the title a moment after the text. The browser scrolls by the difference, so Back missed the place, each time by more. At the foot of a page that is right, because the page was too short for the place. A second later it scrolls along again, for a phone that is turned.
    tag: 'script',
    attrs: {},
    children: `{const version = ({ pathname }) => /^(v[0-9]|gpu-passthrough$)/.exec(pathname.split('/')[2])?.input;
const close = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
document.addEventListener('astro:before-preparation', close);
document.addEventListener('astro:before-swap', ({ from, to }) => {
  close();
  if (version(from) === version(to)) document.querySelector('#nd-sidebar-mobile[data-state="open"] button[aria-label="Close Sidebar"]')?.click();
  if (document.activeElement?.closest('#nd-page')) document.activeElement.blur();
  const page = document.querySelector('#nd-docs-layout');
  if (page && !Object.keys(page).some((key) => key.startsWith('__react'))) page.closest('astro-island')?.removeAttribute('data-astro-transition-persist');
});
document.addEventListener('astro:page-load', () => { if (!document.querySelector('[role="dialog"]')) close(); });
document.addEventListener('astro:after-swap', () => {
  const { style } = document.documentElement;
  if (scrollY < Math.floor(history.state?.scrollY ?? 0)) return;
  style.overflowAnchor = 'none';
  setTimeout(() => { style.overflowAnchor = ''; }, 1000);
});}`,
  },
  { tag: 'script', attrs: {}, children: SEARCH_KEYS },
  { tag: 'script', attrs: {}, children: PRODUCTION_GA_LOADER },
];

// Managed slugs carry the `docs` base; the seo helpers expect slugs without it.
const seoSlugs = (slugs: readonly string[]) => (slugs[0] === 'docs' ? slugs.slice(1) : slugs);

// Components are indexed as their source. Search shows that as it is, so keep the caption of a clip and the text of a callout.
const plainContent = <T extends { content: string }>(item: T): T => ({
  ...item,
  content: item.content.replace(/^<\w+(?:.*? caption="([^"]*)")?[^>]*>(?:([^]*)<\/\w+>)?$/, '$1$2'),
});

function DocsFooter({ githubUrl }: { githubUrl?: string }) {
  return (
    <footer className="mt-6 border-t border-fd-border/60 pt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      {githubUrl && (
        <a
          href={githubUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex items-center gap-2 py-1.5 text-sm font-medium text-fd-muted-foreground hover:text-fd-foreground transition-colors"
        >
          Found an issue? Edit this page
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={16}
            height={16}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="w-3.5 h-3.5 opacity-80"
          >
            <path d="M15 3h6v6" />
            <path d="M10 14 21 3" />
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
          </svg>
        </a>
      )}
      <div className="flex items-center gap-2.5 text-xs text-fd-muted-foreground">
        <a href="https://github.com/UmmItOS" target="_blank" rel="noopener noreferrer" className="py-1.5 hover:text-fd-foreground transition-colors">
          GitHub
        </a>
        <span className="h-1 w-1 rounded-full bg-fd-muted-foreground/40" />
        <a
          href="https://github.com/UmmItOS/UmmItOS/blob/main/LICENSE"
          target="_blank"
          rel="noopener noreferrer"
          className="py-1.5 hover:text-fd-foreground transition-colors"
        >
          AGPL-3.0
        </a>
        <span className="h-1 w-1 rounded-full bg-fd-muted-foreground/40" />
        <span>
          © {new Date().getFullYear()}{' '}
          <a href={AUTHOR.url} target="_blank" rel="noopener noreferrer me" className="py-1.5 hover:text-fd-foreground transition-colors">
            {AUTHOR.name}
          </a>
        </span>
      </div>
    </footer>
  );
}

const docsFooterPlugin = {
  name: 'site:docs-footer',
  async slots(env: { page?: unknown }) {
    if (!env.page) return;
    const data = await this.getPageData(env.page as never);
    return [
      {
        name: 'site:docs-footer',
        region: 'footer',
        component: DocsFooter,
        props: { githubUrl: data.githubUrl },
      },
    ];
  },
} as Plugin<any, any>;

export const app = createPress(docsSource).plugins(docsFooterPlugin);

export default app.config({
  preset: recommendedPreset({
    ogImage: false,
    search: {
      // Every older version repeats the same pages, so with them in, one page is listed again and again without its version.
      async buildIndex(page) {
        const index = { id: page.url, url: page.url };
        if (isFrozen(seoSlugs(page.slugs))) return { ...index, title: '', structuredData: { headings: [], contents: [] } };
        const { title, description } = await this.getPageData(page);
        const { headings = [], contents = [] } = (await this.getPageStructuredData(page)) ?? {};
        return { ...index, title, description, structuredData: { headings, contents: contents.map(plainContent).filter((c) => c.content) } };
      },
    },
    robots: { rules: [{ userAgent: '*', allow: '/', disallow: '/api/' }] },
    sitemap: {
      async getEntry(page) {
        if (isFrozen(seoSlugs(page.slugs))) return undefined;
        const [lastmod, alternates] = await Promise.all([
          this.getPageLastModified(page),
          this.getPageAlternates(page),
        ]);
        return { loc: this.absoluteUrl(page.url), lastmod, priority: 0.8, alternates };
      },
      async additionalEntries() {
        return (await getCollection('news')).map(({ id, data }) => ({ loc: this.absoluteUrl(`/news/${id}`), lastmod: data.date }));
      },
    },
  }),
  site: {
    name: 'UmmItOS Docs',
    git: { user: 'UmmItOS', repo: 'website', branch: 'master' },
  },
  head({ page }) {
    if (!page) return [...FONT_LINKS, { tag: 'title', children: `Page not found | ${SITE_NAME}` }];
    const slugs = seoSlugs(page.slugs);
    const title = searchTitle(page as unknown as Parameters<typeof searchTitle>[0]);
    const shared = `${title} | ${SITE_NAME}`;
    // The seo source double-prefixes its urls with the docs base.
    const equivalent = latestEquivalent(slugs);
    const targetUrl = equivalent ? equivalent.url.replace(/^\/docs\/docs(?=\/|$)/, '/docs') : page.url;
    const canonical = this.absoluteUrl(targetUrl);
    const image = this.absoluteUrl(ogImageFor(page as unknown as Parameters<typeof ogImageFor>[0]));
    return [
      { tag: 'link', attrs: { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' } },
      { tag: 'link', attrs: { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' } },
      { tag: 'title', children: shared },
      { tag: 'meta', attrs: { property: 'og:title', content: shared } },
      { tag: 'meta', attrs: { name: 'twitter:title', content: shared } },
      { tag: 'link', attrs: { rel: 'canonical', href: canonical } },
      { tag: 'meta', attrs: { property: 'og:url', content: canonical } },
      { tag: 'meta', attrs: { property: 'og:image', content: image } },
      { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
      { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
      { tag: 'meta', attrs: { property: 'og:locale', content: OG_COMMON.locale } },
      { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
      { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
    ];
  },
  ui: {
    renderPage(props) {
      if (!('page' in props) || !props.page) return props.renderDefault();
      return props.renderDefault({
        layoutProps: { tree: markVersionChanges(props.layoutProps.tree, getVersionChanges()) },
      });
    },
    providerProps: {
      // One theme, so there is no change to hide. The style that would hide it is gone after a change of page, and removing it then throws.
      theme: { forcedTheme: 'dark', defaultTheme: 'dark', enableSystem: false, disableTransitionOnChange: false },
      search: {
        options: { type: 'static' },
        hotKey: [
          {
            // Inline svg: an Icon component would serialize to an empty slot span.
            display: (
              <span className="inline-flex items-center gap-0.5 h-6">
                <svg xmlns="http://www.w3.org/2000/svg" width={10} height={10} viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M0 .786C0 .352.336 0 .75 0h5.805c.414 0 .75.352.75.786V3.93c0 .425-.322.772-.724.786v1.38l1.977-1.863A.8.8 0 0 1 8.5 3.93V.786C8.5.352 8.836 0 9.25 0h6c.414 0 .75.352.75.786V3.93a.8.8 0 0 1-.24.576L4.167 15.79a.73.73 0 0 1-.51.21h-1.45a.73.73 0 0 1-.415-.132l-.725-.506a.8.8 0 0 1-.334-.654V4.716C.327 4.706 0 4.358 0 3.93zm1.5 2.358c.406.01.733.358.733.786v10.357l.202.141h.927L14.5 3.588V1.571H10v1.572c.31 0 .589.2.7.505a.81.81 0 0 1-.198.865l-4.17 3.93a.72.72 0 0 1-.807.134a.79.79 0 0 1-.444-.718V3.93c0-.425.322-.771.724-.786V1.572H1.5z"
                  />
                </svg>
              </span>
            ),
            key: '/', // Vim-style search hotkey
          },
        ],
      },
    },
    layoutProps: {
      nav: {
        title: (
          <>
            <img src="/ummitos-logo.webp" width={30} height={31} alt="" />
            UmmItOS
          </>
        ),
      },
      themeSwitch: { enabled: false },
      links: [],
    },
  },
});
