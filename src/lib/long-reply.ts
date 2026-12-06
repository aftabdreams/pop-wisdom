/**
 * Keyless long-form coach: weaves real web facts (from web-research) into an
 * in-character, structured reply. Works with zero API keys.
 */
import { getMentor } from "@/data/mentors";
import type { MentorPersona } from "@/types";
import type { CoachContext, CoachReply } from "./coach-engine";
import { composeLocalReply } from "./coach-engine";
import type { Research, ResearchFact } from "./web-research";

type Playbook = { insight: string; steps: [string, string][] };

const PLAYBOOKS: Record<string, Playbook> = {
  procrastination: {
    insight:
      "Procrastination is rarely laziness. It is mood repair: your brain dodges the bad feeling a task gives you, not the task itself. So the fix is to make starting feel smaller and safer, not to wait for motivation.",
    steps: [
      ["Name the dreaded part", "Write the single sub-task you're avoiding in one sentence. Vague tasks breed avoidance."],
      ["Shrink it to 10 minutes", "Commit only to a 10-minute sprint. Starting is the hardest part; momentum does the rest."],
      ["Remove one source of friction", "Close the tabs, silence the phone, open the file tonight so tomorrow begins with it already on screen."],
      ["Use an if-then plan", "\"If it's 9:00, then I open the doc.\" These implementation intentions are one of the best-studied tricks for follow-through."],
      ["Forgive yesterday", "Self-forgiveness for past delay predicts less delay next time. Guilt isn't fuel; it's more avoidance."],
    ],
  },
  confidence: {
    insight:
      "Confidence is not a feeling you wait for. It is evidence you collect. Every small promise you keep to yourself is a receipt your brain files under \"I can handle this\".",
    steps: [
      ["Keep a proof log", "Write down three wins every night, however small. You're training your brain's evidence file."],
      ["Act before you feel ready", "Do the thing at 70% readiness. Feeling ready usually shows up after you act, not before."],
      ["Fix your posture and pace", "Speak slower, pause longer, take up your space. Others read calm as competence, and so does your own nervous system."],
      ["Reframe the nerves", "Call your nerves \"excitement\". It's the same arousal, pointed forward instead of at threat."],
      ["Find one ally", "Tell one trusted person your goal. Being seen raises follow-through and lowers shame."],
    ],
  },
  work: {
    insight:
      "Careers reward people who make themselves visibly useful on problems that matter to whoever holds the budget. Talent you don't show and outcomes you don't name stay invisible.",
    steps: [
      ["Map the real scoreboard", "Ask your manager or a mentor: \"What would make this a great year for you?\" Then work to that, not to your guess."],
      ["Ship one visible win in 30 days", "Pick a small, measurable outcome and finish it. Then share it in a crisp three-line update."],
      ["Build your bench", "Have one coffee a week with someone outside your team. Opportunities travel through weak ties."],
      ["Write your brag doc", "Log results with numbers as they happen. It's your ammunition for reviews, raises and interviews."],
      ["Learn one adjacent skill", "Spend 20 minutes a day on the skill one level above your role. Today's stretch is tomorrow's job description."],
    ],
  },
  money: {
    insight:
      "Money is mostly behaviour. The gap between people who build wealth and people who don't is less about income than about automation, avoiding high-interest debt, and time in the market.",
    steps: [
      ["Know your number", "Track every expense for 14 days. You can't steer what you can't see."],
      ["Automate first", "Move a fixed amount to savings the day you get paid. Pay yourself before the world bills you."],
      ["Kill expensive debt", "List debts by interest rate and attack the highest one. Credit-card interest beats almost any investment return, in the wrong direction."],
      ["Build a buffer", "Aim for one month of expenses in an emergency fund, then three. A buffer turns a crisis into an inconvenience."],
      ["Grow the top line", "Ask for the raise, price the side project, learn the skill. You can only cut costs so far; you can always earn more."],
    ],
  },
  fear: {
    insight:
      "Anxiety shrinks when you face it in doses and grows when you dodge it. Avoidance feels like relief today and costs you freedom tomorrow.",
    steps: [
      ["Name it precisely", "Write the exact fear in one sentence. Labelling an emotion measurably calms the brain's alarm system."],
      ["Breathe on purpose", "Do 5 slow breaths with a longer exhale (4 in, 6 out). It tells your nervous system the tiger isn't real."],
      ["Build a fear ladder", "List 5 versions of the scary thing, mildest to hardest. Climb one rung this week."],
      ["Schedule worry time", "Give worries a 15-minute slot each day. Outside it, write them down and postpone them."],
      ["Talk to someone", "If anxiety is hijacking your days, a doctor or therapist is a strength move, not a weakness."],
    ],
  },
  creativity: {
    insight:
      "Creative blocks usually come from judging while you make. Generation and editing are different modes; run them at different times and the block loosens.",
    steps: [
      ["Make it bad on purpose", "Produce a deliberately terrible first draft in 15 minutes. Quantity unlocks quality."],
      ["Change your inputs", "Consume something outside your field today: a museum, a documentary, a different genre."],
      ["Constrain yourself", "Set a hard limit (3 colours, 100 words, 1 hour). Constraints force novel solutions."],
      ["Walk it out", "Take a 20-minute walk without your phone. Walking measurably boosts divergent thinking."],
      ["Ship small, often", "Publish or show one tiny piece weekly. Feedback beats perfectionism."],
    ],
  },
  leadership: {
    insight:
      "People don't follow titles; they follow clarity, consistency and care. The best leaders make the goal obvious, make it safe to speak up, and take the blame while giving away the credit.",
    steps: [
      ["Clarify the mission", "Say the team's one priority in a sentence everyone could repeat."],
      ["Listen first, decide second", "In your next meeting, speak last. Ask: \"What am I missing?\""],
      ["Make it safe to fail", "Publicly thank someone for raising a problem early. Psychological safety is the top predictor of team performance."],
      ["Run 1:1s", "Give each person 30 minutes every two weeks about them, not the project."],
      ["Model the standard", "Do the unglamorous task yourself once. Culture is what you tolerate and what you demonstrate."],
    ],
  },
  relationships: {
    insight:
      "Strong relationships run on small, repeated moments of attention more than grand gestures. Say what's true, kindly, and keep turning toward the other person instead of away.",
    steps: [
      ["Turn toward bids", "When someone shares something small, engage. Those micro-moments compound into trust."],
      ["Use \"I\" statements", "Say \"I felt X when Y happened\" instead of \"You always...\". It invites repair instead of defence."],
      ["Listen to understand", "Repeat back what you heard before you respond. Most fights are two people defending against misreadings."],
      ["Protect shared time", "Schedule one phone-free hour together this week."],
      ["Know your boundaries", "Decide in advance what you will and won't accept, and say it calmly before resentment builds."],
    ],
  },
  negotiation: {
    insight:
      "Negotiation rewards preparation and calm, not boldness alone. Whoever brings evidence of value, a clear number and a walk-away alternative usually sets the terms. And the people who never ask leave the most money on the table.",
    steps: [
      ["Gather market data", "Look up the pay range for your role and city on two or three salary sites, and ask peers you trust."],
      ["Build your value case", "List three results with numbers: revenue, time saved, problems solved. Lead with impact, not need."],
      ["Know your BATNA", "Your best alternative if they say no is your real leverage. Strengthen it before you ask."],
      ["Anchor first, and specific", "Name a precise number at the top of your researched range. Specific anchors are taken more seriously than round ones."],
      ["Rehearse the silence", "State your ask, then stop talking. If the answer is \"not now\", ask: \"What would need to be true in 3 months?\" and get it in writing."],
    ],
  },
  decision: {
    insight:
      "Most big decisions are more reversible than they feel. The real cost is usually the time you spend frozen, not the option you pick.",
    steps: [
      ["Ask: one-way or two-way door?", "If you can undo it, decide fast. Save deep deliberation for the irreversible ones."],
      ["Run the 10/10/10 test", "How will you feel about each option in 10 minutes, 10 months and 10 years?"],
      ["Do a pre-mortem", "Imagine it's a year from now and the choice failed. Why? Fix those risks up front."],
      ["Set a deadline", "Pick a decision date and tell someone. Open-ended deliberation becomes paralysis."],
      ["Test before you leap", "Run a small, cheap experiment of each option this month before you commit fully."],
    ],
  },
  grit: {
    insight:
      "Grit is passion plus perseverance over years, and it's built, not born. People who last treat the long grind as a series of small, winnable days.",
    steps: [
      ["Connect to the why", "Write why this matters in one paragraph and read it when motivation dips."],
      ["Track streaks, not outcomes", "Mark an X for every day you show up. Don't break the chain."],
      ["Practise deliberately", "Pick one weakness and work it with focused effort and feedback, not just repetition."],
      ["Plan for bad days", "Define your minimum viable day, the smallest version that still counts."],
      ["Recover like a pro", "Sleep, food and rest are part of the training. Burnout is not a badge."],
    ],
  },
  life: {
    insight:
      "Big change rarely comes from one heroic leap. It comes from clear priorities, small daily actions, and the courage to drop what doesn't serve you.",
    steps: [
      ["Name the target", "Write the one outcome that would make the next 90 days a win."],
      ["Audit your week", "Look at your calendar. Does it reflect that priority? Cut or delegate one thing that doesn't."],
      ["Design a tiny habit", "Attach a 2-minute action to something you already do daily."],
      ["Find your people", "Spend more time with one person who is already living the change you want."],
      ["Review weekly", "Every Sunday, 15 minutes: what worked, what didn't, what's next."],
    ],
  },
};

function playbookFor(message: string, concepts: string[]): Playbook {
  const m = (message + " " + concepts.join(" ")).toLowerCase();
  if (/procrastinat|putting off|delay/.test(m)) return PLAYBOOKS.procrastination;
  if (/raise|salary|negotiat|pay rise|offer letter/.test(m)) return PLAYBOOKS.negotiation;
  if (/choice|choose|decid|decision|stuck between|crossroad|paralysis|should i (leave|quit|move|take|stay)|or should/.test(m)) return PLAYBOOKS.decision;
  if (/grit|grind|persever|give up|quit|resilien|fail|setback/.test(m)) return PLAYBOOKS.grit;
  if (/creat|writer|idea|block|art/.test(m)) return PLAYBOOKS.creativity;
  if (/lead|team|manag/.test(m)) return PLAYBOOKS.leadership;
  if (/money|debt|broke|salary|financ|invest|budget|rich/.test(m)) return PLAYBOOKS.money;
  if (/anx|fear|panic|worr|stress|scared/.test(m)) return PLAYBOOKS.fear;
  if (/love|date|partner|friend|relationship|family|conversation|breakup|conflict|assertive|lonel/.test(m)) return PLAYBOOKS.relationships;
  if (/impost|confiden|shy|awkward|self-esteem|public speaking|glossophobia/.test(m)) return PLAYBOOKS.confidence;
  if (/job|career|boss|interview|promot|work|office|entrepreneur|business/.test(m)) return PLAYBOOKS.work;
  return PLAYBOOKS.life;
}

function seedPick<T>(arr: T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function firstName(m: MentorPersona) {
  if (m.id === "yoda") return "Yoda";
  if (m.id === "gandhi") return "Gandhi";
  return m.name.split(" ")[0];
}

const FACT_LEADS: Record<ResearchFact["kind"], string[]> = {
  wikipedia: ["The record shows:", "Here's what the encyclopedia knows:", "Ground truth:"],
  research: ["Science weighs in:", "Researchers have studied this:", "From the lab:"],
  discussion: ["Live pulse from the builders:", "What people are debating right now:", "Fresh from the trenches:"],
  answer: ["Quick answer from the web:", "The web's short version:"],
  web: ["Fresh from the web:", "Current reporting:"],
};

/** Build the long, sourced, in-character reply. */
export function composeResearchedReply(ctx: CoachContext, research: Research): CoachReply {
  const mentor = getMentor(ctx.mentorId);
  const base = composeLocalReply(ctx);
  if (!mentor) return base;

  const seed = hash(ctx.userMessage + mentor.id);
  const name = firstName(mentor);
  const hook = seedPick(mentor.hooks, seed);
  const catchphrase = seedPick(mentor.catchphrases, seed + 5);
  const framework = seedPick(mentor.frameworks, seed + 2);
  const advice = seedPick(mentor.adviceTemplates, seed + 1)
    .replace(/\{goal\}/g, ctx.goal ?? "growth")
    .replace(/\{mood\}/g, ctx.mood ?? "restless")
    .replace(/\{energy\}/g, ctx.energy ?? "steady")
    .replace(/\{topic\}/g, research.concepts[0]?.toLowerCase() ?? "this");
  const playbook = playbookFor(ctx.userMessage, research.concepts);
  const challenge = base.microChallenge;

  const q = ctx.userMessage.trim().replace(/\s+/g, " ");
  const quoted = q.length > 140 ? q.slice(0, 140).replace(/\s+\S*$/, "") + "…" : q;

  const lines: string[] = [];
  lines.push(`**${hook}**`);
  lines.push("");
  const endP = /[.!?…]$/.test(quoted) ? "" : ".";
  lines.push(`You asked: “${quoted}${endP}” I went and checked what the world actually knows about it. Here's my verdict.`);
  lines.push("");
  lines.push(`## ${name}'s take`);
  lines.push(advice);
  lines.push("");
  lines.push(
    `My whole life comes down to this: ${mentor.ethos.charAt(0).toLowerCase()}${mentor.ethos.slice(1)} I live by ${mentor.values
      .slice(0, 3)
      .join(", ")}, and that's exactly the lens for your situation. ${playbook.insight}`
  );
  if (research.mentorFact) {
    lines.push("");
    lines.push(
      `And if you're wondering why you should listen to me: ${research.mentorFact.text} [${research.mentorFact.n}] My signature move here is **${mentor.signatureMove.split(" — ")[0]}**: ${
        mentor.signatureMove.split(" — ")[1] ?? mentor.signatureMove
      }`
    );
  } else {
    lines.push("");
    lines.push(`My signature move here: **${mentor.signatureMove}**`);
  }

  if (research.facts.length) {
    lines.push("");
    lines.push("## What the world actually knows");
    research.facts.slice(0, 6).forEach((f, i) => {
      if (f.kind === "wikipedia") {
        lines.push(`- **${f.title}:** ${f.text} [${f.n}]`);
      } else {
        const lead = seedPick(FACT_LEADS[f.kind], seed + i);
        const title = f.kind === "research" || f.kind === "discussion" ? `“${f.title}”` : `${f.title}:`;
        lines.push(`- **${lead}** ${title} ${f.kind === "research" || f.kind === "discussion" ? "— " : ""}${f.text} [${f.n}]`);
      }
    });
    lines.push("");
    lines.push(
      `Notice the pattern? The evidence and my experience point the same way: this is solvable, but only with deliberate action, not more thinking.`
    );
  }

  lines.push("");
  lines.push("## Your battle plan");
  playbook.steps.forEach(([title, body], i) => {
    lines.push(`${i + 1}. **${title}.** ${body}`);
  });
  lines.push(`${playbook.steps.length + 1}. **Run it through my framework.** ${framework}. Apply it to your situation tonight, on paper.`);

  lines.push("");
  lines.push("## Today's micro-challenge");
  lines.push(challenge);
  lines.push("");
  lines.push(`_${catchphrase}_`);

  return {
    content: lines.join("\n"),
    microChallenge: challenge,
    sceneBeat: base.sceneBeat,
    source: "local",
    engine: "web",
    sources: research.sources,
    query: research.query,
  };
}
