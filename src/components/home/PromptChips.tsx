"use client";

import { PROMPT_CHIPS } from "@/lib/coach-engine";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";

export function PromptChips() {
  const router = useRouter();
  const primary = useAppStore((s) => s.profile.primaryMentorId);

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none -mx-1 px-1">
      {PROMPT_CHIPS.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => {
            const q = encodeURIComponent(p);
            router.push(`/chat/${primary ?? "onizuka"}?prompt=${q}`);
          }}
          className="shrink-0 rounded-full border border-parchment-100/15 bg-white/5 px-3 py-1.5 text-xs text-parchment-100/80 transition hover:border-amber-500/40 hover:text-amber-300"
        >
          {p}
        </button>
      ))}
    </div>
  );
}
