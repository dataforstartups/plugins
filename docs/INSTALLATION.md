# Client Installation

Packaging this repository follows the [Agent Plugins v1.1.0 specification](https://agent-plugins.org/specification), which makes the manifest, MCP config, and skill portable across conformant clients. **Packaging does not publish the plugin to any client marketplace.**

Before listing a client as supported, install the package in that client and complete the verification checks below.

## Remote server details

| Setting | Value |
| --- | --- |
| Server name | `dataforstartups` |
| URL | `https://api.dataforstartups.io/mcp` |
| Transport | Streamable HTTP (`streamable-http`) |
| Authorization | Browser OAuth at `https://app.dataforstartups.io` |

No API keys, tokens, or client secrets are included in `mcp.json`.

## Agent Plugins clients

Point any Agent Plugins v1.1.0 client at this repository directory (or the portable plugin tarball from a tagged GitHub Release). The client loads:

- `plugin.json` — plugin metadata and schema version (`1.1.0`)
- `mcp.json` — the `dataforstartups` Streamable HTTP MCP server
- `skills/dataforstartups/SKILL.md` — directory discovery workflow and tool guidance
- `assets/icon.png` / `assets/icon.svg` — plugin icon

## Claude Code

Register the remote MCP server:

```bash
claude mcp add --transport http dataforstartups https://api.dataforstartups.io/mcp
```

Then run `/mcp` inside Claude Code, select `dataforstartups`, and complete browser sign-in. Restart Claude Code if the server does not appear in `/mcp`.

To install the skill alongside the MCP server, load this plugin directory or copy `skills/dataforstartups/SKILL.md` into your Claude skills directory.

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

## Cursor

Merge `dataforstartups` into `mcpServers` in `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (all projects):

```json
{
  "mcpServers": {
    "dataforstartups": {
      "url": "https://api.dataforstartups.io/mcp"
    }
  }
}
```

Open Cursor Settings, locate `dataforstartups` in the MCP server list, and log in via the browser.

## Other MCP clients

Register a remote MCP server named `dataforstartups` using Streamable HTTP at `https://api.dataforstartups.io/mcp`. The client handles OAuth discovery and token storage automatically.

## Verification checklist

After installing in a target client, verify all four behaviors before declaring client support:

1. **Discovery**: Confirm the client discovers the `dataforstartups` skill and MCP server without schema or manifest warnings.
2. **Browser sign-in**: Trigger authentication and verify the OAuth flow opens `https://app.dataforstartups.io`, completes sign-in, and returns a working session (`list_datasets` returns `mac-app-directories`, `design-directories`, `mcp-directories`, and `startup-directories`).
3. **Successful search**: Run a `query_directories` call (for example, `dataset: "startup-directories"`, `filters: { "status": "live" }`, `limit: 5`) and confirm returned facts are separated from recommendations, `last_verified` is cited, and no submission is claimed.
4. **Denied export (Free plan)**: Call `export_dataset` on a Free account and verify the client surfaces the `payment_required` error with its `checkout_url` without retrying in a loop.
