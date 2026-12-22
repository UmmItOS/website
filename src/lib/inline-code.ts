import type { FumadocsOptions } from '@fumadocs/astro';

/** The keys of a shortcut such as `Super + T`, or of a single letter or digit, which is always a key in these docs. */
export function shortcutKeys(code: string): string[] | undefined {
  if (/^(Super|Alt|Ctrl|Shift|Right Alt|Print|Escape|Brightness Up|Brightness Down|Volume Up|Volume Down|Mute|Play\/Pause|Next Track|Previous Track)( ?\+ ?\S.*)?$|^[A-Za-z0-9]$/.test(code)) return code.split(/ ?\+ ?(?=\S)/);
}

/** Short enough to stay on one line on a phone. */
const isShort = (code: string) => code.length <= 36;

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
          properties: { className: ['keys', code.length <= 14 ? 'whitespace-nowrap' : 'md:whitespace-nowrap'] },
          children: keys.flatMap((key, i) => [
            ...(i ? [{ type: 'text' as const, value: ' + ' }] : []),
            { type: 'element' as const, tagName: 'kbd', properties: {}, children: [{ type: 'text' as const, value: key }] },
          ]),
        });
      } else if (isShort(code)) ctx.setProperty(node, 'className', ['whitespace-nowrap']);
      // A long path may break after a slash.
      else if (code.includes('/')) {
        ctx.replaceNode(node, {
          type: 'element',
          tagName: 'code',
          properties: {},
          children: code.split(/(?<=\/)/).flatMap((part, i) => [
            ...(i ? [{ type: 'element' as const, tagName: 'wbr', properties: {}, children: [] }] : []),
            { type: 'text' as const, value: part },
          ]),
        });
      }
    },
  },
};
