// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import press from '@fumapress/astro';
import { inlineCode } from './src/lib/inline-code';

// Code blocks in the colours of the desktop shell, see `src/app.css`.
/** @type {import('shiki').ThemeRegistration} */
const codeTheme = {
  name: 'ummitos',
  type: 'dark',
  fg: '#e8e8f0',
  bg: '#141423',
  settings: [
    { scope: ['comment', 'keyword.operator'], settings: { foreground: '#ffffffb3' } },
    { scope: ['string', 'constant', 'variable.language'], settings: { foreground: '#c9a5fe' } },
    { scope: ['entity.name', 'support.function', 'storage', 'keyword.control'], settings: { foreground: '#ac7af5' } },
  ],
};

export default defineConfig({
  site: 'https://docs.ummit.dev',
  redirects: { '/gpu-passthrough': '/gpu-passthrough/intro' },
  integrations: [
    press({
      components: './src/components/mdx.tsx',
      collections: { docs: { dir: 'content/docs' }, 'gpu-passthrough': { dir: 'content/gpu-passthrough' } },
      lastModified: true,
      hastPlugins: [inlineCode],
      rehypeCodeOptions: { themes: { light: codeTheme, dark: codeTheme } },
    }),
  ],
  // The news. The docs take the theme from `press` above.
  markdown: { shikiConfig: { theme: codeTheme } },
  vite: {
    plugins: [tailwindcss()],
  },
});
