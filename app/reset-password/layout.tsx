import type { Metadata } from "next";
import type { ReactNode } from "react";

/** The page is a client component, so its metadata lives in this layout. */
export const metadata: Metadata = {
  title: "Set a new password",
  description: "Choose a new password for your Subscriptly account.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordLayout({ children }: { children: ReactNode }) {
  return children;
}
