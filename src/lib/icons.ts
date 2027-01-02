import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Chromium keeps a favicon by its URL and does not ask again, whatever Cache-Control says, so the URL changes with the file.
export const ICON_LINKS = (
  [
    ['image/svg+xml', 'favicon.svg'],
    ['image/x-icon', 'favicon.ico'],
  ] as const
).map(([type, file]) => {
  const hash = createHash('sha256').update(readFileSync(join(process.cwd(), 'public', file))).digest('hex').slice(0, 8);
  return { rel: 'icon', type, href: `/${file}?v=${hash}` };
});
