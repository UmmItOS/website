
import { type CSSProperties, useEffect, useRef, useState } from 'react';

type Clip = {
  playing: boolean;
  time: number;
  duration: number;
};

const fmt = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function Video({
  mp4,
  webm,
  poster,
  caption,
  preload = 'metadata',
}: {
  mp4: string;
  webm?: string;
  poster?: string;
  caption?: string;
  preload?: 'none' | 'metadata';
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [clip, setClip] = useState<Clip>({
    playing: false,
    time: 0,
    duration: 0,
  });
  const userPaused = useRef(false);

  const sync = () => {
    const el = video.current;
    if (!el) return;
    setClip((c) => ({
      ...c,
      playing: !el.paused,
      time: el.currentTime,
      duration: Number.isFinite(el.duration) ? el.duration : 0,
    }));
  };

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    sync();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const io = new IntersectionObserver(
      // A busy computer hands over several at once, oldest first.
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) return el.pause();
        if (reduced.matches || userPaused.current) return;
        el.play().catch(() => {});
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const el = video.current;
    if (!el) return;
    userPaused.current = !el.paused;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <figure data-clip className="my-5">
      <div
        data-playing={clip.playing}
        className="not-prose group relative overflow-hidden rounded-xl border border-fd-border shadow-lg"
      >
        <video
          ref={video}
          tabIndex={-1}
          className="block aspect-[8/5] w-full cursor-pointer"
          poster={poster}
          muted
          loop
          playsInline
          preload={preload}
          onClick={toggle}
          onPlay={sync}
          onPause={sync}
          onTimeUpdate={sync}
          onLoadedMetadata={sync}
          onDurationChange={sync}
        >
          {webm && <source src={webm} type="video/webm" />}
          <source src={mp4} type="video/mp4" />
        </video>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end bg-gradient-to-t from-fd-card/70 to-transparent p-3 pt-12 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 group-data-[playing=false]:opacity-100 motion-reduce:transition-none [@media(hover:none)]:opacity-100">
          <div className="pointer-events-auto flex w-full items-center gap-3 rounded-full bg-fd-card/80 px-2 py-1 text-xs text-fd-foreground">
            <button
              type="button"
              onClick={toggle}
              aria-label={clip.playing ? 'Pause clip' : 'Play clip'}
              className="flex size-8 shrink-0 pointer-coarse:size-11 items-center justify-center rounded-full hover:bg-fd-secondary focus-visible:outline-2 focus-visible:outline-fd-ring"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-4"
                aria-hidden="true"
              >
                {clip.playing ? (
                  <path d="M6 5h4v14H6zM14 5h4v14h-4z" />
                ) : (
                  <path d="M8 5v14l11-7z" />
                )}
              </svg>
            </button>
            <input
              type="range"
              aria-label="Seek"
              min={0}
              max={clip.duration}
              step="any"
              value={clip.time}
              onChange={(e) => {
                const t = Number(e.target.value);
                if (video.current) video.current.currentTime = t;
                setClip((c) => ({ ...c, time: t }));
              }}
              className="seek min-w-0 flex-1 cursor-pointer"
              style={{ '--played': `${clip.duration ? (clip.time / clip.duration) * 100 : 0}%` } as CSSProperties}
            />
            <span className="shrink-0 pr-2 tabular-nums">
              {clip.duration > 0 && `${fmt(clip.time)} / ${fmt(clip.duration)}`}
            </span>
          </div>
        </div>
      </div>
      {caption && (
        <figcaption className="mt-2 text-center text-sm text-fd-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
