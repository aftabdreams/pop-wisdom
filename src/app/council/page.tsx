"use client";

import { useState } from "react";
import { MENTORS, getMentor } from "@/data/mentors";
import { composeLocalReply } from "@/lib/coach-engine";
import type { MentorId } from "@/types";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { useAppStore } from "@/store/useAppStore";
import { motion } from "framer-motion";

export default function CouncilPage() {
  const [dilemma, setDilemma] = useState("");
  const [selected, setSelected] = useState<MentorId[]>([]);
  const [replies, setReplies] = useState<
    { mentorId: MentorId; content: string; challenge: string }[]
  >([]);
  const [busy, setBusy] = useState(false);
  const profile = useAppStore((s) => s.profile);

  function toggle(id: MentorId) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) return prev;
      return [...prev, id];
    });
  }

  function convene() {
    if (!dilemma.trim() || selected.length < 2) return;
    setBusy(true);
    const out = selected.map((id) => {
      const r = composeLocalReply({
        mentorId: id,
        userMessage: dilemma,
        mood: profile.mood,
        goal: profile.goal,
        energy: profile.energy,
      });
      return {
        mentorId: id,
        content: r.content,
        challenge: r.microChallenge,
      };
    });
    setReplies(out);
    setBusy(false);
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-parchment-100/40">
          Council mode
        </p>
        <h1 className="font-display text-3xl text-parchment-50">
          Ask the council
        </h1>
        <p className="mt-1 text-sm text-parchment-100/55">
          Pick 2–3 mentors. Same dilemma. Side-by-side wisdom.
        </p>
      </header>

      <label className="block space-y-2">
        <span className="text-xs uppercase tracking-[0.15em] text-parchment-100/40">
          Your dilemma
        </span>
        <textarea
          value={dilemma}
          onChange={(e) => setDilemma(e.target.value)}
          rows={3}
          placeholder="e.g. Should I leave a stable job for a risky creative leap?"
          className="w-full rounded-2xl border border-white/10 bg-ink-900/80 px-3 py-3 text-sm placeholder:text-parchment-100/35 focus:border-amber-500/40 focus:outline-none"
        />
      </label>

      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.15em] text-parchment-100/40">
          Select mentors ({selected.length}/3)
        </p>
        <div className="flex flex-wrap gap-2">
          {MENTORS.map((m) => (
            <Chip
              key={m.id}
              selected={selected.includes(m.id)}
              accent={m.accent}
              onClick={() => toggle(m.id)}
            >
              {m.name.split(" ").slice(-1)[0]}
            </Chip>
          ))}
        </div>
      </div>

      <Button
        size="lg"
        className="w-full"
        disabled={busy || selected.length < 2 || !dilemma.trim()}
        onClick={convene}
      >
        Convene the council
      </Button>

      {replies.length > 0 && (
        <div className="space-y-3 pt-2">
          {replies.map((r, i) => {
            const m = getMentor(r.mentorId);
            if (!m) return null;
            return (
              <motion.div
                key={r.mentorId}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Card
                  className="p-4"
                  style={{ borderColor: `${m.accent}40` }}
                >
                  <div className="mb-3 flex items-center gap-2">
                    <MentorAvatar mentor={m} size={36} className="rounded-xl" />
                    <div>
                      <p className="font-display text-lg">{m.name}</p>
                      <p className="text-[11px]" style={{ color: m.accentSecondary }}>
                        {m.title}
                      </p>
                    </div>
                  </div>
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-parchment-100/85">
                    {r.content.replace(/\*\*/g, "")}
                  </div>
                  <p
                    className="mt-3 rounded-xl px-2.5 py-2 text-xs"
                    style={{
                      backgroundColor: `${m.accent}18`,
                      color: m.accentSecondary,
                    }}
                  >
                    <strong>Challenge: </strong>
                    {r.challenge}
                  </p>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
