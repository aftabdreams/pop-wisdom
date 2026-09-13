"use client";

import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { useAppStore } from "@/store/useAppStore";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function OnboardingPage() {
  const complete = useAppStore((s) => s.profile.onboardingComplete);
  const hydrated = useAppStore((s) => s.hydrated);
  const router = useRouter();

  useEffect(() => {
    if (hydrated && complete) router.replace("/");
  }, [hydrated, complete, router]);

  return <OnboardingFlow />;
}
