"use client";

import { useEffect, useState } from "react";
import { Pause, Play, Square, Volume2 } from "lucide-react";
import type { MentorId } from "@/types";
import {
  RATES,
  loadSavedRate,
  pauseSpeaking,
  resumeSpeaking,
  speak,
  speechSupported,
  stopSpeaking,
  useSpeech,
} from "@/lib/speech";
import { cn } from "@/lib/utils";

let rateLoaded = false;

export function ReadAloud({
  id,
  text,
  mentorId,
  accent = "#f59e0b",
  className,
}: {
  id: string;
  text: string;
  mentorId?: MentorId;
  accent?: string;
  className?: string;
}) {
  const [supported, setSupported] = useState(false);
  const status = useSpeech((s) => (s.activeId === id ? s.status : "idle"));
  const rate = useSpeech((s) => s.rate);
  const setRate = useSpeech((s) => s.setRate);

  useEffect(() => {
    setSupported(speechSupported());
    if (!rateLoaded) {
      rateLoaded = true;
      loadSavedRate();
    }
  }, []);

  // stop narration if this reply disappears (e.g. chat cleared / navigation)
  useEffect(() => {
    return () => {
      if (useSpeech.getState().activeId === id) stopSpeaking();
    };
  }, [id]);

  if (!supported || !text.trim()) return null;

  const cycleRate = () => {
    const i = RATES.indexOf(rate);
    setRate(RATES[(i + 1) % RATES.length]);
  };

  const btn =
    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition active:scale-95";

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)} data-testid="read-aloud">
      {status === "idle" && (
        <button
          type="button"
          className={btn}
          style={{ borderColor: `${accent}55`, color: accent, backgroundColor: `${accent}12` }}
          onClick={() => speak(id, text, mentorId)}
          aria-label="Read aloud"
        >
          <Volume2 className="h-3.5 w-3.5" /> Read aloud
        </button>
      )}
      {status === "playing" && (
        <button
          type="button"
          className={btn}
          style={{ borderColor: `${accent}88`, color: accent, backgroundColor: `${accent}22` }}
          onClick={pauseSpeaking}
          aria-label="Pause"
        >
          <Pause className="h-3.5 w-3.5" /> Pause
        </button>
      )}
      {status === "paused" && (
        <button
          type="button"
          className={btn}
          style={{ borderColor: `${accent}88`, color: accent, backgroundColor: `${accent}22` }}
          onClick={resumeSpeaking}
          aria-label="Resume"
        >
          <Play className="h-3.5 w-3.5" /> Resume
        </button>
      )}
      {status !== "idle" && (
        <button
          type="button"
          className={cn(btn, "border-white/15 text-parchment-100/70")}
          onClick={stopSpeaking}
          aria-label="Stop"
        >
          <Square className="h-3 w-3" /> Stop
        </button>
      )}
      <button
        type="button"
        className={cn(btn, "border-white/10 px-2 text-parchment-100/55 tabular-nums")}
        onClick={cycleRate}
        aria-label={`Reading speed ${rate}x`}
        title="Reading speed"
      >
        {rate}x
      </button>
      {status === "playing" && (
        <span className="flex h-3 items-end gap-[2px]" aria-hidden>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-[3px] animate-pulse rounded-full"
              style={{ backgroundColor: accent, height: `${6 + i * 3}px`, animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </span>
      )}
    </div>
  );
}
