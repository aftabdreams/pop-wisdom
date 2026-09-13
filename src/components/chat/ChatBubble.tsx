"use client";

import type { ChatMessage } from "@/types";
import { getMentor } from "@/data/mentors";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { cn } from "@/lib/utils";

export function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  const mentor = message.mentorId ? getMentor(message.mentorId) : undefined;

  return (
    <div
      className={cn("flex gap-2", isUser ? "flex-row-reverse" : "flex-row")}
    >
      {!isUser && mentor && <MentorAvatar mentor={mentor} size={36} className="mt-1 rounded-xl" />}
      <div
        className={cn(
          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
          isUser
            ? "rounded-br-md bg-amber-500/90 text-ink-950"
            : "rounded-bl-md border border-white/10 bg-ink-800/80 text-parchment-100"
        )}
        style={
          !isUser && mentor
            ? { borderColor: `${mentor.accent}33` }
            : undefined
        }
      >
        <div className="whitespace-pre-wrap [&_strong]:font-semibold">
          {message.content.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return <strong key={i}>{part.slice(2, -2)}</strong>;
            }
            if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
              return <em key={i}>{part.slice(1, -1)}</em>;
            }
            // handle italic _text_
            return (
              <span key={i}>
                {part.split(/(_[^_]+_)/g).map((p, j) =>
                  p.startsWith("_") && p.endsWith("_") && p.length > 2 ? (
                    <em key={j} className="text-parchment-100/70">
                      {p.slice(1, -1)}
                    </em>
                  ) : (
                    <span key={j}>{p}</span>
                  )
                )}
              </span>
            );
          })}
        </div>
        {message.sceneBeat && (
          <p className="mt-2 border-t border-white/5 pt-2 text-[11px] italic text-parchment-100/45">
            {message.sceneBeat}
          </p>
        )}
        {message.microChallenge && (
          <div
            className="mt-2 rounded-xl px-2.5 py-2 text-xs"
            style={{
              backgroundColor: mentor ? `${mentor.accent}18` : "rgba(245,158,11,0.12)",
              color: mentor?.accentSecondary ?? "#fbbf24",
            }}
          >
            <span className="font-semibold">Micro-challenge: </span>
            {message.microChallenge}
          </div>
        )}
      </div>
    </div>
  );
}
