import { NextRequest, NextResponse } from "next/server";
import { composeEnhancedReply } from "@/lib/openai";
import { composeLocalReply } from "@/lib/coach-engine";
import type { MentorId, Mood, Goal, Energy } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const mentorId = body.mentorId as MentorId;
    const userMessage = String(body.userMessage ?? "");
    if (!mentorId || !userMessage.trim()) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    const ctx = {
      mentorId,
      userMessage,
      mood: body.mood as Mood | undefined,
      goal: body.goal as Goal | undefined,
      energy: body.energy as Energy | undefined,
    };

    // Prefer enhanced if key present; always safe fallback
    const reply = process.env.OPENAI_API_KEY
      ? await composeEnhancedReply(ctx)
      : composeLocalReply(ctx);

    return NextResponse.json(reply);
  } catch {
    return NextResponse.json(
      composeLocalReply({
        mentorId: "yoda",
        userMessage: "help",
      })
    );
  }
}
