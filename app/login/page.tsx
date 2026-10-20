import type { Metadata } from "next";
import { Suspense } from "react";
import { env } from "@/lib/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Log in",
  description:
    "Log in to Subscriptly to track your subscriptions, renewals and recurring expenses.",
  robots: { index: false, follow: false },
};

// Rendered per-request so the Google check reads the runtime environment.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  // Server-side check so the Google button only renders where the provider
  // is actually configured (mirrors the gating in lib/auth.ts).
  const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  return (
    <Suspense>
      <LoginForm googleEnabled={googleEnabled} />
    </Suspense>
  );
}
