import { getCollection } from 'astro:content';
import { createElement } from 'react';
import type { APIRoute } from 'astro';
import { render } from 'takumi-js';
import { OgCard, ogFonts } from '@/lib/og-card';
import { newsCard, cardFor, homeCard, isFrozen, latestEquivalent, NEWS_DESCRIPTION, type Card } from '@/lib/seo';
import { source } from '@/lib/source';

export const prerender = true;

// Frozen pages share the latest page's card, as ogImageFor did; unknown slugs are never generated.
export async function getStaticPaths() {
  const paths = [{ params: { slug: 'home' }, props: { card: homeCard() } }];
  for (const page of source.getPages()) {
    const slugs = page.slugs[0] === 'docs' ? page.slugs.slice(1) : page.slugs;
    const target = isFrozen(slugs) ? latestEquivalent(page.slugs) : page;
    paths.push({
      params: { slug: slugs.length ? slugs.join('/') : 'index' },
      props: { card: target ? cardFor(target) : homeCard() },
    });
  }
  paths.push({ params: { slug: 'news' }, props: { card: newsCard('News', NEWS_DESCRIPTION) } });
  for (const { id, data } of await getCollection('news')) {
    paths.push({ params: { slug: `news/${id}` }, props: { card: newsCard(data.title, data.description) } });
  }
  return paths;
}

export const GET: APIRoute = async ({ props }) => {
  const card = props.card as Card;
  const bytes = await render(createElement(OgCard, { card }), {
    width: 1200,
    height: 630,
    format: 'png',
    fonts: ogFonts(),
  });
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/png' } });
};
