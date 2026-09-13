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
3. **Chat coaching** — in-character hook + advice + micro-challenge + optional scene beat; local persistence  
4. **Daily Wisdom** — quote/lesson, streak, prompt chips, share card  
5. **Challenges / quests** — completion tracking  
6. **Council mode** — 2–3 mentors answer the same dilemma side-by-side  
7. **Share cards** — PNG export via `html-to-image`

## Content system (no API key required)

Demo works **fully offline of LLMs**:

- Rich mentor persona packs in TypeScript (`src/data/mentors.ts`)
- Local coach engine (`src/lib/coach-engine.ts`) composes replies from templates + user context
- Optional `OPENAI_API_KEY` enhances replies via `/api/coach` with graceful fallback to the local engine

## Stack

- Next.js 14 (App Router) + TypeScript + Tailwind CSS  
- Zustand + persist (guest profile, chats, streaks, quests)  
- Framer Motion, Lucide icons, `html-to-image`  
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

### Optional LLM

Create `.env.local`:

```bash
OPENAI_API_KEY=sk-...
```

Without the key, the local coach engine powers every reply.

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
| `/api/coach` | Optional LLM coach |

## Privacy

All profile, chat, streak, and quest data stays in the browser (`localStorage` via Zustand persist). No accounts.

## License

Demo / portfolio project. Pop-culture characters are used transformatively for coaching personas; trademarks belong to their owners.
