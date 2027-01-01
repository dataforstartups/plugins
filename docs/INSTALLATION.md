# Client Installation

Packaging this repository follows the [Agent Plugins v1.1.0 specification](https://agent-plugins.org/specification), which makes the manifest, MCP config, and skill portable across conformant clients. **Packaging does not publish the plugin to any client marketplace.**

Get the plugin from GitHub:

```bash
git clone https://github.com/dataforstartups/plugins.git dataforstartups-plugin
```

Before listing a client as supported, install the package in that client and complete the verification checks below.

## Remote server details

| Setting | Value |
| --- | --- |
| Server name | `dataforstartups` |
| URL | `https://api.dataforstartups.io/mcp` |
| Transport | Streamable HTTP (`streamable-http`) |
| Authorization | Browser OAuth at `https://app.dataforstartups.io` |

No API keys, tokens, or client secrets are included in `mcp.json`.

## Agent Plugins v1.1.0 clients

Point any [Agent Plugins v1.1.0 compatible client](https://agent-plugins.org/compatible-clients) — including **VS Code**, **Grok Build (formerly Cursor)**, **GitHub Copilot**, **ChatGPT & Codex**, **Kiro**, **Hermes Agent**, and **OpenClaw** — at the cloned `dataforstartups-plugin` folder. The client loads:

- `plugin.json` — plugin metadata, `privacyPolicyUrl`, `termsOfServiceUrl`, and schema version (`1.1.0`)
- `mcp.json` — the `dataforstartups` Streamable HTTP MCP server
- `skills/dataforstartups/SKILL.md` (and `references/datasets.md`) — discovery workflow, tool guidance, and schema reference for all 11 datasets
- `assets/icon.png` / `assets/icon.svg` — plugin icon

## Claude Code

Register the remote MCP server:

```bash
claude mcp add --transport http dataforstartups https://api.dataforstartups.io/mcp
```

Then run `/mcp` inside Claude Code, select `dataforstartups`, and complete browser sign-in. Restart Claude Code if the server does not appear in `/mcp`.

To add the skill too, copy it into your Claude skills folder:

```bash
mkdir -p ~/.claude/skills
cp -R dataforstartups-plugin/skills/dataforstartups ~/.claude/skills/
```

## Codex

Add the server to `~/.codex/config.toml`:

```toml
[mcp_servers.dataforstartups]
url = "https://api.dataforstartups.io/mcp"
```

Start OAuth sign-in:

```bash
codex mcp login dataforstartups
```

Restart Codex if it was running when you edited `config.toml`.

## Grok Build (formerly Cursor) and Kiro

Install this Agent Plugin directly via the client's plugin loader, or merge `dataforstartups` into `mcpServers` in `.cursor/mcp.json` or `.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "dataforstartups": {
      "url": "https://api.dataforstartups.io/mcp"
    }
  }
}
```

## VS Code and GitHub Copilot

Install this Agent Plugin directly via VS Code's Agent Plugins loader, or merge `dataforstartups` into `servers` in `.vscode/mcp.json`:

```json
{
  "servers": {
    "dataforstartups": {
      "type": "http",
      "url": "https://api.dataforstartups.io/mcp"
    }
  }
}
```

Open the client's MCP settings, locate `dataforstartups`, and sign in via the browser.

## Other MCP clients

Register a remote MCP server named `dataforstartups` using Streamable HTTP at `https://api.dataforstartups.io/mcp`. The client handles OAuth discovery and token storage automatically.

## Verification checklist

After installing in a target client, verify all four behaviors before declaring client support:

1. **Discovery**: Confirm the client discovers the `dataforstartups` skill (including `references/datasets.md`) and MCP server without schema or manifest warnings.
2. **Browser sign-in**: Trigger authentication and verify the OAuth flow opens `https://app.dataforstartups.io`, completes sign-in, and returns a working session (`list_datasets` returns all 11 datasets: `startup-directories`, `mcp-directories`, `design-directories`, `mac-app-directories`, `startup-credits`, `oss-perks`, `x-launches`, `ambassador-programs`, `founder-posts`, `ugc-posts`, and `angel-investors`).
3. **Successful search**: Run a `query_dataset` call (for example, `dataset: "startup-directories"`, `filters: { "status": "live" }`, `limit: 5`, or `dataset: "startup-credits"`, `sort: "value_usd"`, `limit: 5`) and confirm returned facts are separated from recommendations, `last_verified` is cited, and no submission/application is claimed. Every returned row counts towards the rows of the month.
4. **Denied export (Free plan)**: Call `export_dataset` on a Free account and verify the client surfaces the `payment_required` error with its `checkout_url` without retrying in a loop. On a paid plan the link works for 15 minutes and 3 downloads.
