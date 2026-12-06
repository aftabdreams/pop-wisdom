/**
 * Google Gemini (FREE tier only) via REST, server-only.
 *
 * New-user keys cannot call gemini-2.5-flash-lite (404). Official pricing (Dec 2026):
 * gemini-3.5-flash-lite / 3.1-flash-lite / 3.x Flash are free of charge for tokens,
 * but Grounding with Google Search is "Not available" on the free tier (paid: then
 * $14 / 1,000 searches). This client NEVER sends the google_search tool, so a request
 * cannot become a paid search. Live facts come from our own free sources instead.
 *
 * Override the primary model with GEMINI_MODEL; fallbacks still run on 404/429/error.
 */
import { getMentor } from "@/data/mentors";
import type { ChatMessage, Source } from "@/types";
import type { CoachContext } from "./coach-engine";
import type { Research } from "./web-research";

const API_BASE = process.env.GEMINI_API_BASE || "https://generativelanguage.googleapis.com/v1beta";

/** Default free-tier text model for new Google AI Studio keys (Dec 2026). */
export const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
export const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL || "gemini-flash-lite-latest";

/** Built-in free-tier fallbacks, in order, after the env-configured models. */
const BUILTIN_FREE_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite"];

export function geminiModelChain(): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of [GEMINI_MODEL, GEMINI_FALLBACK_MODEL, ...BUILTIN_FREE_MODELS]) {
    const name = (m || "").trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push(name);
  }
  return out;
}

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

export interface GeminiResult {
  text: string;
  sources: Source[];
  queries: string[];
  model: string;
}

export async function streamGemini(opts: {
  ctx: CoachContext;
  mode?: "context";
  research?: Research;
  length?: LengthMode;
  onDelta?: (text: string) => void;
  timeoutMs?: number;
}): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no key");

  const system = buildSystemPrompt(opts.ctx, "context", opts.length);
  const userText = opts.research
    ? `${contextBlock(opts.research)}\n\nMY QUESTION: ${opts.ctx.userMessage}`
    : opts.ctx.userMessage;

  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [...historyToContents(opts.ctx.history), { role: "user", parts: [{ text: userText }] }],
    // Plenty of room for a 450–750 word reply. No google_search tool — that is paid on Gemini 3.x free-tier keys.
    generationConfig: { temperature: 0.9, maxOutputTokens: 4096 },
  };

  let lastError = new Error("no free Gemini model available");
  const models = geminiModelChain();
  for (const model of models) {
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
        lastError = new Error(`gemini ${model} ${res.status}: ${err.slice(0, 180)}`);
        console.error("[gemini]", lastError.message);
        // 404 (retired model) / 429 (quota, including paid-only tools) → try the next free model.
        continue;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let text = "";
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
      if (!text.trim()) {
        lastError = new Error(`gemini ${model} empty response`);
        console.error("[gemini]", lastError.message);
        continue;
      }
      return {
        text,
        sources: opts.research?.sources ?? [],
        queries: [],
        model,
      };
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.error("[gemini]", model, lastError.message);
      continue;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastError;
}
