import { Suspense } from "react";
import { ChatClient } from "./ChatClient";
import type { MentorId } from "@/types";

export default function ChatThreadPage({
  params,
}: {
  params: { mentorId: string };
}) {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-parchment-100/50 animate-pulse">
          Opening coaching chamber…
        </p>
      }
    >
      <ChatClient mentorId={params.mentorId as MentorId} />
    </Suspense>
  );
}
