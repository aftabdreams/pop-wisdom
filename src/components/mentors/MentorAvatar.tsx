"use client";

import type { MentorPersona } from "@/types";
import type { ReactElement } from "react";
import { cn } from "@/lib/utils";

const patterns: Record<
  MentorPersona["avatarPattern"],
  (accent: string, secondary: string) => ReactElement
> = {
  flame: (a, s) => (
    <>
      <ellipse cx="50" cy="62" rx="22" ry="28" fill={a} opacity="0.9" />
      <ellipse cx="50" cy="48" rx="14" ry="20" fill={s} opacity="0.95" />
      <circle cx="50" cy="38" r="8" fill="#fff7ed" opacity="0.85" />
    </>
  ),
  lion: (a, s) => (
    <>
      <circle cx="50" cy="52" r="28" fill={a} opacity="0.35" />
      <circle cx="50" cy="52" r="18" fill={s} />
      <polygon points="32,40 28,28 40,36" fill={a} />
      <polygon points="68,40 72,28 60,36" fill={a} />
      <circle cx="43" cy="50" r="3" fill="#0c0a09" />
      <circle cx="57" cy="50" r="3" fill="#0c0a09" />
    </>
  ),
  crystal: (a, s) => (
    <>
      <polygon points="50,18 72,50 50,82 28,50" fill={a} opacity="0.85" />
      <polygon points="50,28 62,50 50,72 38,50" fill={s} opacity="0.9" />
      <line x1="50" y1="18" x2="50" y2="82" stroke="#fff" strokeWidth="1" opacity="0.4" />
    </>
  ),
  lotus: (a, s) => (
    <>
      <ellipse cx="50" cy="58" rx="26" ry="12" fill={a} opacity="0.5" />
      <ellipse cx="50" cy="48" rx="18" ry="22" fill={s} opacity="0.85" />
      <ellipse cx="38" cy="50" rx="10" ry="16" fill={a} opacity="0.7" />
      <ellipse cx="62" cy="50" rx="10" ry="16" fill={a} opacity="0.7" />
      <circle cx="50" cy="48" r="6" fill="#fffbeb" />
    </>
  ),
  elephant: (a, s) => (
    <>
      <ellipse cx="52" cy="55" rx="24" ry="20" fill={a} />
      <rect x="28" y="55" width="10" height="28" rx="4" fill={s} />
      <circle cx="62" cy="48" r="4" fill="#0c0a09" />
      <path d="M30 40 Q20 30 22 55" stroke={s} strokeWidth="6" fill="none" />
    </>
  ),
  mask: (a, s) => (
    <>
      <ellipse cx="50" cy="50" rx="26" ry="30" fill={a} opacity="0.8" />
      <ellipse cx="40" cy="48" rx="6" ry="8" fill="#0c0a09" />
      <ellipse cx="60" cy="48" rx="6" ry="8" fill="#0c0a09" />
      <path d="M38 68 Q50 78 62 68" stroke={s} strokeWidth="3" fill="none" />
      <circle cx="50" cy="28" r="4" fill={s} />
    </>
  ),
  magnifier: (a, s) => (
    <>
      <circle cx="42" cy="42" r="22" fill="none" stroke={a} strokeWidth="6" />
      <circle cx="42" cy="42" r="14" fill={s} opacity="0.35" />
      <line x1="58" y1="58" x2="78" y2="78" stroke={a} strokeWidth="8" strokeLinecap="round" />
    </>
  ),
  blade: (a, s) => (
    <>
      <polygon points="50,12 58,70 50,78 42,70" fill={s} />
      <polygon points="50,12 54,70 50,74 46,70" fill={a} />
      <rect x="44" y="74" width="12" height="10" rx="2" fill="#78716c" />
      <line x1="40" y1="76" x2="60" y2="76" stroke="#a8a29e" strokeWidth="3" />
    </>
  ),
  orb: (a, s) => (
    <>
      <circle cx="50" cy="50" r="28" fill={a} opacity="0.4" />
      <circle cx="50" cy="50" r="18" fill={s} opacity="0.7" />
      <circle cx="42" cy="42" r="6" fill="#fff" opacity="0.5" />
    </>
  ),
  crown: (a, s) => (
    <>
      <polygon points="22,62 30,30 42,50 50,22 58,50 70,30 78,62" fill={a} />
      <rect x="22" y="60" width="56" height="12" rx="2" fill={s} />
      <circle cx="50" cy="22" r="4" fill="#fffbeb" />
    </>
  ),
  ship: (a, s) => (
    <>
      <path d="M20 65 Q50 85 80 65 L72 55 L28 55 Z" fill={a} />
      <line x1="50" y1="20" x2="50" y2="55" stroke={s} strokeWidth="3" />
      <polygon points="50,22 70,45 50,45" fill={s} opacity="0.85" />
    </>
  ),
  atom: (a, s) => (
    <>
      <circle cx="50" cy="50" r="8" fill={a} />
      <ellipse cx="50" cy="50" rx="30" ry="12" fill="none" stroke={s} strokeWidth="2.5" />
      <ellipse cx="50" cy="50" rx="30" ry="12" fill="none" stroke={a} strokeWidth="2.5" transform="rotate(60 50 50)" />
      <ellipse cx="50" cy="50" rx="30" ry="12" fill="none" stroke={s} strokeWidth="2.5" transform="rotate(120 50 50)" />
    </>
  ),
  fist: (a, s) => (
    <>
      <rect x="30" y="40" width="40" height="32" rx="10" fill={a} />
      <rect x="34" y="28" width="10" height="20" rx="4" fill={s} />
      <rect x="46" y="24" width="10" height="24" rx="4" fill={s} />
      <rect x="58" y="28" width="10" height="20" rx="4" fill={s} />
    </>
  ),
  oak: (a, s) => (
    <>
      <rect x="46" y="55" width="8" height="28" fill="#78716c" />
      <circle cx="50" cy="42" r="24" fill={a} opacity="0.85" />
      <circle cx="38" cy="48" r="14" fill={s} opacity="0.7" />
      <circle cx="62" cy="48" r="14" fill={s} opacity="0.7" />
    </>
  ),
};

export function MentorAvatar({
  mentor,
  size = 64,
  className,
}: {
  mentor: MentorPersona;
  size?: number;
  className?: string;
}) {
  const draw = patterns[mentor.avatarPattern];
  return (
    <div
      className={cn(
        "relative rounded-2xl overflow-hidden shrink-0 ring-1 ring-white/10",
        className
      )}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 30%, ${mentor.accentSecondary}33, ${mentor.accent}22 40%, #0c0a09 100%)`,
      }}
      aria-hidden
    >
      <svg viewBox="0 0 100 100" width={size} height={size} role="img">
        <title>{mentor.name}</title>
        {draw(mentor.accent, mentor.accentSecondary)}
      </svg>
    </div>
  );
}
