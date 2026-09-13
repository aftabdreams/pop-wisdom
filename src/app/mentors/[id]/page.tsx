"use client";

import { getMentor } from "@/data/mentors";
import { MentorAvatar } from "@/components/mentors/MentorAvatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAppStore } from "@/store/useAppStore";
import Link from "next/link";
import { useParams } from "next/navigation";

export default function MentorDetailPage() {
  const params = useParams();
  const id = String(params.id);
  const mentor = getMentor(id);
  const setPrimary = useAppStore((s) => s.setPrimaryMentor);
  const primaryId = useAppStore((s) => s.profile.primaryMentorId);

  if (!mentor) {
    return (
      <div className="space-y-4 py-12 text-center">
        <p>Mentor not found.</p>
        <Link href="/mentors">
          <Button>Back to roster</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div
        className="rounded-3xl p-6"
        style={{
          background: `radial-gradient(circle at 20% 20%, ${mentor.accent}33, transparent 50%), #1c1917`,
        }}
      >
        <MentorAvatar mentor={mentor} size={88} className="rounded-3xl" />
        <h1 className="mt-4 font-display text-3xl text-parchment-50">
          {mentor.name}
        </h1>
        <p style={{ color: mentor.accentSecondary }}>{mentor.title}</p>
        <p className="mt-1 text-xs text-parchment-100/45">{mentor.era}</p>
      </div>

      <Card className="space-y-3 p-4">
        <h2 className="text-xs uppercase tracking-[0.2em] text-parchment-100/40">
          Ethos
        </h2>
        <p className="text-sm leading-relaxed text-parchment-100/80">
          {mentor.ethos}
        </p>
        <h2 className="pt-2 text-xs uppercase tracking-[0.2em] text-parchment-100/40">
          Signature move
        </h2>
        <p className="text-sm text-parchment-100/80">{mentor.signatureMove}</p>
        <h2 className="pt-2 text-xs uppercase tracking-[0.2em] text-parchment-100/40">
          Voice
        </h2>
        <p className="text-sm text-parchment-100/70">{mentor.voice}</p>
        <div className="flex flex-wrap gap-1.5 pt-2">
          {mentor.tags.map((t) => (
            <span
              key={t}
              className="rounded-full px-2.5 py-1 text-[10px] uppercase"
              style={{
                backgroundColor: `${mentor.accent}22`,
                color: mentor.accentSecondary,
              }}
            >
              {t}
            </span>
          ))}
        </div>
        <p className="pt-2 text-[11px] text-parchment-100/40">
          Safety: {mentor.safetyNotes}
        </p>
      </Card>

      <div className="flex gap-2">
        <Link href={`/chat/${mentor.id}`} className="flex-1">
          <Button className="w-full" size="lg">
            Start coaching
          </Button>
        </Link>
        <Button
          variant="outline"
          size="lg"
          onClick={() => setPrimary(mentor.id)}
          disabled={primaryId === mentor.id}
        >
          {primaryId === mentor.id ? "Primary" : "Set primary"}
        </Button>
      </div>
    </div>
  );
}
