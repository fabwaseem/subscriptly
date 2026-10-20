import { describe, expect, it } from "vitest";
import { buildAgentSnippets } from "@/lib/agent-snippets";

/**
 * The agent-setup snippets are defined once (lib/agent-snippets.ts) and
 * rendered by the shared CodeSnippet in Settings and on /agents. Code areas
 * never scroll, so the Claude command is authored with line continuations
 * and every snippet must carry the real endpoints.
 */
describe("agent snippets (single source)", () => {
  const snippets = buildAgentSnippets(
    "https://subscriptly.example/mcp",
    "https://subscriptly.example/api/openapi.json",
  );

  it("authors the Claude Code command across lines with continuations", () => {
    const lines = snippets.claudeCode.split("\n");
    expect(lines.length).toBe(3);
    expect(lines[0].endsWith("\\")).toBe(true);
    expect(lines[1].trim()).toBe("https://subscriptly.example/mcp \\");
    expect(lines[2]).toContain('--header "Authorization: Bearer subk_YOUR_KEY"');
  });

  it("produces valid JSON for the Cursor and Claude Desktop configs", () => {
    const cursor = JSON.parse(snippets.cursor) as {
      mcpServers: { subscriptly: { url: string } };
    };
    expect(cursor.mcpServers.subscriptly.url).toBe("https://subscriptly.example/mcp");
    const desktop = JSON.parse(snippets.claudeDesktop) as {
      mcpServers: { subscriptly: { args: string[] } };
    };
    expect(desktop.mcpServers.subscriptly.args).toContain("https://subscriptly.example/mcp");
  });

  it("points ChatGPT at the OpenAPI schema URL", () => {
    expect(snippets.chatGpt).toContain("https://subscriptly.example/api/openapi.json");
  });
});
