import { MENTORS, getMentor } from "@/data/mentors";
import type {
  ReplyEngine,
  Source,
  ChatMessage,
  Energy,
  Goal,
  MentorId,
  MentorPersona,
  Mood,
} from "@/types";

function pick<T>(arr: T[], seed?: number): T {
  if (!arr.length) throw new Error("empty array");
  const i =
    seed !== undefined
      ? Math.abs(seed) % arr.length
      : Math.floor(Math.random() * arr.length);
  return arr[i];
}

function hashSeed(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function fillTemplate(
  template: string,
  ctx: { goal?: Goal; mood?: Mood; energy?: Energy; topic?: string }
): string {
  return template
    .replace(/\{goal\}/g, ctx.goal ?? "growth")
    .replace(/\{mood\}/g, ctx.mood ?? "restless")
    .replace(/\{energy\}/g, ctx.energy ?? "steady")
    .replace(/\{topic\}/g, ctx.topic ?? "this");
}

export interface CoachContext {
  mentorId: MentorId;
  userMessage: string;
  mood?: Mood;
  goal?: Goal;
  energy?: Energy;
  history?: ChatMessage[];
}

export interface CoachReply {
  content: string;
  microChallenge: string;
  sceneBeat?: string;
  source: "local" | "llm";
  engine?: ReplyEngine;
  sources?: Source[];
  query?: string;
  /** Gemini model id when engine is gemini / gemini-context. */
  model?: string;
}

function inferTopic(message: string): string {
  const m = message.toLowerCase();
  if (/job|career|boss|interview|promot|work/.test(m)) return "work";
  if (/love|date|partner|friend|relationship|family/.test(m)) return "relationships";
  if (/money|broke|debt|salary|rich|finance/.test(m)) return "money";
  if (/fear|anxious|worry|stress|panic/.test(m)) return "fear";
  if (/creat|art|write|idea|block/.test(m)) return "creativity";
  if (/lead|team|manage|influence/.test(m)) return "leadership";
  if (/confiden|impost|shy|awkward/.test(m)) return "confidence";
  return "life";
}

function energyFlavor(energy: Energy | undefined, mentor: MentorPersona): string {
  switch (energy) {
    case "tough-love":
      return pick([
        "No sugarcoating:",
        "Straight talk:",
        "Here's the hard truth:",
      ]);
    case "warm":
      return pick([
        "Gently now:",
        "With care:",
        "I'm with you on this:",
      ]);
    case "witty":
      return pick([
        "Permit me a sharper angle:",
        "With a raised eyebrow:",
        "Let's cut cleverly:",
      ]);
    case "warrior":
      return pick([
        "On your feet:",
        "Battle stance:",
        "Steel yourself:",
      ]);
    default:
      return pick(mentor.catchphrases).split(".")[0] + ".";
  }
}

/** Local template coach — works with zero API keys */
export function composeLocalReply(ctx: CoachContext): CoachReply {
  const mentor = getMentor(ctx.mentorId);
  if (!mentor) {
    return {
      content: "Your mentor seems momentarily lost in another timeline. Try again.",
      microChallenge: "Take three deep breaths and restate your question.",
      source: "local",
    };
  }

  const seed = hashSeed(ctx.userMessage + ctx.mentorId + Date.now().toString().slice(0, -4));
  const topic = inferTopic(ctx.userMessage);
  const hook = pick(mentor.hooks, seed);
  const advice = fillTemplate(pick(mentor.adviceTemplates, seed + 1), {
    goal: ctx.goal,
    mood: ctx.mood,
    energy: ctx.energy,
    topic,
  });
  const flavor = energyFlavor(ctx.energy, mentor);
  const framework = pick(mentor.frameworks, seed + 2);
  const challenge = pick(mentor.challenges, seed + 3);
  const sceneBeat =
    Math.random() > 0.35 ? pick(mentor.sceneBeats, seed + 4) : undefined;
  const catchphrase = pick(mentor.catchphrases, seed + 5);

  // Reflect a scrap of the user's words for specificity
  const snippet = ctx.userMessage.trim().slice(0, 80);
  const reflection =
    snippet.length > 12
      ? `You said: “${snippet}${ctx.userMessage.length > 80 ? "…" : ""}” — noted.`
      : `I heard you. Let's work it.`;

  const content = [
    hook,
    "",
    reflection,
    "",
    `${flavor} ${advice}`,
    "",
    `Framework: **${framework}**`,
    "",
    `_${catchphrase}_`,
  ].join("\n");

  return {
    content,
    microChallenge: challenge,
    sceneBeat,
    source: "local",
  };
}

export function recommendMentors(
  mood?: Mood,
  goal?: Goal,
  energy?: Energy
): MentorId[] {
  const scored = MENTORS.map((m) => {
    let score = 0;
    if (goal && m.goals.includes(goal)) score += 3;
    if (energy && m.energies.includes(energy)) score += 2;
    // mood soft matching
    if (mood === "anxious" && (m.id === "gandhi" || m.id === "yoda" || m.id === "atticus"))
      score += 2;
    if (mood === "ambitious" && (m.id === "walter" || m.id === "hannibal" || m.id === "cleopatra"))
      score += 2;
    if (mood === "heartbroken" && (m.id === "onizuka" || m.id === "casanova" || m.id === "odysseus"))
      score += 2;
    if (mood === "stuck" && (m.id === "holmes" || m.id === "musashi" || m.id === "bruce-lee"))
      score += 2;
    if (mood === "curious" && (m.id === "curie" || m.id === "holmes" || m.id === "tyrion"))
      score += 2;
    if (mood === "tired" && (m.id === "gandhi" || m.id === "yoda" || m.id === "odysseus"))
      score += 2;
    if (mood === "fired-up" && (m.id === "onizuka" || m.id === "bruce-lee" || m.id === "hannibal"))
      score += 2;
    score += Math.random() * 0.5;
    return { id: m.id, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 3).map((s) => s.id as MentorId);
}

export function getDailyWisdom(date = new Date()): {
  mentorId: MentorId;
  quote: string;
  lesson: string;
} {
  const dayIndex = Math.floor(date.getTime() / 86400000);
  const mentor = MENTORS[dayIndex % MENTORS.length];
  const quote = mentor.dailyQuotes[dayIndex % mentor.dailyQuotes.length];
  const lesson = mentor.ethos;
  return { mentorId: mentor.id, quote, lesson };
}

export const PROMPT_CHIPS = [
  "I keep procrastinating on something important",
  "Help me prepare for a hard conversation",
  "I feel like an impostor at work",
  "How do I rebuild confidence after a failure?",
  "I need grit for a long grind ahead",
  "Give me a creative unblock",
  "I'm stuck between two choices",
  "Teach me to lead without being a jerk",
];
