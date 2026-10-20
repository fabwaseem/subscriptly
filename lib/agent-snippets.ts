/**
 * The agent-setup snippet strings — defined ONCE here and rendered by the
 * shared CodeSnippet component in both places they appear (Settings → AI
 * agents & API keys, and the public /agents guide), so the two surfaces can
 * never drift apart.
 *
 * Snippets are authored multi-line on purpose: code areas never scroll, so
 * nothing may rely on horizontal space. The Claude Code command uses shell
 * line continuations — pasted into a terminal it still runs as one command.
 */
export function buildAgentSnippets(mcpUrl: string, openApiUrl: string) {
  const claudeCode = `claude mcp add --transport http subscriptly \\
  ${mcpUrl} \\
  --header "Authorization: Bearer subk_YOUR_KEY"`;

  const claudeDesktop = `{
  "mcpServers": {
    "subscriptly": {
      "command": "npx",
      "args": [
        "-y", "mcp-remote", "${mcpUrl}",
        "--header",
        "Authorization: Bearer subk_YOUR_KEY"
      ]
    }
  }
}`;

  const cursor = `{
  "mcpServers": {
    "subscriptly": {
      "url": "${mcpUrl}",
      "headers": {
        "Authorization": "Bearer subk_YOUR_KEY"
      }
    }
  }
}`;

  const chatGpt = `OpenAPI schema URL:
${openApiUrl}

Authentication: API key —
paste your subk_… key when
ChatGPT asks.`;

  return { claudeCode, claudeDesktop, cursor, chatGpt };
}

export type AgentSnippets = ReturnType<typeof buildAgentSnippets>;
