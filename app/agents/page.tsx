import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import { Bot, Check, Key, ShieldCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CodeSnippet } from "@/components/code-snippet";
import { CtaSection } from "@/components/marketing/cta-section";
import { SectionHeading } from "@/components/marketing/feature-grid";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteHeader } from "@/components/marketing/site-header";
import { buildAgentSnippets } from "@/lib/agent-snippets";
import { env } from "@/lib/env";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = pageMetadata({
  title: "AI agents",
  description:
    "Connect your AI agent — Claude, ChatGPT, Cursor — to Subscriptly by API key. It manages subscriptions over MCP or the REST API; every change is logged.",
  path: "/agents",
});

const CAPABILITIES = [
  {
    title: "Subscriptions, handled",
    body: "“Add my Netflix — $15.99 a month, renews on the 1st, on my Visa.” Your agent creates it, files it under the right category, and can update, archive, cancel or delete it later — the same actions you have in the app.",
  },
  {
    title: "Answers, not just edits",
    body: "Ask what renews this week, what you spend a month, or which card a subscription charges. Agents read the same computed dashboard numbers you see — totals, due dates, renewals — never guesses.",
  },
  {
    title: "Categories & payment methods",
    body: "Agents can file subscriptions properly: create categories, and save payment-method labels (brand and last 4 digits only — Subscriptly never stores real card numbers, from anyone).",
  },
];

const SAFEGUARDS = [
  "A key only ever sees its owner's account — every query is scoped to the key, never to anything the agent claims.",
  "Every change an agent makes lands in your activity log with the key's name and the tool it used. Nothing happens silently.",
  "Revoke a key in Settings and its access ends immediately. Keys are stored hashed; the full key is shown once, at creation.",
  "Agents work with metadata only. There is no bank login and no real card data in Subscriptly for them to touch.",
];

export default async function AgentsPage() {
  const user = await getCurrentUser();
  const isAuthenticated = Boolean(user);
  const base = env.NEXT_PUBLIC_APP_URL;
  const mcpUrl = `${base}/mcp`;
  const openApiUrl = `${base}/api/openapi.json`;

  // Snippet strings are defined once in lib/agent-snippets.ts — the same
  // source Settings → AI agents & API keys renders — so they can't drift.
  const snippets = buildAgentSnippets(mcpUrl, openApiUrl);

  return (
    <div className="flex min-h-full flex-col bg-background">
      <SiteHeader isAuthenticated={isAuthenticated} />
      <main className="flex-1">
        <section className="border-b">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <SectionHeading
              align="left"
              eyebrow="AI agents"
              title="Tell your agent. It's already done."
              description="Subscriptly speaks MCP and plain REST, so the AI assistant you already use can keep your subscriptions in order — adding what you sign up for, answering what things cost, and flagging what's about to renew. You hand it a key; it never gets your password."
            />
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={isAuthenticated ? "/app/settings" : "/signup"}>
                  <Key className="mr-1.5 size-4" />
                  {isAuthenticated ? "Create an API key" : "Get started free"}
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="#setup">See the setup</a>
              </Button>
            </div>
            <p className="mt-6 font-mono text-sm text-muted-foreground">
              MCP endpoint:{" "}
              <span className="text-foreground [overflow-wrap:anywhere]">{mcpUrl}</span>
            </p>
          </div>
        </section>

        <section className="border-b">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="What agents can do"
              title="A second pair of hands for your subscriptions"
            />
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {CAPABILITIES.map((capability, index) => (
                <Card key={capability.title} className="h-full">
                  <CardContent className="pt-6">
                    <p className="font-mono text-[11px] text-muted-foreground">
                      0{index + 1}
                    </p>
                    <h3 className="mt-3 font-display text-xl font-semibold tracking-[-0.01em]">
                      {capability.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {capability.body}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="setup" className="border-b">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <SectionHeading
              align="left"
              eyebrow="Setup"
              title="Three minutes, one key"
              description="Create a key in Settings → AI agents & API keys, then paste it into your client. Replace subk_YOUR_KEY below with the key you copied — it's shown only once."
            />
            <div className="mt-12 grid items-stretch gap-5 lg:grid-cols-3">
              <div className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-5 shadow-card sm:p-6">
                <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
                  <Bot className="size-5 text-primary" /> Claude
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Claude Code takes one terminal command. Claude Desktop and other clients that
                  start local commands can use the same endpoint through mcp-remote.
                </p>
                <CodeSnippet label="Terminal — Claude Code" code={snippets.claudeCode} language="shell" />
                <CodeSnippet label="claude_desktop_config.json" code={snippets.claudeDesktop} language="json" />
              </div>
              <div className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-5 shadow-card sm:p-6">
                <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
                  <Bot className="size-5 text-primary" /> ChatGPT
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  In a custom GPT, open Actions → Create new action → Import from URL and paste the
                  OpenAPI schema URL. When ChatGPT asks for authentication, choose API key (Bearer)
                  and paste your key.
                </p>
                <CodeSnippet label="OpenAPI schema URL" code={openApiUrl} />
                <p className="text-sm leading-relaxed text-muted-foreground">
                  The schema covers subscriptions, categories, payment methods, dashboard totals
                  and upcoming renewals under{" "}
                  <span className="font-mono text-[13px]">/api/v1</span>.
                </p>
              </div>
              <div className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-5 shadow-card sm:p-6">
                <h3 className="flex items-center gap-2 font-display text-xl font-semibold">
                  <Bot className="size-5 text-primary" /> Cursor
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Add the server to <span className="font-mono text-[13px]">~/.cursor/mcp.json</span>{" "}
                  (or your project&apos;s .cursor/mcp.json). Any MCP client that supports remote
                  servers with headers works the same way.
                </p>
                <CodeSnippet label="mcp.json" code={snippets.cursor} language="json" />
              </div>
            </div>
          </div>
        </section>

        <section className="border-b">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid items-start gap-10 lg:grid-cols-[1fr_1.2fr]">
              <SectionHeading
                align="left"
                eyebrow="Tracked, always"
                title="Agents act in the open"
                description="Delegating doesn't mean losing sight. Subscriptly was built so an agent's work is as visible as your own — check the activity feed on your dashboard any time."
              />
              <ul className="space-y-4">
                {SAFEGUARDS.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-[15px] leading-relaxed">
                    <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      {point.startsWith("Every change") ? (
                        <ShieldCheck className="size-3.5" />
                      ) : (
                        <Check className="size-3.5" />
                      )}
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section>
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <CtaSection isAuthenticated={isAuthenticated} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
