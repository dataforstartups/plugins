# Distribution and Release Checklist

Follow this checklist before tagging a release of `@dataforstartups/plugins`.

## 1. Automated validation

Run schema, skill, asset, containment, and endpoint checks locally (CI runs the same checks on every PR):

```bash
pnpm validate
pnpm test
```

## 2. Endpoint parity with the website

Confirm that `mcp.json`, `skills/dataforstartups/SKILL.md`, `docs/INSTALLATION.md`, and the website all point to the exact same published remote MCP endpoint (`https://api.dataforstartups.io/mcp`):

```bash
pnpm validate -- --website-skill /path/to/dataforstartups/apps/website/skills/dataforstartups/SKILL.md
```

## 3. Target client checks

Install the packaged plugin in each target client listed as supported and verify:

- [ ] **Discovery**: `plugin.json`, `mcp.json`, `skills/dataforstartups/SKILL.md`, and `assets/icon.png` load cleanly.
- [ ] **Browser sign-in**: OAuth opens `https://app.dataforstartups.io`, completes sign-in, and `list_datasets` succeeds.
- [ ] **Successful search**: `query_directories` returns verified rows; the agent separates returned facts from recommendations and does not claim any submission happened.
- [ ] **Denied export**: `export_dataset` on a Free account returns `payment_required` with a `checkout_url` and does not loop.

## 4. Tag and publish canonical skill

1. Bump `version` in `plugin.json`, `package.json`, and `skills/dataforstartups/SKILL.md` (`metadata.version`), and update `CHANGELOG.md`.
2. Create and push a semver tag matching the manifest version (for example, `v0.1.0`):

   ```bash
   git tag -a v0.1.0 -m "v0.1.0"
   git push origin v0.1.0
   ```

3. The `release-skill.yml` workflow validates the package, builds a portable plugin tarball (`dataforstartups-plugin-vX.Y.Z.tar.gz`) containing only the Agent Plugins package files, and attaches both `SKILL.md` and the tarball to the GitHub Release.
4. Update the website (`dataforstartups/dataforstartups`) to pull `SKILL.md` from that tagged release asset rather than editing a separate copy in the website repository.
5. Verify that `https://dataforstartups.io/skill.md` serves the tagged `SKILL.md` and matches `mcp.json`'s endpoint.
