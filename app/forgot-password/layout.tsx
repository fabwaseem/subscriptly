import type { Metadata } from "next";
import type { ReactNode } from "react";

/** The page is a client component, so its metadata lives in this layout. */
export const metadata: Metadata = {
  title: "Reset your password",
  description: "Request a password reset link for your Subscriptly account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordLayout({ children }: { children: ReactNode }) {
  return children;
}
