import type { Metadata } from "next";
import { env } from "@/lib/env";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = {
  title: "Create your account",
  description:
    "Create a free Subscriptly account and track up to 10 subscriptions with renewal reminders.",
  robots: { index: false, follow: false },
};

// Rendered per-request so the Google check reads the runtime environment.
export const dynamic = "force-dynamic";

export default function SignupPage() {
  // Server-side check so the Google button only renders where the provider
  // is actually configured (mirrors the gating in lib/auth.ts).
  const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  return <SignupForm googleEnabled={googleEnabled} />;
}
