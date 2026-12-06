"use client";

import { Fragment, memo, useEffect, useMemo, useRef } from "react";
import type { Source } from "@/types";
import { activeWordStart, parseMarkdown, type Block, type Inline } from "@/lib/markdown";
import { useSpeech } from "@/lib/speech";
import { cn } from "@/lib/utils";

export function useParsed(markdown: string) {
  return useMemo(() => parseMarkdown(markdown), [markdown]);
}

function renderInline(
  inl: Inline,
  key: number,
  active: number,
  accent: string,
  sources?: Source[]
) {
  if (inl.type === "cite") {
    const src = sources?.[inl.n - 1];
    const cls =
      "ml-0.5 inline-flex -translate-y-1 items-center rounded px-1 text-[9px] font-semibold leading-4 no-underline";
    const style = { backgroundColor: `${accent}26`, color: accent };
    return src?.url ? (
      <a key={key} href={src.url} target="_blank" rel="noopener noreferrer" className={cls} style={style} title={src.title}>
        {inl.n}
      </a>
    ) : (
      <sup key={key} className={cls} style={style}>
        {inl.n}
      </sup>
    );
  }
  const parts = inl.text.split(/(\s+)/);
  let offset = 0;
  const words = parts.map((p, i) => {
    const start = inl.start + offset;
    offset += p.length;
    if (!p || /^\s+$/.test(p)) return <Fragment key={i}>{p}</Fragment>;
    const isActive = start === active;
    return (
      <span
        key={i}
        data-w={start}
        className={cn("rounded-[3px] transition-colors duration-100", isActive && "speak-active")}
        style={isActive ? { backgroundColor: `${accent}70`, boxShadow: `0 0 0 2px ${accent}70`, color: "#fff" } : undefined}
      >
        {p}
      </span>
    );
  });
  let node = <>{words}</>;
  if (inl.href)
    node = (
      <a href={inl.href} target="_blank" rel="noopener noreferrer" className="underline decoration-dotted underline-offset-2">
        {node}
      </a>
    );
  if (inl.italic) node = <em className="text-parchment-100/75">{node}</em>;
  if (inl.bold) node = <strong className="font-semibold text-parchment-50">{node}</strong>;
  return <Fragment key={key}>{node}</Fragment>;
}

const BlockView = memo(function BlockView({
  block,
  active,
  accent,
  sources,
  className,
}: {
  block: Block;
  active: number;
  accent: string;
  sources?: Source[];
  className?: string;
}) {
  const kids = block.inlines.map((inl, i) => renderInline(inl, i, active, accent, sources));
  switch (block.type) {
    case "h2":
      return (
        <h3 className={cn("mt-4 mb-1.5 font-display text-[17px] leading-snug", className)} style={{ color: accent }}>
          {kids}
        </h3>
      );
    case "h3":
      return <h4 className={cn("mt-3 mb-1 text-sm font-semibold text-parchment-50", className)}>{kids}</h4>;
    case "li":
      return (
        <div className={cn("relative my-1 pl-4", className)}>
          <span className="absolute left-0.5 top-[0.6em] h-1.5 w-1.5 rounded-full" style={{ backgroundColor: accent }} />
          {kids}
        </div>
      );
    case "oli":
      return (
        <div className={cn("relative my-1.5 pl-7", className)}>
          <span
            className="absolute left-0 top-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold"
            style={{ backgroundColor: `${accent}26`, color: accent }}
          >
            {block.num}
          </span>
          {kids}
        </div>
      );
    case "quote":
      return (
        <blockquote className={cn("my-2 border-l-2 pl-3 italic text-parchment-100/80", className)} style={{ borderColor: accent }}>
          {kids}
        </blockquote>
      );
    default:
      return <p className={cn("my-2 first:mt-0 last:mb-0", className)}>{kids}</p>;
  }
});

/** Render markdown; highlight the word being read aloud when `id` is active. */
export function SpeakableMarkdown({
  id,
  markdown,
  sources,
  accent = "#f59e0b",
  className,
  blockClassName,
}: {
  id?: string;
  markdown: string;
  sources?: Source[];
  accent?: string;
  className?: string;
  blockClassName?: (block: Block, index: number) => string | undefined;
}) {
  const doc = useParsed(markdown);
  const charIndex = useSpeech((s) => (id && s.activeId === id ? s.charIndex : -1));
  const active = activeWordStart(doc.wordStarts, charIndex);
  const ref = useRef<HTMLDivElement>(null);

  // keep the spoken word in view
  useEffect(() => {
    if (active < 0 || !ref.current) return;
    const el = ref.current.querySelector<HTMLElement>(`[data-w="${active}"]`);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vh = window.innerHeight || 800;
    if (r.top < 90 || r.bottom > vh - 150) {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [active]);

  return (
    <div ref={ref} className={cn("text-sm leading-relaxed", className)}>
      {doc.blocks.map((b, i) => (
        <BlockView
          key={i}
          block={b}
          active={active}
          accent={accent}
          sources={sources}
          className={blockClassName?.(b, i)}
        />
      ))}
    </div>
  );
}
