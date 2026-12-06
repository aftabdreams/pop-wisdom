"use client";

import { useMemo, useState } from "react";
import { getDailyWisdom } from "@/lib/coach-engine";
import { getMentor } from "@/data/mentors";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { StreakBadge } from "@/components/home/StreakBadge";
import { PromptChips } from "@/components/home/PromptChips";
import { ShareCard } from "@/components/share/ShareCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { ReadAloud } from "@/components/speech/ReadAloud";
import { SpeakableMarkdown, useParsed } from "@/components/chat/SpeakableMarkdown";
import { useAppStore } from "@/store/useAppStore";
import Link from "next/link";
import { motion } from "framer-motion";
import { MessageCircle, Swords, UsersRound } from "lucide-react";

export default function HomePage() {
  const [showShare, setShowShare] = useState(false);
  const profile = useAppStore((s) => s.profile);
  const challenges = useAppStore((s) => s.challenges);
  const wisdom = useMemo(() => getDailyWisdom(), []);
  const dailyMd = `“${wisdom.quote}”\n\n${wisdom.lesson}`;
  const dailyDoc = useParsed(dailyMd);
  const mentor = getMentor(wisdom.mentorId);
  const primary = profile.primaryMentorId
    ? getMentor(profile.primaryMentorId)
    : mentor;
  const openQuests = challenges.filter((c) => !c.completed).length;

  if (!mentor || !primary) return null;

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-parchment-100/40">
            Pop Wisdom
          </p>
          <h1 className="font-display text-3xl text-parchment-50">
            Daily Wisdom
          </h1>
          <p className="mt-1 text-sm text-parchment-100/55">
            Hey {profile.displayName} — your mentors are ready.
          </p>
        </div>
        <StreakBadge />
      </header>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <Card
          className="overflow-hidden p-5"
          style={{
            background: `linear-gradient(160deg, ${mentor.accent}22, transparent 55%), rgba(28,25,23,0.75)`,
            borderColor: `${mentor.accent}33`,
          }}
        >
          <div className="flex items-center gap-3">
            <MentorAvatar mentor={mentor} size={52} />
            <div>
              <p className="text-xs" style={{ color: mentor.accentSecondary }}>
                Today&apos;s voice · {mentor.name}
              </p>
              <p className="text-sm text-parchment-100/50">{mentor.title}</p>
            </div>
          </div>
          <ReadAloud
            id="daily-wisdom"
            text={dailyDoc.spoken}
            mentorId={mentor.id}
            accent={mentor.accentSecondary}
            className="mt-4"
          />
          <SpeakableMarkdown
            id="daily-wisdom"
            markdown={dailyMd}
            accent={mentor.accentSecondary}
            className="mt-3"
            blockClassName={(_, i) =>
              i === 0
                ? "!mt-0 font-display text-2xl leading-snug text-parchment-50"
                : "!mt-3 text-sm leading-relaxed text-parchment-100/65"
            }
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowShare((v) => !v)}>
              {showShare ? "Hide share card" : "Share this"}
            </Button>
            <Link href={`/chat/${mentor.id}`}>
              <Button size="sm">Coach with {mentor.name.split(" ").slice(-1)[0]}</Button>
            </Link>
          </div>
          {showShare && (
            <div className="mt-4 border-t border-white/10 pt-4">
              <ShareCard mentor={mentor} quote={wisdom.quote} lesson={wisdom.lesson} />
            </div>
          )}
        </Card>
      </motion.div>

      <section className="space-y-2">
        <h2 className="text-xs uppercase tracking-[0.2em] text-parchment-100/40">
          Quick prompts
        </h2>
        <PromptChips />
      </section>

      <section className="grid grid-cols-3 gap-2">
        <Link href={`/chat/${primary.id}`} className="block">
          <Card className="flex flex-col items-center gap-2 p-3 text-center transition hover:border-amber-500/30">
            <MessageCircle className="h-5 w-5 text-amber-400" />
            <span className="text-[11px] text-parchment-100/70">Coach</span>
          </Card>
        </Link>
        <Link href="/challenges" className="block">
          <Card className="flex flex-col items-center gap-2 p-3 text-center transition hover:border-amber-500/30">
            <Swords className="h-5 w-5 text-rose-400" />
            <span className="text-[11px] text-parchment-100/70">
              {openQuests} quests
            </span>
          </Card>
        </Link>
        <Link href="/council" className="block">
          <Card className="flex flex-col items-center gap-2 p-3 text-center transition hover:border-amber-500/30">
            <UsersRound className="h-5 w-5 text-violet-400" />
            <span className="text-[11px] text-parchment-100/70">Council</span>
          </Card>
        </Link>
      </section>

      <Card className="p-4">
        <p className="text-xs uppercase tracking-[0.15em] text-parchment-100/40">
          Primary mentor
        </p>
        <div className="mt-2 flex items-center gap-3">
          <MentorAvatar mentor={primary} size={44} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg">{primary.name}</p>
            <p className="truncate text-xs text-parchment-100/50">
              {primary.signatureMove}
            </p>
          </div>
          <Link href={`/mentors/${primary.id}`}>
            <Button size="sm" variant="ghost">
              Profile
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
}
