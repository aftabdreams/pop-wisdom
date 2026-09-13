"use client";

import { useAppStore } from "@/store/useAppStore";
import { getMentor } from "@/data/mentors";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { Check, Circle } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect } from "react";

export default function ChallengesPage() {
  const challenges = useAppStore((s) => s.challenges);
  const complete = useAppStore((s) => s.completeChallenge);
  const seed = useAppStore((s) => s.seedStarterChallenges);
  const onboardingComplete = useAppStore((s) => s.profile.onboardingComplete);

  useEffect(() => {
    if (onboardingComplete) seed();
  }, [onboardingComplete, seed]);

  const open = challenges.filter((c) => !c.completed);
  const done = challenges.filter((c) => c.completed);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-parchment-100/40">
          Quests
        </p>
        <h1 className="font-display text-3xl text-parchment-50">Challenges</h1>
        <p className="mt-1 text-sm text-parchment-100/55">
          Micro-actions from your mentors. Track completion locally.
        </p>
      </header>

      <div className="flex gap-3 text-xs">
        <span className="rounded-full bg-amber-500/15 px-3 py-1 text-amber-300">
          {open.length} open
        </span>
        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-emerald-300">
          {done.length} done
        </span>
      </div>

      <section className="space-y-2">
        <h2 className="text-xs uppercase tracking-[0.15em] text-parchment-100/40">
          Active
        </h2>
        {open.length === 0 && (
          <Card className="p-4 text-sm text-parchment-100/50">
            No open quests. Chat with a mentor to earn micro-challenges.
          </Card>
        )}
        {open.map((c, i) => {
          const m = getMentor(c.mentorId);
          if (!m) return null;
          return (
            <motion.div
              key={c.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card
                className="flex gap-3 p-3"
                style={{ borderColor: `${m.accent}30` }}
              >
                <MentorAvatar mentor={m} size={40} className="rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-parchment-50">
                    {c.title}
                  </p>
                  <p className="mt-0.5 text-xs text-parchment-100/60">
                    {c.description}
                  </p>
                  <p className="mt-1 text-[10px] uppercase text-parchment-100/35">
                    {c.category}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  aria-label="Mark complete"
                  onClick={() => complete(c.id)}
                  className="shrink-0 !px-2"
                >
                  <Circle className="h-4 w-4" />
                </Button>
              </Card>
            </motion.div>
          );
        })}
      </section>

      {done.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xs uppercase tracking-[0.15em] text-parchment-100/40">
            Completed
          </h2>
          {done.map((c) => {
            const m = getMentor(c.mentorId);
            if (!m) return null;
            return (
              <Card
                key={c.id}
                className="flex gap-3 p-3 opacity-60"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20">
                  <Check className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm line-through">{c.title}</p>
                  <p className="text-xs text-parchment-100/50">{c.description}</p>
                </div>
              </Card>
            );
          })}
        </section>
      )}
    </div>
  );
}
