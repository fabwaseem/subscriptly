"use client";

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Check, Copy } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * THE shared code block — used by Settings → AI agents & API keys and the
 * public /agents guide (snippet strings live in lib/agent-snippets.ts).
 *
 * Design rule (owner requirement): code areas NEVER scroll, at any viewport
 * width. Snippets are authored multi-line and rendered pre-wrap with
 * anywhere-breaking, so nothing is ever clipped and no scrollbar exists.
 * Subtle tinting distinguishes flags, strings and keys; the copy button
 * always copies the raw snippet string, independent of rendering.
 */

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      return true;
    } catch {
      return false;
    } finally {
      document.body.removeChild(ta);
    }
  }
}

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      onClick={async () => {
        if (await copyText(text)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } else {
          toast.error("Could not copy — please select and copy it manually.");
        }
      }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

const FLAG_CLASS = "text-primary";
const STRING_CLASS = "text-emerald-700 dark:text-emerald-400";
const KEY_CLASS = "text-foreground/85";
const PUNCT_CLASS = "text-muted-foreground";

/** Shell command with subtle tinting: command, flags, quoted strings, URLs. */
function ShellCode({ code }: { code: string }) {
  const tokens = code.split(/(\s+)/);
  return (
    <>
      {tokens.map((token, i) => {
        if (token.startsWith('"')) {
          return (
            <span key={i} className={STRING_CLASS}>
              {token}
            </span>
          );
        }
        if (token.startsWith("--")) {
          return (
            <span key={i} className={FLAG_CLASS}>
              {token}
            </span>
          );
        }
        if (i === 0) {
          return (
            <span key={i} className="font-semibold text-foreground">
              {token}
            </span>
          );
        }
        if (/^https?:\/\//.test(token)) {
          return (
            <span key={i} className={STRING_CLASS}>
              {token}
            </span>
          );
        }
        return <span key={i}>{token}</span>;
      })}
    </>
  );
}

/** JSON with keys, string values and punctuation distinguished. */
function JsonCode({ code }: { code: string }) {
  const parts = code.split(/("(?:[^"\\]|\\.)*")/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('"')) {
          // A quoted string followed (after optional spaces) by ":" is a key.
          const rest = parts.slice(i + 1).join("");
          const isKey = /^\s*:/.test(rest);
          return (
            <span key={i} className={isKey ? KEY_CLASS : STRING_CLASS}>
              {part}
            </span>
          );
        }
        return (
          <span key={i} className={PUNCT_CLASS}>
            {part}
          </span>
        );
      })}
    </>
  );
}

export type SnippetLanguage = "shell" | "json" | "text";

export function CodeSnippet({
  label,
  code,
  language = "text",
  className,
}: {
  label: string;
  code: string;
  language?: SnippetLanguage;
  className?: string;
}) {
  let body: ReactNode = code;
  if (language === "shell") body = <ShellCode code={code} />;
  if (language === "json") body = <JsonCode code={code} />;

  return (
    <div className={cn("min-w-0 overflow-hidden rounded-2xl border bg-muted/40", className)}>
      <div className="flex items-center justify-between gap-2 border-b px-4 py-2">
        <p className="min-w-0 truncate font-mono text-xs text-muted-foreground">{label}</p>
        <CopyButton text={code} label={`Copy ${label}`} />
      </div>
      <pre className="p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">
        {body}
      </pre>
    </div>
  );
}
