// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import press from '@fumapress/astro';
import { inlineCode } from './src/lib/inline-code';

export default defineConfig({
  site: 'https://docs.ummit.dev',
  integrations: [
    press({
      components: './src/components/mdx.tsx',
      collections: { docs: { dir: 'content/docs' } },
      lastModified: true,
      hastPlugins: [inlineCode],
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
