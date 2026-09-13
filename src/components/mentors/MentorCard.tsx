"use client";

import Link from "next/link";
import type { MentorPersona } from "@/types";
import { MentorAvatar } from "./MentorAvatar";
import { Card } from "@/components/ui/Card";
import { motion } from "framer-motion";

export function MentorCard({
  mentor,
  href,
  selected,
  onSelect,
}: {
  mentor: MentorPersona;
  href?: string;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const inner = (
    <Card
      className={`p-4 transition-all duration-300 hover:border-opacity-40 ${
        selected ? "outline outline-2 outline-offset-2" : ""
      }`}
      style={{
        borderColor: `${mentor.accent}40`,
        outlineColor: selected ? mentor.accent : undefined,
        background: `linear-gradient(145deg, ${mentor.accent}12, transparent 50%), rgba(28,25,23,0.7)`,
      }}
    >
      <div className="flex gap-3">
        <MentorAvatar mentor={mentor} size={56} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg leading-tight text-parchment-50">
            {mentor.name}
          </h3>
          <p className="text-xs" style={{ color: mentor.accentSecondary }}>
            {mentor.title}
          </p>
          <p className="mt-1.5 line-clamp-2 text-xs text-parchment-100/60">
            {mentor.ethos}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {mentor.tags.map((t) => (
          <span
            key={t}
            className="rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wide"
            style={{
              backgroundColor: `${mentor.accent}22`,
              color: mentor.accentSecondary,
            }}
          >
            {t}
          </span>
        ))}
      </div>
      <p className="mt-3 text-[11px] text-parchment-100/50">
        <span className="font-semibold text-parchment-100/70">Signature: </span>
        {mentor.signatureMove}
      </p>
    </Card>
  );

  if (onSelect) {
    return (
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        onClick={onSelect}
        className="w-full text-left"
        aria-pressed={selected}
      >
        {inner}
      </motion.button>
    );
  }

  return (
    <Link href={href ?? `/mentors/${mentor.id}`} className="block">
      <motion.div whileHover={{ y: -2 }} whileTap={{ scale: 0.99 }}>
        {inner}
      </motion.div>
    </Link>
  );
}
