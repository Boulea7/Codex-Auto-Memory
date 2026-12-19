# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory stores project conventions, preferences and decisions in a local `MEMORY.md` index and Markdown topic files. Edit the files directly and preview what Codex will see when you start a new session.

## Install and verify

Use Node 20+. Set up the Codex CLI before using `cam run`. After installation, try the example in a temporary Git repository.

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam memory
```

`cam --version` should print a version number. `cam init` lists storage paths, creates `codex-auto-memory.json` and `.codex-auto-memory.local.json` if missing, and adds the latter to `.gitignore`. Passing `--force` overwrites existing settings.

## Save a project convention

```bash
cam remember "camdemo Use pnpm for tests" --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

Look for `camdemo` in the search results. The last command previews startup memory. Once you’re comfortable sharing that context with Codex, start a session with `cam run`. When it ends, the wrapper tries to extract durable memories from the session logs. The default extractor calls Codex. Keep sensitive information out of your notes.

| cam | Codex Auto Memory |
| --- | --- |
| `cam memory --recent` | Inspect storage paths and recent sync history |
| `cam session status` | Check session continuity. Automatic continuity loading and saving are off in new configurations. Durable memory still works |
| `cam forget camdemo --scope project --archive` | Archive matching project entries. Omitting `--archive` deletes all matches |

## Other installation options

### GitHub Release tarball

Pick a [GitHub release](https://github.com/Boulea7/Codex-Auto-Memory/releases) and replace every `<version>` below with its version number without the leading `v`.

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
npm install --global ./codex-auto-memory-<version>.tgz
```

### Build from source

Use pnpm 10.11.0 from the root of the source checkout.

```bash
pnpm install
pnpm build
pnpm link --global
```

<details>
<summary>Ask Claude Code, OpenCode or Codex to install it</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, use the GitHub Release tarball instructions in this README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## [Documentation hub (English)](./docs/README.en.md)

- [Architecture](./docs/architecture.en.md) · [Session continuity](./docs/session-continuity.md) · [Release checklist](./docs/release-checklist.md)
- [Contributing](./CONTRIBUTING.md) · [Issue Chooser](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md)
- [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
