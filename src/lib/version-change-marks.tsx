import type { Folder, Item, Node, Root } from 'fumadocs-core/page-tree';
import { Fragment, type ReactNode } from 'react';
import type { ChangeStatus, VersionChanges } from '@/lib/version-changes';

const STATUS = {
  updated: { label: 'Updated', rank: 1, dot: 'bg-violet-400' },
  added: { label: 'Added', rank: 2, dot: 'bg-emerald-400' },
  removed: { label: 'Removed', rank: 3, dot: 'bg-rose-400' },
} satisfies Record<ChangeStatus, { label: string; rank: number; dot: string }>;

type Mark = ChangeStatus | undefined;
type Marked<T> = [node: T, mark: Mark];

const worst = (a: Mark, b: Mark): Mark => (!a || (b && STATUS[b].rank > STATUS[a].rank) ? b : a);

// The breadcrumb, page footer and mobile TOC header also print tree names, so marks show only in the sidebars.
function withDot(name: ReactNode, status: ChangeStatus, kind: 'latest-change' | 'latest-change-dot'): ReactNode {
  const { label, dot } = STATUS[status];
  return (
    <Fragment key={kind}>
      {name}
      <span
        {...{ [`data-${kind}`]: status }}
        title={`${label} in this version`}
        className={`hidden size-1.5 shrink-0 rounded-full in-[#nd-sidebar]:inline-block in-[#nd-sidebar-mobile]:inline-block ${dot}`}
      >
        <span className="sr-only">{label}</span>
      </span>
    </Fragment>
  );
}

// Item urls carry their version, so one lookup marks every root against its own previous version.
export function markVersionChanges(tree: Root, versions: VersionChanges[]): Root {
  const changes = versions.flatMap(({ version, changes }) => changes.map((c) => ({ version, ...c })));
  const byUrl = new Map(changes.flatMap((c) => (c.currentUrl ? [[c.currentUrl, c.status] as const] : [])));
  // A removed page has no row left, so the folders it lived in carry the mark, keyed like `$ref.folder`.
  const removedFolders = new Set(
    changes
      .filter((c) => c.status === 'removed')
      .flatMap((c) => c.relativePath.split('/').slice(0, -1).map((_, i, dirs) => `${c.version}/${dirs.slice(0, i + 1).join('/')}`)),
  );

  function markItem(item: Item): Marked<Item> {
    const status = byUrl.get(item.url);
    return status ? [{ ...item, name: withDot(item.name, status, 'latest-change') }, status] : [item, undefined];
  }

  function markFolder(folder: Folder): Marked<Folder> {
    const [index, indexMark] = folder.index ? markItem(folder.index) : [undefined, undefined];
    const [children, childMark] = markList(folder.children);
    const ownMark = folder.$ref && removedFolders.has(folder.$ref.folder) ? 'removed' : undefined;
    const mark = worst(worst(indexMark, childMark), ownMark);
    if (!mark) return [folder, undefined];
    // A root folder is a version entry in the dropdown, not a folder in the sidebar.
    return [{ ...folder, index, children, name: folder.root ? folder.name : withDot(folder.name, mark, 'latest-change-dot') }, mark];
  }

  function markList(nodes: Node[]): Marked<Node[]> {
    const marked: Marked<Node>[] = nodes.map((node) =>
      node.type === 'page' ? markItem(node) : node.type === 'folder' ? markFolder(node) : [node, undefined],
    );
    let total: Mark;
    let section: Mark;
    for (let i = marked.length - 1; i >= 0; i--) {
      const [node, mark] = marked[i];
      total = worst(total, mark);
      if (node.type !== 'separator') section = worst(section, mark);
      else if (section) {
        marked[i] = [{ ...node, name: withDot(node.name, section, 'latest-change-dot') }, undefined];
        section = undefined;
      }
    }
    return [marked.some(([node], i) => node !== nodes[i]) ? marked.map(([node]) => node) : nodes, total];
  }

  const [children] = markList(tree.children);
  return children === tree.children ? tree : { ...tree, children };
}
