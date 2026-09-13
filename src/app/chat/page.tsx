"use client";

import { MENTORS } from "@/data/mentors";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { useAppStore } from "@/store/useAppStore";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { formatRelative } from "@/lib/utils";

export default function ChatIndexPage() {
  const chats = useAppStore((s) => s.chats);
  const primary = useAppStore((s) => s.profile.primaryMentorId);

  const sorted = [...MENTORS].sort((a, b) => {
    if (a.id === primary) return -1;
    if (b.id === primary) return 1;
    const ta = chats[a.id]?.at(-1)?.timestamp ?? 0;
    const tb = chats[b.id]?.at(-1)?.timestamp ?? 0;
    return tb - ta;
  });

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-parchment-100/40">
          Coaching
        </p>
        <h1 className="font-display text-3xl text-parchment-50">Chat</h1>
        <p className="mt-1 text-sm text-parchment-100/55">
          Pick a mentor. Replies are in-character — hook, advice, micro-challenge.
        </p>
      </header>
      <div className="space-y-2">
        {sorted.map((m) => {
          const last = chats[m.id]?.at(-1);
          return (
            <Link key={m.id} href={`/chat/${m.id}`}>
              <Card
                className="mb-2 flex items-center gap-3 p-3 transition hover:border-white/20"
                style={{ borderColor: `${m.accent}28` }}
              >
                <MentorAvatar mentor={m} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-display text-lg leading-tight">{m.name}</p>
                    {m.id === primary && (
                      <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[9px] uppercase text-amber-300">
                        Primary
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-parchment-100/45">
                    {last
                      ? last.content.replace(/\*\*/g, "").slice(0, 60)
                      : m.signatureMove}
                  </p>
                </div>
                {last && (
                  <span className="shrink-0 text-[10px] text-parchment-100/35">
                    {formatRelative(last.timestamp)}
                  </span>
                )}
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
