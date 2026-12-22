import type { FumadocsOptions } from '@fumadocs/astro';

/** The keys of a shortcut such as `Super + T`, or of a single lowercase letter, which is always a key in these docs. */
export function shortcutKeys(code: string): string[] | undefined {
  if (/^(Super|Alt|Ctrl|Shift|Right Alt|Print|Escape)( ?\+ ?\S.*)?$|^[a-z]$/.test(code)) return code.split(/ ?\+ ?(?=\S)/);
}

/** Short enough to stay on one line on a phone. */
export const isShort = (code: string) => code.length <= 36;

/** Draws shortcuts as keycaps and keeps short commands on one line. Runs at build time, so pages stay plain HTML. */
export const inlineCode: NonNullable<FumadocsOptions['hastPlugins']>[number] = {
  name: 'site:inline-code',
  element: {
    filter: ['code'],
    visit(node, ctx) {
      const parent = ctx.parent(node);
      if (parent?.type === 'element' && parent.tagName === 'pre') return;
      const code = ctx.textContent(node);
      const keys = shortcutKeys(code);
      if (keys) {
        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'kbd',
          properties: { className: ['keys'] },
          children: keys.flatMap((key, i) => [
            ...(i ? [{ type: 'text' as const, value: ' + ' }] : []),
            { type: 'element' as const, tagName: 'kbd', properties: {}, children: [{ type: 'text' as const, value: key }] },
          ]),
        });
      } else if (isShort(code)) ctx.setProperty(node, 'className', ['whitespace-nowrap']);
    },
  },
};
