"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getMentor } from "@/data/mentors";
import { ChatBubble } from "@/components/chat/ChatBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { useAppStore } from "@/store/useAppStore";
import { composeLocalReply } from "@/lib/coach-engine";
import { uid } from "@/lib/utils";
import type { ChatMessage, MentorId } from "@/types";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Trash2 } from "lucide-react";

/** Stable empty array — `?? []` inside a Zustand selector recreates a new
 *  reference every render and crashes React with max update depth. */
const EMPTY_MESSAGES: ChatMessage[] = [];

export function ChatClient({ mentorId }: { mentorId: MentorId }) {
  const search = useSearchParams();
  const mentor = getMentor(mentorId);
  const messages = useAppStore((s) => s.chats[mentorId] ?? EMPTY_MESSAGES);
  const addMessage = useAppStore((s) => s.addMessage);
  const clearChat = useAppStore((s) => s.clearChat);
  const addChallenge = useAppStore((s) => s.addChallenge);
  const profile = useAppStore((s) => s.profile);
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const promptHandled = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  const send = useCallback(
    async (text: string) => {
      if (!mentor) return;
      addMessage(mentorId, {
        id: uid("m"),
        role: "user",
        content: text,
        timestamp: Date.now(),
      });
      setBusy(true);

      let reply = composeLocalReply({
        mentorId,
        userMessage: text,
        mood: profile.mood,
        goal: profile.goal,
        energy: profile.energy,
      });

      try {
        const res = await fetch("/api/coach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mentorId,
            userMessage: text,
            mood: profile.mood,
            goal: profile.goal,
            energy: profile.energy,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.content) reply = data;
        }
      } catch {
        // local already set
      }

      addMessage(mentorId, {
        id: uid("m"),
        role: "mentor",
        mentorId,
        content: reply.content,
        microChallenge: reply.microChallenge,
        sceneBeat: reply.sceneBeat,
        timestamp: Date.now(),
      });

      if (reply.microChallenge) {
        addChallenge({
          mentorId,
          title: `${mentor.name.split(" ").slice(-1)[0]} challenge`,
          description: reply.microChallenge,
          category: profile.goal ?? "general",
        });
      }
      setBusy(false);
    },
    [mentor, mentorId, addMessage, addChallenge, profile]
  );

  useEffect(() => {
    const prompt = search.get("prompt");
    if (prompt && !promptHandled.current && mentor) {
      promptHandled.current = true;
      void send(prompt);
    }
  }, [search, mentor, send]);

  if (!mentor) {
    return (
      <div className="py-12 text-center">
        <p>Unknown mentor.</p>
        <Link href="/chat">
          <Button className="mt-4">Back</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-[75dvh] flex-col">
      <header className="mb-3 flex items-center gap-3">
        <Link href="/chat" aria-label="Back to chats">
          <Button variant="ghost" size="sm" className="!px-2">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <MentorAvatar mentor={mentor} size={40} className="rounded-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-xl leading-tight">{mentor.name}</h1>
          <p className="truncate text-[11px]" style={{ color: mentor.accentSecondary }}>
            {mentor.title}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Clear chat"
          onClick={() => clearChat(mentorId)}
        >
          <Trash2 className="h-4 w-4 text-parchment-100/40" />
        </Button>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto pb-4">
        {messages.length === 0 && (
          <div
            className="rounded-2xl border border-dashed p-4 text-sm text-parchment-100/55"
            style={{ borderColor: `${mentor.accent}40` }}
          >
            <p className="font-display text-lg text-parchment-100/80">
              {mentor.catchphrases[0]}
            </p>
            <p className="mt-2">{mentor.ethos}</p>
            <p className="mt-3 text-xs">Ask anything — or tap a prompt from Home.</p>
          </div>
        )}
        {messages.map((m) => (
          <ChatBubble key={m.id} message={m} />
        ))}
        {busy && (
          <p className="text-xs text-parchment-100/40 animate-pulse px-2">
            {mentor.name.split(" ")[0]} is composing…
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 pt-2">
        <ChatInput onSend={send} disabled={busy} />
      </div>
    </div>
  );
}
