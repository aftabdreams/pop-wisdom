"use client";

import type { CoachReply } from "@/lib/coach-engine";
import { composeLocalReply } from "@/lib/coach-engine";
import type { ChatMessage, Energy, Goal, MentorId, Mood, Source } from "@/types";

export interface CoachRequest {
  mentorId: MentorId;
  userMessage: string;
  mood?: Mood;
  goal?: Goal;
  energy?: Energy;
  history?: ChatMessage[];
  length?: "long" | "medium";
}

export interface CoachProgress {
  stage: "searching" | "writing";
  query?: string;
  engine?: string;
  sources: Source[];
  text: string;
}

function trimHistory(h?: ChatMessage[]) {
  return h?.slice(-6).map((m) => ({ role: m.role, content: m.content.slice(0, 1200), id: m.id, timestamp: m.timestamp }));
}

/** Streams the coach reply. Always resolves (falls back to the local engine). */
export async function streamCoach(
  req: CoachRequest,
  onProgress: (p: CoachProgress) => void,
  timeoutMs = 75000
): Promise<CoachReply> {
  const progress: CoachProgress = { stage: "searching", sources: [], text: "" };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...req, history: trimHistory(req.history) }),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let final: CoachReply | null = null;
    const handle = (line: string) => {
      if (!line.trim()) return;
      let e: Record<string, unknown>;
      try {
        e = JSON.parse(line);
      } catch {
        return;
      }
      switch (e.t) {
        case "status":
          progress.stage = e.stage as CoachProgress["stage"];
          if (e.query) progress.query = String(e.query);
          if (e.engine) progress.engine = String(e.engine);
          break;
        case "sources":
          progress.sources = (e.sources as Source[]) ?? [];
          break;
        case "delta":
          progress.text += String(e.text ?? "");
          break;
        case "reset":
          progress.text = "";
          progress.sources = [];
          break;
        case "done":
          final = e.reply as CoachReply;
          break;
      }
      onProgress({ ...progress });
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) !== -1) {
        handle(buf.slice(0, nl));
        buf = buf.slice(nl + 1);
      }
    }
    if (buf) handle(buf);
    const reply = final as CoachReply | null;
    if (reply?.content) return reply;
    throw new Error("no reply");
  } catch {
    return composeLocalReply(req);
  } finally {
    clearTimeout(timer);
  }
}

/** Single JSON reply (Council). */
export async function fetchCoach(req: CoachRequest, timeoutMs = 60000): Promise<CoachReply> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch("/api/coach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...req, history: trimHistory(req.history), stream: false }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error();
    const data = (await res.json()) as CoachReply;
    if (data?.content) return data;
    throw new Error();
  } catch {
    return composeLocalReply(req);
  } finally {
    clearTimeout(timer);
  }
}
