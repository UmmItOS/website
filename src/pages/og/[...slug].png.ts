import { getCollection } from 'astro:content';
import { createElement } from 'react';
import type { APIRoute } from 'astro';
import { render } from 'takumi-js';
import { OgCard, ogFonts } from '@/lib/og-card';
import { blogCard, cardFor, homeCard, isFrozen, latestEquivalent, BLOG_DESCRIPTION, type Card } from '@/lib/seo';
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
  paths.push({ params: { slug: 'blog' }, props: { card: blogCard('Blog', BLOG_DESCRIPTION) } });
  for (const { id, data } of await getCollection('blog')) {
    paths.push({ params: { slug: `blog/${id}` }, props: { card: blogCard(data.title, data.description) } });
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
