"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { AlertCircle, Bot, Check, Copy, Key, Plus, ShieldCheck, Trash2 } from "@/components/icons";
import { errorMessage } from "@/lib/error-messages";
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CardHeading, IconTile, SectionLabel } from "@/components/signature";
import {
  createApiKeyAction,
  revokeApiKeyAction,
  type CreatedApiKey,
} from "@/app/app/settings/actions";

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

async function copyText(text: string): Promise<boolean> {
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

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={label}
      onClick={async () => {
        if (await copyText(text)) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2000);
        } else {
          toast.error("Could not copy — please select and copy it manually.");
        }
      }}
    >
      {copied ? <Check className="mr-1 size-4" /> : <Copy className="mr-1 size-4" />}
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}

/** Code panels scroll with a thin, tinted scrollbar — never the raw OS bar. */
const CODE_SCROLL_CLASS =
  "overflow-x-auto [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-foreground/20 [&::-webkit-scrollbar-track]:bg-transparent [scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,var(--foreground)_20%,transparent)_transparent]";

type ClientTab = "claude" | "cursor" | "chatgpt";

const CLIENT_TABS: { id: ClientTab; label: string; panelTitle: string }[] = [
  { id: "claude", label: "Claude Code", panelTitle: "Claude Code — terminal" },
  { id: "cursor", label: "Cursor", panelTitle: "Cursor — ~/.cursor/mcp.json" },
  { id: "chatgpt", label: "ChatGPT", panelTitle: "ChatGPT — GPT Actions" },
];

function EndpointCard({
  label,
  value,
  copyLabel,
}: {
  label: string;
  value: string;
  copyLabel: string;
}) {
  return (
    <div className="min-w-0 rounded-xl border bg-background p-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">
          {label}
        </p>
        <CopyButton text={value} label={copyLabel} />
      </div>
      <p className="mt-2 truncate font-mono text-xs" title={value}>
        {value}
      </p>
    </div>
  );
}

export function ApiKeysSection({
  initialKeys,
  mcpUrl,
  openApiUrl,
}: {
  initialKeys: ApiKeyItem[];
  mcpUrl: string;
  openApiUrl: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [keys, setKeys] = useState(initialKeys);
  const [name, setName] = useState("");
  const [revealed, setRevealed] = useState<CreatedApiKey | null>(null);
  const [revoking, setRevoking] = useState<ApiKeyItem | null>(null);
  const [clientTab, setClientTab] = useState<ClientTab>("claude");

  const claudeSnippet = `claude mcp add --transport http subscriptly ${mcpUrl} --header "Authorization: Bearer subk_YOUR_KEY"`;
  const cursorSnippet = `{
  "mcpServers": {
    "subscriptly": {
      "url": "${mcpUrl}",
      "headers": { "Authorization": "Bearer subk_YOUR_KEY" }
    }
  }
}`;
  const chatGptSnippet = `OpenAPI schema URL: ${openApiUrl}
Authentication: API key — paste your subk_… key when ChatGPT asks.`;

  const snippets: Record<ClientTab, string> = {
    claude: claudeSnippet,
    cursor: cursorSnippet,
    chatgpt: chatGptSnippet,
  };
  const activeTab = CLIENT_TABS.find((t) => t.id === clientTab) ?? CLIENT_TABS[0];

  function create() {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Give the key a name first — e.g. which agent will use it.");
      return;
    }
    startTransition(async () => {
      try {
        const created = await createApiKeyAction({ name: trimmed });
        setKeys((current) => [
          {
            id: created.id,
            name: created.name,
            keyPrefix: created.keyPrefix,
            lastUsedAt: null,
            revokedAt: null,
            createdAt: created.createdAt,
          },
          ...current,
        ]);
        setRevealed(created);
        setName("");
        toast.success("API key created — copy it now, it won't be shown again.");
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not create the API key"));
      }
    });
  }

  function revoke() {
    if (!revoking) return;
    const target = revoking;
    startTransition(async () => {
      try {
        await revokeApiKeyAction(target.id);
        setKeys((current) =>
          current.map((key) =>
            key.id === target.id ? { ...key, revokedAt: new Date().toISOString() } : key,
          ),
        );
        setRevoking(null);
        toast.success(`"${target.name}" revoked — agents using it lose access immediately.`);
        router.refresh();
      } catch (error) {
        toast.error(errorMessage(error, "Could not revoke the API key"));
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardHeading
          icon={Bot}
          title="AI agents & API keys"
          description="Connect your own AI agent (Claude, ChatGPT, Cursor…) and let it manage subscriptions for you. Every change it makes shows up in your activity log with the key's name."
        />
      </CardHeader>
      <CardContent className="space-y-7">
        {/* -- Connect -------------------------------------------------- */}
        <div className="space-y-3">
          <SectionLabel>Connect an agent</SectionLabel>
          <div className="grid gap-3 sm:grid-cols-2">
            <EndpointCard label="MCP endpoint" value={mcpUrl} copyLabel="Copy MCP endpoint URL" />
            <EndpointCard
              label="OpenAPI (ChatGPT)"
              value={openApiUrl}
              copyLabel="Copy OpenAPI schema URL"
            />
          </div>
          <p className="text-sm text-muted-foreground">
            Full setup walkthroughs per client live on the{" "}
            <Link href="/agents" className="font-medium text-primary underline-offset-4 hover:underline">
              AI agents guide
            </Link>
            .
          </p>

          {/* Segmented per-client setup: one snippet at a time. */}
          <div
            role="tablist"
            aria-label="Client setup"
            className="inline-flex max-w-full flex-wrap gap-1 rounded-full bg-muted p-1"
          >
            {CLIENT_TABS.map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={clientTab === tab.id}
                onClick={() => setClientTab(tab.id)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
                  clientTab === tab.id
                    ? "bg-background font-medium text-foreground shadow-card"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="min-w-0 overflow-hidden rounded-xl border bg-muted/40">
            <div className="flex items-center justify-between gap-2 border-b px-3.5 py-2">
              <p className="truncate text-xs font-medium text-muted-foreground">
                {activeTab.panelTitle}
              </p>
              <CopyButton text={snippets[clientTab]} label={`Copy ${activeTab.panelTitle}`} />
            </div>
            <pre className={cn(CODE_SCROLL_CLASS, "p-3.5 font-mono text-xs leading-relaxed")}>
              {snippets[clientTab]}
            </pre>
          </div>
        </div>

        {/* -- Keys ----------------------------------------------------- */}
        <div className="space-y-3">
          <SectionLabel>Your keys</SectionLabel>

          {revealed && (
            <div className="space-y-2.5 rounded-xl border border-warning/40 bg-warning-soft p-4">
              <p className="flex items-start gap-2 text-sm font-medium">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                Copy your new key now — for your security it is shown only once and can never be
                recovered. Anyone with this key can manage your subscriptions.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code
                  className={cn(
                    CODE_SCROLL_CLASS,
                    "min-w-0 flex-1 rounded-md bg-background px-2.5 py-2 font-mono text-xs whitespace-nowrap",
                  )}
                >
                  {revealed.fullKey}
                </code>
                <CopyButton text={revealed.fullKey} label="Copy the new API key" />
                <Button type="button" variant="ghost" size="sm" onClick={() => setRevealed(null)}>
                  I&apos;ve saved it
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-xl border bg-muted/30 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Field className="min-w-0 flex-1">
                <FieldLabel htmlFor="api-key-name">Key name</FieldLabel>
                <Input
                  id="api-key-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. My Claude agent"
                  maxLength={60}
                />
              </Field>
              <Button type="button" onClick={create} disabled={pending} className="shrink-0">
                <Plus className="mr-1 size-4" /> Create key
              </Button>
            </div>
            <p className="mt-2.5 text-xs text-muted-foreground">
              Name it after the agent or device that will use it — you can revoke it any time.
            </p>
          </div>

          {keys.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card/60 px-6 py-7 text-center">
              <IconTile icon={Key} size="lg" className="mx-auto" />
              <p className="mt-3 font-display text-[15px] font-semibold">No API keys yet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">
                Create one above, give it to your agent, and it can start adding subscriptions and
                one-time payments for you.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => document.getElementById("api-key-name")?.focus()}
              >
                <Plus className="mr-1 size-4" /> Create your first key
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border">
              {keys.map((key) => (
                <li key={key.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                  <IconTile icon={Key} tone="muted" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      <span className="truncate">{key.name}</span>
                      {key.revokedAt ? (
                        <Badge variant="secondary">Revoked</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-primary">
                          Active
                        </Badge>
                      )}
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                        {key.keyPrefix}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Created {format(new Date(key.createdAt), "MMM d, yyyy")} · last used{" "}
                      {key.lastUsedAt
                        ? format(new Date(key.lastUsedAt), "MMM d, yyyy, h:mm a")
                        : "never"}
                    </p>
                  </div>
                  {!key.revokedAt && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setRevoking(key)}
                      disabled={pending}
                    >
                      <Trash2 className="mr-1 size-4" /> Revoke
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/[0.04] px-4 py-3.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-4.5" aria-hidden />
            </span>
            <p className="text-sm leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Keys are scoped to your account.</span>{" "}
              A key can only ever see and change your own account&apos;s data. Revoking a key cuts
              its access instantly, and agent actions are recorded in your activity log with the
              key&apos;s name, so you can always see who changed what.
            </p>
          </div>
        </div>
      </CardContent>

      <AlertDialog open={revoking !== null} onOpenChange={(open) => !open && setRevoking(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke “{revoking?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Any agent using this key loses access to your account immediately. This cannot be
              undone — you would need to create a new key.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep key</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={revoke}
            >
              Revoke key
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
