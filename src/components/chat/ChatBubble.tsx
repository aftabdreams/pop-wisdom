"use client";

import type { ChatMessage } from "@/types";
import { getMentor } from "@/data/mentors";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { SpeakableMarkdown, useParsed } from "@/components/chat/SpeakableMarkdown";
import { SourceList } from "@/components/chat/SourceList";
import { ReadAloud } from "@/components/speech/ReadAloud";
import { cn } from "@/lib/utils";

const ENGINE_LABEL: Record<string, string> = {
  gemini: "Live Google Search",
  "gemini-context": "Live web research",
  web: "Live web research",
};

export function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const mentor = message.mentorId ? getMentor(message.mentorId) : undefined;
  const accent = mentor?.accentSecondary ?? "#fbbf24";
  const doc = useParsed(message.content);
  // legacy (short) replies kept the challenge outside the text
  const legacy = !message.engine;
  const spoken =
    doc.spoken + (legacy && message.microChallenge ? `\nMicro-challenge: ${message.microChallenge}` : "");

  if (isUser) {
    return (
      <div className="flex flex-row-reverse gap-2">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-amber-500/90 px-3.5 py-2.5 text-sm leading-relaxed text-ink-950">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-row gap-2" data-testid="mentor-reply">
      {mentor && <MentorAvatar mentor={mentor} size={36} className="mt-1 shrink-0 rounded-xl" />}
      <div
        className={cn(
          "min-w-0 max-w-[88%] rounded-2xl rounded-bl-md border border-white/10 bg-ink-800/80 px-3.5 py-2.5 text-parchment-100"
        )}
        style={mentor ? { borderColor: `${mentor.accent}33` } : undefined}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <ReadAloud id={message.id} text={spoken} mentorId={message.mentorId} accent={accent} />
          {message.engine && ENGINE_LABEL[message.engine] && (
            <span className="text-[10px] uppercase tracking-[0.14em] text-parchment-100/35">
              {ENGINE_LABEL[message.engine]}
            </span>
          )}
        </div>
        <SpeakableMarkdown id={message.id} markdown={message.content} sources={message.sources} accent={accent} />
        {message.sceneBeat && (
          <p className="mt-2 border-t border-white/5 pt-2 text-[11px] italic text-parchment-100/45">
            {message.sceneBeat}
          </p>
        )}
        {legacy && message.microChallenge && (
          <div
            className="mt-2 rounded-xl px-2.5 py-2 text-xs"
            style={{
              backgroundColor: mentor ? `${mentor.accent}18` : "rgba(245,158,11,0.12)",
              color: accent,
            }}
          >
            <span className="font-semibold">Micro-challenge: </span>
            {message.microChallenge}
          </div>
        )}
        {message.sources && message.sources.length > 0 && (
          <SourceList sources={message.sources} accent={accent} />
        )}
      </div>
    </div>
  );
}
