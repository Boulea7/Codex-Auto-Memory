# Documentation

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English docs hub](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

## Start here

1. [Install and try it](../README.en.md) · `cam --version` should print a version number.
2. `cam init` creates missing config files (`codex-auto-memory.json` and `.codex-auto-memory.local.json`), adds the latter to `.gitignore` and excludes the session directory locally in Git. The `--force` flag overwrites existing settings. Run `cam memory` to check the effective storage paths.
3. `cam memory --print-startup` · This previews only the durable memory block. Look for selected `Highlights` under `Startup memory`. The preview rebuilds existing `MEMORY.md` indexes in memory without writing them to disk. When editing topic files by hand, preserve the entry format and preview again.
4. From the project directory, use `CAM_WRAPPER_INJECTION=mcp cam run` to [send startup memory automatically](./native-migration.en.md) for this invocation. The same prefix works with `cam exec`, `cam resume` and `cam exec resume`. The context travels in the namespace description of a temporary read-only tool. No tool call is needed. Resumed history may retain earlier snapshots.

### Configuration warning

After initialization, `cam memory` may report `Ignored session continuity local settings`. The tool ignores continuity settings in shared project config. Automatic loading and saving of session summaries are off by default. Durable memory still works. To enable either option, set `sessionContinuityAutoLoad` or `sessionContinuityAutoSave` to `true` in `.codex-auto-memory.local.json`, then check `cam session status`.

### Review syncs and archive the example

Use `cam memory --recent` to review recent syncs. The command below archives every matching active project entry. Omitting `--archive` deletes them. A search with no active matches can still return archived entries.

```bash
cam forget camdemo --scope project --archive
```

## Other installation options

### GitHub Release tarball

Pick a [GitHub release](https://github.com/Boulea7/Codex-Auto-Memory/releases) and replace every `<version>` below with its version number without the leading `v`.

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
```

To install the download or build from source, see [Other installation options in the README](../README.en.md).

<details>
<summary>Ask Claude Code, OpenCode or Codex to install it</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, follow the GitHub Release tarball instructions in the project README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## Technical guides

| Task | Language |
| --- | --- |
| Find code, tests and docs | [English](../CONTRIBUTING.md#repository-map) |
| Trace startup and locate stored files | [中文](./architecture.md) · [English](./architecture.en.md) |
| Compare host integrations | [中文](./host-surfaces.md) |
| Understand integration choices | [中文](./integration-strategy.md) |
| Check how session summaries are saved and refreshed | [English](./session-continuity.md) |
| Review Dream output | [中文](./dream-reviewer-contract.md) |
| Evaluate a move to native Codex memory | [中文](./native-migration.md) · [English](./native-migration.en.md) |
| Verify a release | [English](./release-checklist.md) |

[Contributing](../CONTRIBUTING.md) · [Changelog](../CHANGELOG.md) · [Issue Chooser](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](../SUPPORT.md) · [SECURITY.md](../SECURITY.md) · [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) · [Apache-2.0](../LICENSE)
