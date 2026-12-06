"use client";

import { useState } from "react";
import { BookOpen, FlaskConical, Globe, MessagesSquare, Sparkles } from "lucide-react";
import type { Source } from "@/types";

function domain(url: string) {
  try {
    const h = new URL(url).hostname.replace(/^www\./, "");
    return h.includes("vertexaisearch") ? "" : h;
  } catch {
    return "";
  }
}

const ICONS = {
  wikipedia: BookOpen,
  research: FlaskConical,
  discussion: MessagesSquare,
  answer: Sparkles,
  web: Globe,
};

export function SourceList({ sources, accent = "#f59e0b" }: { sources: Source[]; accent?: string }) {
  const [open, setOpen] = useState(false);
  const list = sources.map((s, i) => ({ ...s, n: i + 1 })).filter((s) => s.url);
  if (!list.length) return null;
  const shown = open ? list : list.slice(0, 4);
  return (
    <div className="mt-3 border-t border-white/5 pt-2.5" data-testid="sources">
      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-parchment-100/45">
        <Globe className="h-3 w-3" /> Sources · {list.length}
      </p>
      <ol className="space-y-1">
        {shown.map((s) => {
          const Icon = ICONS[s.kind ?? "web"] ?? Globe;
          const d = domain(s.url);
          return (
            <li key={s.n}>
              <a
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-start gap-2 rounded-lg px-1.5 py-1 text-[11.5px] leading-snug transition hover:bg-white/5"
              >
                <span
                  className="mt-[1px] flex h-4 min-w-4 items-center justify-center rounded px-1 text-[9px] font-bold"
                  style={{ backgroundColor: `${accent}26`, color: accent }}
                >
                  {s.n}
                </span>
                <Icon className="mt-[1px] h-3.5 w-3.5 shrink-0 text-parchment-100/40" />
                <span className="min-w-0">
                  <span className="line-clamp-2 text-parchment-100/80 group-hover:text-parchment-50 group-hover:underline">
                    {s.title}
                  </span>
                  {d && <span className="block truncate text-[10px] text-parchment-100/35">{d}</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {list.length > 4 && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="mt-1 px-1.5 text-[11px] font-medium"
          style={{ color: accent }}
        >
          {open ? "Show fewer" : `Show all ${list.length} sources`}
        </button>
      )}
    </div>
  );
}
