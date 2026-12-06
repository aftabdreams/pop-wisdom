import { NextRequest } from "next/server";
import { composeLocalReply, type CoachContext, type CoachReply } from "@/lib/coach-engine";
import { composeResearchedReply } from "@/lib/long-reply";
import { buildQuery, gatherResearch, type Research } from "@/lib/web-research";
import { hasGemini, streamGemini, type LengthMode } from "@/lib/gemini";
import { getMentor } from "@/data/mentors";
import type { ChatMessage, Energy, Goal, MentorId, Mood } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Coach endpoint. Streams NDJSON events:
 *   {t:"status", stage:"searching"|"writing", query, engine}
 *   {t:"sources", sources}
 *   {t:"delta", text}            (live text while Gemini writes)
 *   {t:"done", reply}            (final reply; replaces any streamed text)
 * Send {stream:false} to get a single JSON reply instead (used by Council).
 */

function extractChallenge(text: string): string | undefined {
  const m = text.match(/##\s*Today'?s micro-?challenge\s*\n+([\s\S]+?)(\n\s*\n|\n_|\n\*|$)/i);
  return m?.[1]?.replace(/\[\d+\]/g, "").replace(/^[-*\d.\s]+/, "").trim() || undefined;
}

async function run(
  ctx: CoachContext,
  length: LengthMode,
  emit: (e: Record<string, unknown>) => void
): Promise<CoachReply> {
  const local = composeLocalReply(ctx);
  const { query } = buildQuery(ctx.userMessage);

  // 1) Gemini + Google Search grounding (real-time)
  if (hasGemini()) {
    emit({ t: "status", stage: "searching", query: ctx.userMessage.slice(0, 120), engine: "gemini" });
    try {
      let started = false;
      const r = await streamGemini({
        ctx,
        mode: "grounded",
        length,
        timeoutMs: 30000,
        onDelta: (text) => {
          if (!started) {
            started = true;
            emit({ t: "status", stage: "writing", engine: "gemini" });
          }
          emit({ t: "delta", text });
        },
      });
      const sources = r.sources.filter((s) => s.url);
      if (sources.length) emit({ t: "sources", sources: r.sources });
      return {
        content: r.text,
        microChallenge: extractChallenge(r.text) ?? local.microChallenge,
        sceneBeat: local.sceneBeat,
        source: "llm",
        engine: "gemini",
        sources: r.sources,
        query: r.queries.join(" · ") || ctx.userMessage.slice(0, 120),
      };
    } catch (err) {
      console.error("[coach] grounded gemini failed:", (err as Error).message);
      emit({ t: "reset" });
    }
  }

  // 2) Free keyless web research
  emit({ t: "status", stage: "searching", query, engine: "web" });
  let research: Research | null = null;
  try {
    research = await Promise.race([
      gatherResearch(ctx.userMessage, ctx.mentorId),
      new Promise<null>((r) => setTimeout(() => r(null), 9000)),
    ]);
  } catch {
    research = null;
  }
  if (research?.sources.length) emit({ t: "sources", sources: research.sources });

  // 2a) Gemini (ungrounded) writing over our research
  if (hasGemini() && research) {
    emit({ t: "status", stage: "writing", engine: "gemini-context" });
    try {
      const r = await streamGemini({
        ctx,
        mode: "context",
        research,
        length,
        timeoutMs: 25000,
        onDelta: (text) => emit({ t: "delta", text }),
      });
      return {
        content: r.text,
        microChallenge: extractChallenge(r.text) ?? local.microChallenge,
        sceneBeat: local.sceneBeat,
        source: "llm",
        engine: "gemini-context",
        sources: research.sources,
        query: research.query,
      };
    } catch (err) {
      console.error("[coach] context gemini failed:", (err as Error).message);
      emit({ t: "reset" });
    }
  }

  // 2b) Keyless long template + live facts
  emit({ t: "status", stage: "writing", engine: "web" });
  if (research) return composeResearchedReply(ctx, research);
  return composeResearchedReply(ctx, { query, concepts: [], sources: [], facts: [] });
}

export async function POST(req: NextRequest) {
  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const mentorId = body.mentorId as MentorId;
  const userMessage = String(body.userMessage ?? "").slice(0, 2000);
  if (!mentorId || !getMentor(mentorId) || !userMessage.trim()) {
    return Response.json({ error: "Invalid payload" }, { status: 400 });
  }
  const history = Array.isArray(body.history)
    ? (body.history as ChatMessage[])
        .filter((h) => h && typeof h.content === "string" && (h.role === "user" || h.role === "mentor"))
        .slice(-6)
    : undefined;

  const ctx: CoachContext = {
    mentorId,
    userMessage,
    mood: body.mood as Mood | undefined,
    goal: body.goal as Goal | undefined,
    energy: body.energy as Energy | undefined,
    history,
  };
  const length: LengthMode = body.length === "medium" ? "medium" : "long";

  if (body.stream === false) {
    try {
      const reply = await run(ctx, length, () => {});
      return Response.json(reply);
    } catch {
      return Response.json(composeLocalReply(ctx));
    }
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: Record<string, unknown>) => {
        try {
          controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
        } catch {
          /* client gone */
        }
      };
      try {
        const reply = await run(ctx, length, emit);
        emit({ t: "done", reply });
      } catch {
        emit({ t: "done", reply: composeLocalReply(ctx) });
      } finally {
        try {
          controller.close();
        } catch {
          /* noop */
        }
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
