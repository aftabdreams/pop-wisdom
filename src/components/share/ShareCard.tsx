"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import type { MentorPersona } from "@/types";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { Button } from "@/components/ui/Button";
import { Download, Share2 } from "lucide-react";

export function ShareCard({
  mentor,
  quote,
  lesson,
}: {
  mentor: MentorPersona;
  quote: string;
  lesson?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);

  async function exportPng() {
    if (!ref.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(ref.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#0c0a09",
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `pop-wisdom-${mentor.id}.png`;
      a.click();
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    if (!ref.current) return;
    setBusy(true);
    try {
      const dataUrl = await toPng(ref.current, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#0c0a09",
      });
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `pop-wisdom-${mentor.id}.png`, {
        type: "image/png",
      });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Pop Wisdom",
          text: quote,
        });
      } else {
        await exportPng();
      }
    } catch {
      await exportPng();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div
        ref={ref}
        className="relative overflow-hidden rounded-2xl p-6"
        style={{
          background: `linear-gradient(160deg, #0c0a09 0%, ${mentor.accent}33 45%, #1c1917 100%)`,
          width: "100%",
          minHeight: 280,
        }}
      >
        <div className="absolute right-0 top-0 h-40 w-40 rounded-full opacity-30 blur-3xl" style={{ background: mentor.accent }} />
        <div className="relative flex items-center gap-3">
          <MentorAvatar mentor={mentor} size={48} />
          <div>
            <p className="font-display text-lg text-parchment-50">{mentor.name}</p>
            <p className="text-xs" style={{ color: mentor.accentSecondary }}>
              {mentor.title}
            </p>
          </div>
        </div>
        <blockquote className="relative mt-6 font-display text-xl leading-snug text-parchment-50">
          “{quote}”
        </blockquote>
        {lesson && (
          <p className="mt-4 text-xs leading-relaxed text-parchment-100/60 line-clamp-3">
            {lesson}
          </p>
        )}
        <p className="mt-8 text-[10px] uppercase tracking-[0.2em] text-parchment-100/40">
          Pop Wisdom · Daily Coaching
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={share} disabled={busy} className="flex-1">
          <Share2 className="h-3.5 w-3.5" /> Share
        </Button>
        <Button variant="primary" size="sm" onClick={exportPng} disabled={busy} className="flex-1">
          <Download className="h-3.5 w-3.5" /> Save card
        </Button>
      </div>
    </div>
  );
}
