"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { AlertCircle, Bot, Check, Copy, Key, Plus, ShieldCheck, Trash2 } from "@/components/icons";
import { errorMessage } from "@/lib/error-messages";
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
import { CardHeading, SectionLabel } from "@/components/signature";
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

function Snippet({ title, code }: { title: string; code: string }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-muted/40">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <CopyButton text={code} label={`Copy ${title}`} />
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">{code}</pre>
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
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <SectionLabel>Connect an agent</SectionLabel>
          <div className="space-y-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-28 shrink-0 text-muted-foreground">MCP endpoint</span>
              <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1 font-mono text-xs">
                {mcpUrl}
              </code>
              <CopyButton text={mcpUrl} label="Copy MCP endpoint URL" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="w-28 shrink-0 text-muted-foreground">OpenAPI (ChatGPT)</span>
              <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-2 py-1 font-mono text-xs">
                {openApiUrl}
              </code>
              <CopyButton text={openApiUrl} label="Copy OpenAPI schema URL" />
            </div>
            <p className="text-muted-foreground">
              Full setup walkthroughs per client live on the{" "}
              <Link href="/agents" className="font-medium text-primary underline-offset-4 hover:underline">
                AI agents guide
              </Link>
              .
            </p>
          </div>
          <div className="grid gap-3 lg:grid-cols-3">
            <Snippet title="Claude Code — terminal" code={claudeSnippet} />
            <Snippet title="Cursor — ~/.cursor/mcp.json" code={cursorSnippet} />
            <Snippet title="ChatGPT — GPT Actions" code={chatGptSnippet} />
          </div>
        </div>

        <div className="space-y-3">
          <SectionLabel>Your keys</SectionLabel>

          {revealed && (
            <div className="space-y-2 rounded-xl border border-warning/40 bg-warning-soft p-4">
              <p className="flex items-start gap-2 text-sm font-medium">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                Copy your new key now — for your security it is shown only once and can never be
                recovered. Anyone with this key can manage your subscriptions.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 overflow-x-auto rounded-md bg-background px-2 py-1.5 font-mono text-xs whitespace-nowrap">
                  {revealed.fullKey}
                </code>
                <CopyButton text={revealed.fullKey} label="Copy the new API key" />
                <Button type="button" variant="ghost" size="sm" onClick={() => setRevealed(null)}>
                  I&apos;ve saved it
                </Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-2">
            <Field className="min-w-52 flex-1">
              <FieldLabel htmlFor="api-key-name">Key name</FieldLabel>
              <Input
                id="api-key-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. My Claude agent"
                maxLength={60}
              />
            </Field>
            <Button type="button" onClick={create} disabled={pending}>
              <Plus className="mr-1 size-4" /> Create key
            </Button>
          </div>

          {keys.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No keys yet. Create one, give it to your agent, and it can start adding subscriptions
              for you.
            </p>
          ) : (
            <ul className="divide-y rounded-xl border">
              {keys.map((key) => (
                <li key={key.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <Key className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                      {key.name}
                      {key.revokedAt ? (
                        <Badge variant="secondary">Revoked</Badge>
                      ) : (
                        <Badge variant="secondary" className="text-primary">
                          Active
                        </Badge>
                      )}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <span className="font-mono">{key.keyPrefix}</span> · created{" "}
                      {format(new Date(key.createdAt), "MMM d, yyyy")} · last used{" "}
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

          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
            A key can only ever see and change your own account&apos;s data. Revoking a key cuts
            its access instantly. Agent actions are recorded in your activity log with the
            key&apos;s name, so you can always see who changed what.
          </p>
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
