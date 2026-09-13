"use client";

import { BottomNav } from "./BottomNav";
import { useAppStore } from "@/store/useAppStore";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const hydrated = useAppStore((s) => s.hydrated);
  const onboardingComplete = useAppStore((s) => s.profile.onboardingComplete);
  const recordVisit = useAppStore((s) => s.recordVisit);
  const setHydrated = useAppStore((s) => s.setHydrated);

  useEffect(() => {
    // ensure hydrated flag if persist already loaded
    if (useAppStore.persist.hasHydrated()) setHydrated(true);
  }, [setHydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (!onboardingComplete && !pathname.startsWith("/onboarding")) {
      router.replace("/onboarding");
    }
  }, [hydrated, onboardingComplete, pathname, router]);

  useEffect(() => {
    if (hydrated && onboardingComplete) recordVisit();
  }, [hydrated, onboardingComplete, recordVisit]);

  return (
    <div className="min-h-dvh bg-cinema text-parchment-100">
      <div className="film-grain pointer-events-none fixed inset-0 z-40 opacity-[0.04]" aria-hidden />
      <main className="mx-auto min-h-dvh w-full max-w-lg px-4 pb-24 pt-6">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
