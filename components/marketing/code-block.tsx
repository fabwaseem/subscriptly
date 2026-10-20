"use client";

import { useState } from "react";
import { Check, Copy } from "@/components/icons";
import { toast } from "sonner";

/** A labelled, copyable code block for the public guides (benchline-style). */
export function CodeBlock({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy — please select the text and copy it manually.");
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border bg-muted/40">
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2.5">
        <p className="font-mono text-xs text-muted-foreground">{label}</p>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${label}`}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed">{code}</pre>
    </div>
  );
}
