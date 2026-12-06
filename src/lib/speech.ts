"use client";

/**
 * Read-aloud engine on the free browser Web Speech API.
 * - chunks long text by sentence (Chrome cuts long utterances) and chains them
 * - word highlight via `boundary` events, with a timing-estimate fallback for
 *   engines that never emit word boundaries (many Android voices)
 * - pause = cancel + resume from the current word (reliable on mobile)
 */
import { create } from "zustand";
import type { MentorId } from "@/types";

export type SpeechStatus = "idle" | "playing" | "paused";

interface SpeechState {
  activeId: string | null;
  status: SpeechStatus;
  charIndex: number;
  rate: number;
  setRate: (r: number) => void;
}

export const RATES = [0.8, 1, 1.25, 1.5];
const RATE_KEY = "pop-wisdom-voice-rate";

export const useSpeech = create<SpeechState>()((set) => ({
  activeId: null,
  status: "idle",
  charIndex: -1,
  rate: 1,
  setRate: (r) => {
    set({ rate: r });
    try {
      localStorage.setItem(RATE_KEY, String(r));
    } catch {
      /* ignore */
    }
    // apply live: restart from the current word
    const s = useSpeech.getState();
    if (s.status === "playing" && current) {
      const from = s.charIndex >= 0 ? s.charIndex : 0;
      speak(current.id, current.text, current.mentorId, from);
    }
  },
}));

export function loadSavedRate() {
  try {
    const r = Number(localStorage.getItem(RATE_KEY));
    if (RATES.includes(r)) useSpeech.setState({ rate: r });
  } catch {
    /* ignore */
  }
}

export function speechSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof window.SpeechSynthesisUtterance !== "undefined"
  );
}

/* ----------------------------- voices ----------------------------- */

interface VoiceProfile {
  gender: "m" | "f";
  langs: string[];
  pitch: number;
  rate: number;
}

const PROFILES: Record<MentorId, VoiceProfile> = {
  onizuka: { gender: "m", langs: ["en-US"], pitch: 1.05, rate: 1.08 },
  tyrion: { gender: "m", langs: ["en-GB", "en-IE"], pitch: 1.05, rate: 1.02 },
  walter: { gender: "m", langs: ["en-US"], pitch: 0.82, rate: 0.95 },
  gandhi: { gender: "m", langs: ["en-IN", "en-GB"], pitch: 1.0, rate: 0.92 },
  hannibal: { gender: "m", langs: ["en-GB", "en-AU"], pitch: 0.85, rate: 0.97 },
  casanova: { gender: "m", langs: ["en-GB", "en-US"], pitch: 1.0, rate: 1.0 },
  holmes: { gender: "m", langs: ["en-GB"], pitch: 1.0, rate: 1.1 },
  musashi: { gender: "m", langs: ["en-US", "en-GB"], pitch: 0.88, rate: 0.92 },
  yoda: { gender: "m", langs: ["en-US", "en-GB"], pitch: 0.7, rate: 0.88 },
  cleopatra: { gender: "f", langs: ["en-GB", "en-US"], pitch: 1.0, rate: 0.98 },
  odysseus: { gender: "m", langs: ["en-AU", "en-GB"], pitch: 0.95, rate: 1.0 },
  curie: { gender: "f", langs: ["en-GB", "en-US"], pitch: 1.05, rate: 1.0 },
  "bruce-lee": { gender: "m", langs: ["en-US"], pitch: 1.0, rate: 1.05 },
  atticus: { gender: "m", langs: ["en-US"], pitch: 0.9, rate: 0.92 },
};

const DEFAULT_PROFILE: VoiceProfile = { gender: "m", langs: ["en-US", "en-GB"], pitch: 1, rate: 1 };

const FEMALE =
  /female|woman|aria|jenny|samantha|zira|karen|moira|tessa|sonia|libby|serena|victoria|susan|hazel|heera|veena|allison|ava|joanna|kendra|salli|emma|olivia|natasha|clara|michelle|sara|fiona|kate|catherine|martha|nora|amy|ana\b|elsa|neerja|swara|google uk english female|google us english/i;
const MALE =
  /\bmale\b|guy|davis|ryan|daniel|alex\b|fred|arthur|george|thomas|oliver|rishi|aaron|tom\b|christopher|eric|roger|steffan|william|brian|matthew|prabhat|ravi|liam|connor|google uk english male|lee\b|gordon|reed|rocko|evan|nathan/i;
const NOVELTY =
  /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|junior|ralph|kathy|princess|eddy|flo|grandma|grandpa|sandy|shelley|reed/i;

let voices: SpeechSynthesisVoice[] = [];
function refreshVoices() {
  if (!speechSupported()) return;
  voices = window.speechSynthesis.getVoices();
}
if (typeof window !== "undefined" && speechSupported()) {
  refreshVoices();
  try {
    window.speechSynthesis.addEventListener("voiceschanged", refreshVoices);
  } catch {
    /* old Safari */
  }
}

function pickVoice(p: VoiceProfile): SpeechSynthesisVoice | undefined {
  if (!voices.length) refreshVoices();
  let best: SpeechSynthesisVoice | undefined;
  let bestScore = -Infinity;
  for (const v of voices) {
    const lang = v.lang.replace("_", "-");
    if (!/^en/i.test(lang)) continue;
    let s = 0;
    const li = p.langs.findIndex((l) => lang.toLowerCase() === l.toLowerCase());
    if (li >= 0) s += 6 - li;
    if (/natural|neural|online/i.test(v.name)) s += 9;
    if (/premium|enhanced/i.test(v.name)) s += 6;
    if (/google/i.test(v.name)) s += 4;
    if (NOVELTY.test(v.name) && !/natural|online/i.test(v.name)) s -= 25;
    const isF = FEMALE.test(v.name);
    const isM = MALE.test(v.name) && !/female/i.test(v.name);
    if (p.gender === "f" ? isF : isM) s += 5;
    if (p.gender === "f" ? isM : isF && !isM) s -= 4;
    if (v.default) s += 0.5;
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return best;
}

/* ----------------------------- playback ----------------------------- */

interface Chunk {
  start: number;
  text: string;
}

let gen = 0;
let current: { id: string; text: string; mentorId?: MentorId } | null = null;
let estTimer: ReturnType<typeof setInterval> | null = null;
let watchdog: ReturnType<typeof setTimeout> | null = null;

function clearTimers() {
  if (estTimer) clearInterval(estTimer);
  if (watchdog) clearTimeout(watchdog);
  estTimer = null;
  watchdog = null;
}

export function chunkText(text: string, from = 0, max = 220): Chunk[] {
  const chunks: Chunk[] = [];
  const re = /[^.!?\n]+(?:[.!?]+["”’)]?|\n|$)\s*/g;
  let cur: Chunk | null = null;
  const sub = text.slice(from);
  for (const m of Array.from(sub.matchAll(re))) {
    if (!m[0]) continue;
    const start = from + (m.index ?? 0);
    let piece = m[0];
    let pStart = start;
    // split very long sentences at commas / spaces
    while (piece.length > max) {
      let cut = piece.lastIndexOf(", ", max);
      if (cut < max / 3) cut = piece.lastIndexOf(" ", max);
      if (cut <= 0) cut = max;
      const head = piece.slice(0, cut + 1);
      if (cur) {
        chunks.push(cur);
        cur = null;
      }
      chunks.push({ start: pStart, text: head });
      pStart += head.length;
      piece = piece.slice(cut + 1);
    }
    if (cur && cur.text.length + piece.length <= max && !/\n\s*$/.test(cur.text)) {
      cur.text += piece;
    } else {
      if (cur) chunks.push(cur);
      cur = { start: pStart, text: piece };
    }
  }
  if (cur) chunks.push(cur);
  return chunks.filter((c) => c.text.trim().length > 0);
}

export function speak(id: string, text: string, mentorId?: MentorId, fromChar = 0) {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  const myGen = ++gen;
  clearTimers();
  if (synth.speaking || synth.pending) synth.cancel();
  synth.resume?.();
  current = { id, text, mentorId };

  // snap to a word start
  let from = Math.max(0, Math.min(fromChar, text.length));
  while (from > 0 && /\S/.test(text[from - 1])) from--;
  const chunks = chunkText(text, from);
  if (!chunks.length) {
    stopSpeaking();
    return;
  }
  const profile = (mentorId && PROFILES[mentorId]) || DEFAULT_PROFILE;
  const voice = pickVoice(profile);
  const userRate = useSpeech.getState().rate;
  const rate = Math.min(2, Math.max(0.5, profile.rate * userRate));
  useSpeech.setState({ activeId: id, status: "playing", charIndex: chunks[0].start });

  const play = (i: number) => {
    if (myGen !== gen) return;
    if (i >= chunks.length) {
      stopSpeaking();
      return;
    }
    const chunk = chunks[i];
    const u = new SpeechSynthesisUtterance(chunk.text);
    u.lang = voice?.lang || "en-US";
    if (voice) {
      try {
        u.voice = voice;
      } catch {
        /* some engines reject stale voice objects */
      }
    }
    u.rate = rate;
    u.pitch = profile.pitch;
    let gotBoundary = false;
    let startedAt = 0;
    let finished = false;
    const next = () => {
      if (finished || myGen !== gen) return;
      finished = true;
      clearTimers();
      play(i + 1);
    };

    u.onstart = () => {
      if (myGen !== gen) return;
      startedAt = Date.now();
      useSpeech.setState({ charIndex: chunk.start });
      // fallback: estimate position if no word boundaries arrive
      if (estTimer) clearInterval(estTimer);
      estTimer = setInterval(() => {
        if (myGen !== gen || gotBoundary) return;
        const elapsed = Date.now() - startedAt;
        if (elapsed < 500) return;
        const cps = 14.5 * rate; // ~ chars per second of typical TTS
        const pos = Math.min(chunk.text.length - 1, Math.floor((elapsed / 1000) * cps));
        useSpeech.setState({ charIndex: chunk.start + Math.max(0, pos) });
      }, 120);
      // watchdog: some engines never fire onend
      if (watchdog) clearTimeout(watchdog);
      watchdog = setTimeout(next, Math.max(4000, (chunk.text.length / (11 * rate)) * 1000 + 4000));
    };
    u.onboundary = (e: SpeechSynthesisEvent) => {
      if (myGen !== gen) return;
      if (e.name && e.name !== "word") return;
      gotBoundary = true;
      useSpeech.setState({ charIndex: chunk.start + e.charIndex });
    };
    u.onend = next;
    u.onerror = (e: SpeechSynthesisErrorEvent) => {
      if (e.error === "interrupted" || e.error === "canceled") return;
      next();
    };
    synth.speak(u);
  };
  play(0);
}

export function pauseSpeaking() {
  if (!speechSupported()) return;
  gen++;
  clearTimers();
  window.speechSynthesis.cancel();
  useSpeech.setState({ status: "paused" });
}

export function resumeSpeaking() {
  if (!current) return;
  const { charIndex } = useSpeech.getState();
  speak(current.id, current.text, current.mentorId, Math.max(0, charIndex));
}

export function stopSpeaking() {
  gen++;
  clearTimers();
  if (speechSupported()) window.speechSynthesis.cancel();
  current = null;
  useSpeech.setState({ activeId: null, status: "idle", charIndex: -1 });
}
