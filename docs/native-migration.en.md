# Native migration criteria

[简体中文](./native-migration.md) | [Architecture](./architecture.en.md) | [Code and tests](../CONTRIBUTING.md#find-the-implementation-and-tests)

For this repository, native Codex memory and hooks are still not ready to replace the wrapper until the checks below pass. This is a project acceptance decision. Feature availability depends on the installed Codex build.

## Gather evidence

1. Record the Codex version, `codex features list` and `cam doctor --json`. The parser in `src/lib/runtime/codex-features.ts` checks `memories` and `codex_hooks`. It reports `tui` or `tui_app_server` separately as `readiness.appServer`, which may be null.
2. Compare the observed behavior with the official references below. Record the date, documented maturity, event timing, configuration scope and any differences across supported versions.
3. Exercise startup, resume, fork, compaction and exit with reproducible fixtures. Verify what evidence survives each event, including missing features and failed writes. Keep the wrapper fallback available.

## Conditions for switching defaults

- The required behavior is documented, stable across releases and reproducible in CI or deterministic local tests.
- The replacement preserves editable Markdown topics, a compact `MEMORY.md` index, project and worktree isolation, correction, archive, retrieval and audit history.
- Temporary continuity retains its own line budget, rendered source paths, omissions and recovery rules. Verify the [session contract](./session-continuity.md) after compaction.
- Compare the candidate with the rollout JSONL and wrapper implementation at the `SessionSource`, `MemoryExtractorAdapter` and `RuntimeInjector` interfaces in `src/lib/runtime/contracts.ts`. Check the resulting files through the `MemoryStore` class in `src/lib/domain/memory-store.ts`.

Local helpers, skills and retrieval MCP can evolve independently as long as they preserve these data boundaries.

## Official references for reassessment

- Codex CLI overview: <https://developers.openai.com/codex/cli>
- Codex feature maturity: <https://developers.openai.com/codex/feature-maturity>
- Codex changelog: <https://developers.openai.com/codex/changelog>
- Codex config basics: <https://developers.openai.com/codex/config-basic>
- Codex config reference: <https://developers.openai.com/codex/config-reference>
