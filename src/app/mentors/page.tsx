"use client";

import { MENTORS } from "@/data/mentors";
import { MentorCard } from "@/components/mentors/MentorCard";
import { motion } from "framer-motion";

export default function MentorsPage() {
  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs uppercase tracking-[0.25em] text-parchment-100/40">
          Roster
        </p>
        <h1 className="font-display text-3xl text-parchment-50">Mentors</h1>
        <p className="mt-1 text-sm text-parchment-100/55">
          {MENTORS.length} pop-culture coaches. Stylized avatars · distinct voices.
        </p>
      </header>
      <div className="space-y-3">
        {MENTORS.map((m, i) => (
          <motion.div
            key={m.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <MentorCard mentor={m} />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
