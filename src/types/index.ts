export type Mood =
  | "stuck"
  | "anxious"
  | "ambitious"
  | "heartbroken"
  | "curious"
  | "tired"
  | "fired-up";

export type Goal =
  | "confidence"
  | "career"
  | "relationships"
  | "grit"
  | "creativity"
  | "money"
  | "leadership";

export type Energy = "tough-love" | "warm" | "witty" | "warrior";

export type MentorId =
  | "onizuka"
  | "tyrion"
  | "walter"
  | "gandhi"
  | "hannibal"
  | "casanova"
  | "holmes"
  | "musashi"
  | "yoda"
  | "cleopatra"
  | "odysseus"
  | "curie"
  | "bruce-lee"
  | "atticus";

export interface MentorPersona {
  id: MentorId;
  name: string;
  title: string;
  era: string;
  accent: string; // hex
  accentSecondary: string;
  tags: string[];
  ethos: string;
  signatureMove: string;
  voice: string;
  values: string[];
  catchphrases: string[];
  frameworks: string[];
  taboos: string[];
  safetyNotes: string;
  avatarPattern: "flame" | "lion" | "crystal" | "lotus" | "elephant" | "mask" | "magnifier" | "blade" | "orb" | "crown" | "ship" | "atom" | "fist" | "oak";
  goals: Goal[];
  energies: Energy[];
  hooks: string[];
  adviceTemplates: string[];
  challenges: string[];
  sceneBeats: string[];
  dailyQuotes: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "mentor";
  content: string;
  mentorId?: MentorId;
  timestamp: number;
  microChallenge?: string;
  sceneBeat?: string;
  /** Web sources backing the reply (shown as a clickable list). */
  sources?: Source[];
  /** Which engine wrote the reply. Absent on legacy (short template) messages. */
  engine?: ReplyEngine;
  /** The web search query used for this reply. */
  query?: string;
}

export type ReplyEngine = "gemini" | "gemini-context" | "web" | "local";

export interface Source {
  title: string;
  url: string;
  kind?: "web" | "wikipedia" | "research" | "discussion" | "answer";
  snippet?: string;
}

export interface Challenge {
  id: string;
  mentorId: MentorId;
  title: string;
  description: string;
  category: Goal | "general";
  completed: boolean;
  completedAt?: number;
  createdAt: number;
}

export interface UserProfile {
  mood?: Mood;
  goal?: Goal;
  energy?: Energy;
  primaryMentorId?: MentorId;
  recommendedMentorIds: MentorId[];
  onboardingComplete: boolean;
  displayName: string;
}

export interface StreakData {
  current: number;
  longest: number;
  lastVisitDate: string; // YYYY-MM-DD
  totalSessions: number;
}

export interface DailyWisdom {
  date: string;
  mentorId: MentorId;
  quote: string;
  lesson: string;
}
