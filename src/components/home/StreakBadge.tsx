"use client";

import { useAppStore } from "@/store/useAppStore";
import { Flame } from "lucide-react";

export function StreakBadge() {
  const streak = useAppStore((s) => s.streak);
  return (
    <div
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300"
      title={`Longest streak: ${streak.longest} days`}
    >
      <Flame className="h-3.5 w-3.5" />
      {streak.current} day streak
    </div>
  );
}
