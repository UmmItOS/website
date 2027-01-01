import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { metaLoader, pageLoader } from '@fumadocs/astro/loaders';

export const collections = {
  docs: defineCollection({ loader: pageLoader() }),
  meta: defineCollection({ loader: metaLoader() }),
  gpu: defineCollection({ loader: pageLoader('gpu-passthrough') }),
  gpuMeta: defineCollection({ loader: metaLoader('gpu-passthrough') }),
  news: defineCollection({
    loader: glob({ base: './content/news', pattern: '*.mdx' }),
    schema: z.object({ title: z.string(), description: z.string(), date: z.date(), tags: z.array(z.string()).default([]) }),
  }),
};
