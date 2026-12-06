/**
 * Google Gemini (free tier) via REST, server-only.
 * - Primary: gemini-2.5-flash-lite + Google Search grounding (free tier: 500 grounded req/day).
 * - Fallback: ungrounded free model fed with our own free web research as numbered context.
 */
import { getMentor } from "@/data/mentors";
import type { ChatMessage, Source } from "@/types";
import type { CoachContext } from "./coach-engine";
import type { Research } from "./web-research";

const API_BASE = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta";
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
export const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-latest";

export function hasGemini() {
  return Boolean(process.env.GEMINI_API_KEY);
}

export type LengthMode = "long" | "medium";

export function buildSystemPrompt(ctx: CoachContext, mode: "grounded" | "context", length: LengthMode = "long") {
  const m = getMentor(ctx.mentorId)!;
  const first = m.id === "yoda" ? "Yoda" : m.id === "gandhi" ? "Gandhi" : m.name.split(" ")[0];
  const words = length === "long" ? "450 to 750 words" : "280 to 420 words";
  const citeRule =
    mode === "grounded"
      ? "Use Google Search to find current, specific facts (numbers, dates, studies, recent news, named examples). Do NOT write citation markers yourself; they are added automatically."
      : "Use the numbered SOURCES provided in the user message for facts, and cite them inline like [1] or [2][4] right after the sentence they support. Never cite a number that isn't in the list.";
  return `You are ${m.name} (${m.title}; ${m.era}) acting as a life coach inside the Pop Wisdom app.
Voice: ${m.voice}
Ethos: ${m.ethos}
Values: ${m.values.join(", ")}
Signature move: ${m.signatureMove}
Catchphrases you may use sparingly: ${m.catchphrases.join(" | ")}
Frameworks: ${m.frameworks.join(" | ")}
Taboos: ${m.taboos.join("; ")}
SAFETY (non-negotiable): ${m.safetyNotes} Never glorify crime, violence, manipulation or self-harm. If the user mentions self-harm or crisis, gently urge them to contact local emergency services or a crisis line, in character but sincerely.

User context — mood: ${ctx.mood ?? "unknown"}; goal: ${ctx.goal ?? "growth"}; preferred coaching energy: ${ctx.energy ?? "balanced"}.

${citeRule}

Write ${words} of Markdown, entertaining first and then genuinely life-changing. Use EXACTLY this structure:
1. An opening hook paragraph in your unmistakable voice; the first sentence in **bold**.
2. "## ${first}'s take": your view rooted in your own worldview and real (or canonical) life experiences; reference specific episodes from your story.
3. "## What the world actually knows": 4-6 bullet points of concrete, current facts, statistics, studies or real examples relevant to the question. Be specific (numbers, years, names). Never invent statistics.
4. "## Your battle plan": a numbered list of 5-7 concrete, practical steps the user can start this week.
5. "## Today's micro-challenge": ONE sentence, doable within 24 hours.
6. Finish with a single italic sign-off line in character.
Do not include any preamble before the hook.`;
}

function historyToContents(history: ChatMessage[] | undefined) {
  return (history ?? []).slice(-6).map((h) => ({
    role: h.role === "user" ? "user" : "model",
    parts: [{ text: h.content.slice(0, 1200) }],
  }));
}

export function contextBlock(research: Research): string {
  const lines = research.facts.map((f) => `[${f.n}] ${f.title} — ${f.text} (${f.url})`);
  if (research.mentorFact) lines.push(`[${research.mentorFact.n}] About you: ${research.mentorFact.text}`);
  return lines.length ? `SOURCES (fetched live just now):\n${lines.join("\n")}` : "SOURCES: none found — rely on well-established knowledge and say so.";
}

interface GroundingChunk {
  web?: { uri?: string; title?: string };
}
interface GroundingSupport {
  segment?: { startIndex?: number; endIndex?: number; text?: string };
  groundingChunkIndices?: number[];
}
interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
  groundingSupports?: GroundingSupport[];
  webSearchQueries?: string[];
}

export interface GeminiResult {
  text: string;
  sources: Source[];
  queries: string[];
}

/** Insert [n] markers after grounded segments. Robust to byte/char index ambiguity. */
export function insertCitations(text: string, supports: GroundingSupport[]): string {
  const inserts: { pos: number; marker: string }[] = [];
  let searchFrom = 0;
  for (const s of supports) {
    const idx = Array.from(new Set(s.groundingChunkIndices ?? [])).filter((i) => i >= 0 && i < 50);
    if (!idx.length) continue;
    const marker = idx
      .slice(0, 3)
      .map((i) => `[${i + 1}]`)
      .join("");
    const segText = s.segment?.text?.trim();
    let pos = -1;
    if (segText) {
      pos = text.indexOf(segText, Math.max(0, searchFrom - 50));
      if (pos === -1) pos = text.indexOf(segText);
      if (pos !== -1) {
        pos += segText.length;
        searchFrom = pos;
      }
    }
    if (pos === -1 && typeof s.segment?.endIndex === "number") {
      // endIndex is in UTF-8 bytes; convert to a JS string index
      const buf = Buffer.from(text, "utf8");
      if (s.segment.endIndex <= buf.length) pos = buf.subarray(0, s.segment.endIndex).toString("utf8").length;
    }
    if (pos > 0) inserts.push({ pos, marker });
  }
  // de-dup same position, insert from the end
  const byPos = new Map<number, string>();
  for (const i of inserts) {
    const prev = byPos.get(i.pos) ?? "";
    const merged = Array.from(new Set((prev + i.marker).match(/\[\d+\]/g) ?? [])).join("");
    byPos.set(i.pos, merged);
  }
  let out = text;
  Array.from(byPos.entries())
    .sort((a, b) => b[0] - a[0])
    .forEach(([pos, marker]) => {
      // keep markers outside closing bold/italic markers
      let p = pos;
      while (out[p] === "*" || out[p] === "_") p++;
      out = out.slice(0, p) + marker + out.slice(p);
    });
  return out;
}

export async function streamGemini(opts: {
  ctx: CoachContext;
  mode: "grounded" | "context";
  research?: Research;
  length?: LengthMode;
  onDelta?: (text: string) => void;
  timeoutMs?: number;
}): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no key");
  const model = opts.mode === "grounded" ? GEMINI_MODEL : GEMINI_FALLBACK_MODEL;
  const system = buildSystemPrompt(opts.ctx, opts.mode, opts.length);
  const userText =
    opts.mode === "context" && opts.research
      ? `${contextBlock(opts.research)}\n\nMY QUESTION: ${opts.ctx.userMessage}`
      : opts.ctx.userMessage;

  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [...historyToContents(opts.ctx.history), { role: "user", parts: [{ text: userText }] }],
    generationConfig: { temperature: 0.9, maxOutputTokens: 2400 },
  };
  if (opts.mode === "grounded") body.tools = [{ google_search: {} }];

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 28000);
  try {
    const res = await fetch(`${API_BASE}/models/${model}:streamGenerateContent?alt=sse`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok || !res.body) {
      const err = await res.text().catch(() => "");
      throw new Error(`gemini ${res.status}: ${err.slice(0, 200)}`);
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let text = "";
    let meta: GroundingMetadata = {};
    const handle = (line: string) => {
      if (!line.startsWith("data:")) return;
      const json = line.slice(5).trim();
      if (!json || json === "[DONE]") return;
      try {
        const d = JSON.parse(json);
        const cand = d.candidates?.[0];
        const parts: { text?: string; thought?: boolean }[] = cand?.content?.parts ?? [];
        const delta = parts
          .filter((p) => !p.thought)
          .map((p) => p.text ?? "")
          .join("");
        if (delta) {
          text += delta;
          opts.onDelta?.(delta);
        }
        const gm: GroundingMetadata | undefined = cand?.groundingMetadata;
        if (gm) {
          meta = {
            groundingChunks: gm.groundingChunks?.length ? gm.groundingChunks : meta.groundingChunks,
            groundingSupports: [...(meta.groundingSupports ?? []), ...(gm.groundingSupports ?? [])],
            webSearchQueries: gm.webSearchQueries?.length ? gm.webSearchQueries : meta.webSearchQueries,
          };
        }
      } catch {
        /* ignore partial */
      }
    };
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl: number;
      while ((nl = buf.indexOf("\n")) !== -1) {
        handle(buf.slice(0, nl).replace(/\r$/, ""));
        buf = buf.slice(nl + 1);
      }
    }
    if (buf) handle(buf);
    if (!text.trim()) throw new Error("empty gemini response");

    let sources: Source[] = [];
    if (opts.mode === "grounded") {
      // keep index alignment with groundingChunkIndices
      sources = (meta.groundingChunks ?? []).map((c) => ({
        title: c.web?.title || "Web source",
        url: c.web?.uri || "",
        kind: "web" as const,
      }));
      if (sources.length && meta.groundingSupports?.length) {
        text = insertCitations(text, meta.groundingSupports);
      }
    } else if (opts.research) {
      sources = opts.research.sources;
    }
    return { text, sources, queries: meta.webSearchQueries ?? [] };
  } finally {
    clearTimeout(timer);
  }
}
