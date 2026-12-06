# Pop Wisdom

**Entertaining first. Unexpectedly profound.**

Pop Wisdom is a mobile-first life-coaching web app where you get advice from pop-culture mentors—real and fictional—each with a distinct voice, ethos, and signature coaching move.

Tone: fun on the surface, then a clean cut of useful truth. Dark or morally complex characters are ethically reframed (strategy, discipline, ambition—never romanticized harm).

## Mentors (14)

| Mentor | Lane |
|--------|------|
| Eikichi Onizuka | Tough-love loyalty & second chances |
| Tyrion Lannister | Wit, strategy, self-acceptance |
| Walter White *(ethically reframed)* | Craft mastery & discipline |
| Mahatma Gandhi | Quiet integrity & satyagraha |
| Hannibal Barca | Audacious strategy |
| Giacomo Casanova *(charm, not predation)* | Presence & confidence |
| Sherlock Holmes | Observation & clarity |
| Miyamoto Musashi | Daily mastery |
| Yoda | Unlearn / do |
| Cleopatra VII | Narrative & soft power |
| Odysseus | Cunning endurance |
| Marie Curie | Curious rigor |
| Bruce Lee | Be water |
| Atticus Finch | Moral courage |

Avatars are stylized SVG abstracts—**no celebrity photos**.

## Features

1. **Onboarding (~60s)** — mood → goal → energy → 3 recommended mentors → pick primary  
2. **Mentor roster** — gallery with ethos, tags, signature move  
3. **Chat coaching (live + long-form)** — every question triggers a web search; the mentor answers in character with a 400–800 word game plan: hook → mentor's take → real facts with inline citations `[1][2]` → step-by-step battle plan → today's micro-challenge. Clickable **Sources** under every reply, live "Searching the web…" status, streaming text, local persistence  
8. **Read aloud with highlight** — 🔊 on every mentor reply and the Daily Wisdom card. A voice narrates while the word being spoken is highlighted and kept in view. Pause / Resume / Stop, speed 0.8×–1.5×, a distinct voice/pitch per mentor  
4. **Daily Wisdom** — quote/lesson, streak, prompt chips, share card  
5. **Challenges / quests** — completion tracking  
6. **Council mode** — 2–3 mentors answer the same dilemma side-by-side  
7. **Share cards** — PNG export via `html-to-image`

## How replies are generated (100% free)

`/api/coach` streams NDJSON events (`status` → `sources` → `delta` → `done`) and picks the best free engine available:

| Tier | When | What happens |
|------|------|--------------|
| **1. Gemini + Google Search** | `GEMINI_API_KEY` set | `gemini-2.5-flash-lite` with the built-in `google_search` grounding tool writes a long in-character answer from *real-time* Google results. Grounding sources become clickable citations. |
| **2. Gemini over free research** | Tier 1 fails / quota hit | We fetch live facts ourselves (below) and a free ungrounded Gemini model (`gemini-flash-latest`) writes the answer citing them `[n]`. |
| **3. Keyless live research** | No key (default) | Live facts from **Wikipedia** (search + summaries), **DuckDuckGo Instant Answers**, **Crossref** (peer-reviewed studies + citation counts), **Hacker News** (recent discussions), and **Tavily** if `TAVILY_API_KEY` is set. They're woven into a long templated reply from the mentor persona packs plus topic playbooks (`src/lib/long-reply.ts`). |

If everything fails (offline, timeouts), the original local template engine still answers, so the chat never breaks. Council mode uses the same engine.

Persona packs live in `src/data/mentors.ts`. Dark or complex characters keep their ethical framing (`safetyNotes`) in every engine.

### Enable full Gemini mode (free, about 2 minutes)

1. Go to **https://aistudio.google.com/apikey** and sign in with a Google account → **Create API key** (no credit card needed).
2. **Vercel:** Project → **Settings → Environment Variables** → add `GEMINI_API_KEY` = your key (Production + Preview) → **Save** → **Deployments → … → Redeploy**.
3. **Locally:** `cp .env.example .env.local` and paste the key.

Staying free: the Gemini free tier is rate-limited (grounded search: ~500 requests/day for 2.5 Flash-Lite at time of writing). When the limit is hit, the app silently falls back to tiers 2–3. **Don't enable billing** on that Google Cloud project and you can never be charged. Optional: `TAVILY_API_KEY` from https://app.tavily.com (free tier).

## Read aloud

Uses the browser's built-in **Web Speech API** (`speechSynthesis`): free, no key, no server.

- Word highlight via `boundary` events (`charIndex`). For engines that don't emit word boundaries (many Android voices) it falls back to a timing estimate.
- Text is chunked by sentence and chained (Chrome cuts long utterances). Pause = stop + resume from the current word, which is reliable on mobile.
- Markdown and citation markers are never spoken. The parser (`src/lib/markdown.ts`) maps spoken offsets 1:1 to on-screen words.
- Prefers natural/neural voices (Edge "Online (Natural)", Google, Apple Enhanced/Premium) with a per-mentor gender, accent, pitch and rate (`src/lib/speech.ts`).
- Hidden automatically when the browser has no speech support. Voice quality depends on the device/OS voices installed.

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind CSS  
- Zustand + persist (guest profile, chats, streaks, quests)  
- Framer Motion, Lucide icons, `html-to-image`  
- Google Gemini REST (free tier) + Wikipedia / DuckDuckGo / Crossref / HN APIs, Web Speech API  
- No auth

## Run locally

```bash
cd pop-wisdom
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production build

```bash
npm run build
npm start
```

### Environment

See `.env.example`. All keys are optional; see "Enable full Gemini mode" above.

## Design

Dark cinematic aesthetic: ink blacks, parchment text, amber highlights, mentor-colored accents, film grain, Cormorant Garamond + DM Sans. Mobile-native bottom nav, safe-area padding, focus-visible outlines.

## Routes

| Path | Purpose |
|------|---------|
| `/` | Daily Wisdom home |
| `/onboarding` | 60s setup |
| `/mentors` | Roster gallery |
| `/mentors/[id]` | Mentor profile |
| `/chat` | Chat index |
| `/chat/[mentorId]` | Coaching thread |
| `/challenges` | Quests |
| `/council` | Multi-mentor dilemma |
| `/api/coach` | Live web-grounded coach (streams NDJSON; `stream:false` for JSON) |

## Privacy

All profile, chat, streak, and quest data stays in the browser (`localStorage` via Zustand persist). No accounts.

## License

Demo / portfolio project. Pop-culture characters are used transformatively for coaching personas; trademarks belong to their owners.
