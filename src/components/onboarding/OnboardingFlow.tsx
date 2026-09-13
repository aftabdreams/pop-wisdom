"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Chip } from "@/components/ui/Chip";
import { Button } from "@/components/ui/Button";
import { MentorCard } from "@/components/mentors/MentorCard";
import { useAppStore } from "@/store/useAppStore";
import { getMentor } from "@/data/mentors";
import type { Energy, Goal, MentorId, Mood } from "@/types";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

const moods: { id: Mood; label: string }[] = [
  { id: "stuck", label: "Stuck" },
  { id: "anxious", label: "Anxious" },
  { id: "ambitious", label: "Ambitious" },
  { id: "heartbroken", label: "Heart-sore" },
  { id: "curious", label: "Curious" },
  { id: "tired", label: "Tired" },
  { id: "fired-up", label: "Fired up" },
];

const goals: { id: Goal; label: string }[] = [
  { id: "confidence", label: "Confidence" },
  { id: "career", label: "Career" },
  { id: "relationships", label: "Relationships" },
  { id: "grit", label: "Grit" },
  { id: "creativity", label: "Creativity" },
  { id: "money", label: "Money" },
  { id: "leadership", label: "Leadership" },
];

const energies: { id: Energy; label: string; hint: string }[] = [
  { id: "tough-love", label: "Tough love", hint: "Push me" },
  { id: "warm", label: "Warm", hint: "Hold me accountable kindly" },
  { id: "witty", label: "Witty", hint: "Make me laugh then think" },
  { id: "warrior", label: "Warrior", hint: "Battle-ready energy" },
];

export function OnboardingFlow() {
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<MentorId | null>(null);
  const setOnboarding = useAppStore((s) => s.setOnboarding);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);
  const profile = useAppStore((s) => s.profile);
  const router = useRouter();

  const recommended = profile.recommendedMentorIds
    .map((id) => getMentor(id))
    .filter(Boolean);

  function nextFromEnergy() {
    setOnboarding({
      mood: profile.mood,
      goal: profile.goal,
      energy: profile.energy,
    });
    setStep(3);
  }

  function finish() {
    if (!picked) return;
    completeOnboarding(picked);
    router.replace("/");
  }

  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-md flex-col">
      <div className="mb-6 flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-amber-400" />
        <h1 className="font-display text-2xl text-parchment-50">Pop Wisdom</h1>
      </div>
      <p className="mb-2 text-xs uppercase tracking-[0.2em] text-parchment-100/40">
        Step {Math.min(step + 1, 4)} of 4 · ~60 seconds
      </p>
      <div className="mb-6 h-1 overflow-hidden rounded-full bg-white/10">
        <motion.div
          className="h-full bg-amber-500"
          animate={{ width: `${((step + 1) / 4) * 100}%` }}
        />
      </div>

      <AnimatePresence mode="wait">
        {step === 0 && (
          <motion.div
            key="mood"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h2 className="font-display text-3xl leading-tight">
              How are you showing up today?
            </h2>
            <p className="text-sm text-parchment-100/60">
              No judgment—just a starting frequency for your mentor match.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {moods.map((m) => (
                <Chip
                  key={m.id}
                  selected={profile.mood === m.id}
                  onClick={() => setOnboarding({ mood: m.id })}
                >
                  {m.label}
                </Chip>
              ))}
            </div>
            <Button
              className="mt-6 w-full"
              size="lg"
              disabled={!profile.mood}
              onClick={() => setStep(1)}
            >
              Continue
            </Button>
          </motion.div>
        )}

        {step === 1 && (
          <motion.div
            key="goal"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h2 className="font-display text-3xl leading-tight">
              What do you want to level up?
            </h2>
            <div className="flex flex-wrap gap-2 pt-2">
              {goals.map((g) => (
                <Chip
                  key={g.id}
                  selected={profile.goal === g.id}
                  onClick={() => setOnboarding({ goal: g.id })}
                >
                  {g.label}
                </Chip>
              ))}
            </div>
            <div className="flex gap-2 pt-4">
              <Button variant="ghost" onClick={() => setStep(0)}>
                Back
              </Button>
              <Button
                className="flex-1"
                size="lg"
                disabled={!profile.goal}
                onClick={() => setStep(2)}
              >
                Continue
              </Button>
            </div>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div
            key="energy"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h2 className="font-display text-3xl leading-tight">
              Preferred coaching energy?
            </h2>
            <div className="grid gap-2 pt-2">
              {energies.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => setOnboarding({ energy: e.id })}
                  className={`rounded-2xl border px-4 py-3 text-left transition ${
                    profile.energy === e.id
                      ? "border-amber-500 bg-amber-500/15"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  }`}
                >
                  <div className="font-semibold">{e.label}</div>
                  <div className="text-xs text-parchment-100/50">{e.hint}</div>
                </button>
              ))}
            </div>
            <div className="flex gap-2 pt-4">
              <Button variant="ghost" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button
                className="flex-1"
                size="lg"
                disabled={!profile.energy}
                onClick={nextFromEnergy}
              >
                Meet your mentors
              </Button>
            </div>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div
            key="pick"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-4"
          >
            <h2 className="font-display text-3xl leading-tight">
              Your recommended council
            </h2>
            <p className="text-sm text-parchment-100/60">
              Pick a primary mentor. You can chat with anyone later.
            </p>
            <div className="space-y-3">
              {recommended.map((m) =>
                m ? (
                  <MentorCard
                    key={m.id}
                    mentor={m}
                    selected={picked === m.id}
                    onSelect={() => setPicked(m.id)}
                  />
                ) : null
              )}
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="ghost" onClick={() => setStep(2)}>
                Back
              </Button>
              <Button
                className="flex-1"
                size="lg"
                disabled={!picked}
                onClick={finish}
              >
                Enter Pop Wisdom
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
