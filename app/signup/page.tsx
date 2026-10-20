import { env } from "@/lib/env";
import { SignupForm } from "./signup-form";

// Rendered per-request so the Google check reads the runtime environment.
export const dynamic = "force-dynamic";

export default function SignupPage() {
  // Server-side check so the Google button only renders where the provider
  // is actually configured (mirrors the gating in lib/auth.ts).
  const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
  return <SignupForm googleEnabled={googleEnabled} />;
}
