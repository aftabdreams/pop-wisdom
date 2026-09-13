import type { CoachContext, CoachReply } from "./coach-engine";
import { composeLocalReply } from "./coach-engine";
import { getMentor } from "@/data/mentors";

/**
 * Optional LLM enhancement. Falls back to local engine if no key / failure.
 * Called from API route so the key never hits the client.
 */
export async function composeEnhancedReply(
  ctx: CoachContext
): Promise<CoachReply> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return composeLocalReply(ctx);

  const mentor = getMentor(ctx.mentorId);
  if (!mentor) return composeLocalReply(ctx);

  try {
    const system = `You are ${mentor.name} (${mentor.title}), coaching in-character.
Voice: ${mentor.voice}
Values: ${mentor.values.join(", ")}
Ethos: ${mentor.ethos}
Taboos: ${mentor.taboos.join("; ")}
Safety: ${mentor.safetyNotes}
Respond with: 1) a hook in character 2) specific advice 3) one micro-challenge.
Keep under 220 words. Entertaining first, then profound. Never romanticize harm.
User mood: ${ctx.mood ?? "unknown"}; goal: ${ctx.goal ?? "growth"}; energy: ${ctx.energy ?? "balanced"}.`;

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.85,
        messages: [
          { role: "system", content: system },
          { role: "user", content: ctx.userMessage },
        ],
      }),
    });

    if (!res.ok) return composeLocalReply(ctx);
    const data = await res.json();
    const text: string = data.choices?.[0]?.message?.content ?? "";
    if (!text.trim()) return composeLocalReply(ctx);

    // Split challenge if present
    const challengeMatch = text.match(/(?:micro-?challenge|challenge)\s*[:—-]\s*(.+)/i);
    const microChallenge =
      challengeMatch?.[1]?.trim() ??
      mentor.challenges[Math.floor(Math.random() * mentor.challenges.length)];

    return {
      content: text,
      microChallenge,
      sceneBeat: mentor.sceneBeats[Math.floor(Math.random() * mentor.sceneBeats.length)],
      source: "llm",
    };
  } catch {
    return composeLocalReply(ctx);
  }
}
