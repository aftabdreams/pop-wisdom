"use client";

import { cn } from "@/lib/utils";

export function Chip({
  children,
  selected,
  onClick,
  accent,
  className,
}: {
  children: React.ReactNode;
  selected?: boolean;
  onClick?: () => void;
  accent?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "px-3.5 py-2 rounded-full text-sm border transition-all duration-200",
        selected
          ? "border-transparent text-ink-950 font-semibold shadow-md"
          : "border-parchment-100/15 bg-white/5 text-parchment-200 hover:border-parchment-100/30",
        className
      )}
      style={
        selected && accent
          ? { backgroundColor: accent, color: "#0c0a09" }
          : selected
            ? { backgroundColor: "#f59e0b", color: "#0c0a09" }
            : undefined
      }
      aria-pressed={selected}
    >
      {children}
    </button>
  );
}
