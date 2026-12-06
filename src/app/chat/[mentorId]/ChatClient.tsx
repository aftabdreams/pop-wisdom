"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getMentor } from "@/data/mentors";
import { ChatBubble } from "@/components/chat/ChatBubble";
import { ChatInput } from "@/components/chat/ChatInput";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { useAppStore } from "@/store/useAppStore";
import { streamCoach, type CoachProgress } from "@/lib/coach-client";
import { SpeakableMarkdown } from "@/components/chat/SpeakableMarkdown";
import { SourceList } from "@/components/chat/SourceList";
import { uid } from "@/lib/utils";
import type { ChatMessage, MentorId } from "@/types";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ArrowLeft, Globe, Loader2, PenLine, Trash2 } from "lucide-react";
import { stopSpeaking } from "@/lib/speech";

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
  const [progress, setProgress] = useState<CoachProgress | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const promptHandled = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy, progress?.stage]);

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
      setProgress({ stage: "searching", sources: [], text: "" });

      const history = useAppStore.getState().chats[mentorId] ?? EMPTY_MESSAGES;
      const reply = await streamCoach(
        {
          mentorId,
          userMessage: text,
          mood: profile.mood,
          goal: profile.goal,
          energy: profile.energy,
          history: history.slice(0, -1),
        },
        (p) => setProgress(p)
      );
      setProgress(null);

      addMessage(mentorId, {
        id: uid("m"),
        role: "mentor",
        mentorId,
        content: reply.content,
        microChallenge: reply.microChallenge,
        sceneBeat: reply.sceneBeat,
        sources: reply.sources,
        engine: reply.engine,
        query: reply.query,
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
          onClick={() => {
            stopSpeaking();
            clearChat(mentorId);
          }}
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
          <div
            className="ml-11 rounded-2xl rounded-bl-md border bg-ink-800/60 px-3.5 py-2.5"
            style={{ borderColor: `${mentor.accent}33` }}
            data-testid="coach-progress"
          >
            <p className="flex items-center gap-2 text-xs" style={{ color: mentor.accentSecondary }}>
              {progress?.stage === "writing" ? (
                <PenLine className="h-3.5 w-3.5 animate-pulse" />
              ) : (
                <Globe className="h-3.5 w-3.5 animate-spin [animation-duration:2.5s]" />
              )}
              {progress?.stage === "writing"
                ? `${mentor.name.split(" ")[0]} is writing your game plan…`
                : "Searching the web…"}
              <Loader2 className="h-3 w-3 animate-spin opacity-60" />
            </p>
            {progress?.query && progress.stage === "searching" && (
              <p className="mt-1 truncate text-[11px] text-parchment-100/45">“{progress.query}”</p>
            )}
            {progress && progress.sources.length > 0 && !progress.text && (
              <p className="mt-1 text-[11px] text-parchment-100/45">
                Found {progress.sources.length} sources:{" "}
                {progress.sources
                  .slice(0, 3)
                  .map((s) => s.title.split(" — ")[0])
                  .join(" · ")}
              </p>
            )}
            {progress?.text && (
              <div className="mt-2 text-parchment-100/90">
                <SpeakableMarkdown markdown={progress.text} accent={mentor.accentSecondary} />
              </div>
            )}
            {progress?.text && progress.sources.length > 0 && (
              <SourceList sources={progress.sources} accent={mentor.accentSecondary} />
            )}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="sticky bottom-0 pt-2">
        <ChatInput onSend={send} disabled={busy} />
      </div>
    </div>
  );
}
