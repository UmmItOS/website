// The pictures keep their place while they load.
const SIZES: Record<string, [width: number, height: number]> = {
  '/docs-installer.png': [1613, 1008],
  '/docs-install-menu.png': [860, 470],
  '/docs-post-install.png': [860, 380],
  '/ummitos-fastfetch.jpg': [1280, 800],
};

export function Shot({
  src,
  alt,
  caption,
}: {
  src: string;
  alt?: string;
  caption?: string;
}) {
  return (
    <figure className="my-5">
      <img
        src={src}
        alt={alt ?? caption ?? ''}
        width={SIZES[src]?.[0]}
        height={SIZES[src]?.[1]}
        className="h-auto w-full rounded-xl border border-fd-border shadow-lg"
      />
      {caption && (
        <figcaption className="mt-2 text-center text-sm text-fd-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
