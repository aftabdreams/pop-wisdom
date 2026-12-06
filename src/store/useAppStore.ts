"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type {
  Challenge,
  ChatMessage,
  Energy,
  Goal,
  MentorId,
  Mood,
  StreakData,
  UserProfile,
} from "@/types";
import { recommendMentors } from "@/lib/coach-engine";
import { getMentor } from "@/data/mentors";
import { todayKey, uid } from "@/lib/utils";

interface AppState {
  profile: UserProfile;
  streak: StreakData;
  chats: Record<string, ChatMessage[]>;
  challenges: Challenge[];
  hydrated: boolean;

  setHydrated: (v: boolean) => void;
  setOnboarding: (partial: {
    mood?: Mood;
    goal?: Goal;
    energy?: Energy;
  }) => void;
  completeOnboarding: (primaryMentorId: MentorId) => void;
  setPrimaryMentor: (id: MentorId) => void;
  recordVisit: () => void;
  addMessage: (mentorId: MentorId, msg: ChatMessage) => void;
  clearChat: (mentorId: MentorId) => void;
  addChallenge: (c: Omit<Challenge, "id" | "createdAt" | "completed">) => void;
  completeChallenge: (id: string) => void;
  seedStarterChallenges: () => void;
  resetAll: () => void;
}

const defaultProfile: UserProfile = {
  recommendedMentorIds: [],
  onboardingComplete: false,
  displayName: "Guest",
};

const defaultStreak: StreakData = {
  current: 0,
  longest: 0,
  lastVisitDate: "",
  totalSessions: 0,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      profile: defaultProfile,
      streak: defaultStreak,
      chats: {},
      challenges: [],
      hydrated: false,

      setHydrated: (v) => set({ hydrated: v }),

      setOnboarding: (partial) => {
        const profile = { ...get().profile, ...partial };
        if (partial.mood || partial.goal || partial.energy) {
          profile.recommendedMentorIds = recommendMentors(
            profile.mood,
            profile.goal,
            profile.energy
          );
        }
        set({ profile });
      },

      completeOnboarding: (primaryMentorId) => {
        set({
          profile: {
            ...get().profile,
            primaryMentorId,
            onboardingComplete: true,
          },
        });
        get().seedStarterChallenges();
        get().recordVisit();
      },

      setPrimaryMentor: (id) =>
        set({ profile: { ...get().profile, primaryMentorId: id } }),

      recordVisit: () => {
        const today = todayKey();
        const { streak } = get();
        if (streak.lastVisitDate === today) {
          set({
            streak: { ...streak, totalSessions: streak.totalSessions + 1 },
          });
          return;
        }
        const yesterday = todayKey(new Date(Date.now() - 86400000));
        const current =
          streak.lastVisitDate === yesterday ? streak.current + 1 : 1;
        set({
          streak: {
            current,
            longest: Math.max(streak.longest, current),
            lastVisitDate: today,
            totalSessions: streak.totalSessions + 1,
          },
        });
      },

      addMessage: (mentorId, msg) => {
        const chats = { ...get().chats };
        const list = chats[mentorId] ? [...chats[mentorId]] : [];
        list.push(msg);
        chats[mentorId] = list.slice(-60);
        set({ chats });
      },

      clearChat: (mentorId) => {
        const chats = { ...get().chats };
        delete chats[mentorId];
        set({ chats });
      },

      addChallenge: (c) => {
        const challenge: Challenge = {
          ...c,
          id: uid("ch"),
          createdAt: Date.now(),
          completed: false,
        };
        set({ challenges: [challenge, ...get().challenges].slice(0, 50) });
      },

      completeChallenge: (id) => {
        set({
          challenges: get().challenges.map((c) =>
            c.id === id
              ? { ...c, completed: true, completedAt: Date.now() }
              : c
          ),
        });
      },

      seedStarterChallenges: () => {
        if (get().challenges.length > 0) return;
        const { profile } = get();
        const ids =
          profile.recommendedMentorIds.length > 0
            ? profile.recommendedMentorIds
            : profile.primaryMentorId
              ? [profile.primaryMentorId]
              : (["onizuka", "tyrion", "musashi"] as MentorId[]);

        const seeded: Challenge[] = [];
        ids.forEach((mid) => {
          const m = getMentor(mid);
          if (!m) return;
          m.challenges.slice(0, 2).forEach((desc, i) => {
            seeded.push({
              id: uid("ch"),
              mentorId: mid,
              title: `${m.name.split(" ").slice(-1)[0]}'s Quest ${i + 1}`,
              description: desc,
              category: profile.goal ?? "general",
              completed: false,
              createdAt: Date.now(),
            });
          });
        });
        set({ challenges: seeded });
      },

      resetAll: () =>
        set({
          profile: defaultProfile,
          streak: defaultStreak,
          chats: {},
          challenges: [],
        }),
    }),
    {
      name: "pop-wisdom-v1",
      // never let a full localStorage (long sourced replies) throw into the UI
      storage: createJSONStorage(() => ({
        getItem: (k) => {
          try {
            return localStorage.getItem(k);
          } catch {
            return null;
          }
        },
        setItem: (k, v) => {
          try {
            localStorage.setItem(k, v);
          } catch {
            /* quota exceeded — keep running in memory */
          }
        },
        removeItem: (k) => {
          try {
            localStorage.removeItem(k);
          } catch {
            /* ignore */
          }
        },
      })),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated(true);
      },
    }
  )
);
