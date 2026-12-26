# Architecture

[简体中文](./architecture.md) | [English docs hub](./README.en.md) | [Code and tests](../CONTRIBUTING.md#find-the-implementation-and-tests)

Codex Auto Memory keeps durable entries in local Markdown topic files. The wrapper prepares context before a Codex session and processes rollout evidence after it exits. Retrieval and optional session recovery use the same project and worktree identities.

## Data flow

```mermaid
flowchart TD
    A[cam run / exec / resume] --> B[Compile startup context]
    B --> C[Run Codex]
    C --> D[Read rollout JSONL]
    D --> E[Extract and review durable operations]
    E --> F[Write topics and rebuild affected indexes]
    F --> G[Record history and sync audit]
    D --> H[Optional continuity summary]
    H --> I[Save shared and local state]
    I --> B
    F --> B
    F --> J[cam recall / cam mcp serve]
```

## Startup

The wrapper assembles these blocks in order. Each preview shows one block. Starting a session also requires [Codex CLI support for the wrapper arguments](./native-migration.en.md).

With `CAM_WRAPPER_INJECTION=mcp`, the wrapper compiles one snapshot per launch or resume. It adds a required stdio MCP server with a fresh random name and requests direct loading for that server via `omit_tools_from=["deferred","code_mode"]`. The namespace description contains the snapshot as JSON. The read-only `snapshot` tool takes no arguments and returns only that same content. No retrieval server installation is needed. Codex config files, existing instructions, prompts and stdin stay intact. The usual settings still control sync and continuity saves on exit.

| Block | When included | Inspect |
| --- | --- | --- |
| Session Continuity | `sessionContinuityAutoLoad` is on and merged state exists. Default budget of 60 lines. | `cam session load --print-startup` |
| Resume Context | When pointers exist, even with auto-load off. Lists instruction files, dream refs, top durable refs and team hints. | Related hints in `cam session status --json` under `resumeContext`. Fields differ from the injected block. |
| Durable memory | Compiled on wrapper startup. Default `maxStartupLines` of 200 applies to this block alone. | `cam memory --print-startup` |

`startup-memory.ts` processes project-local, project and global scopes in that order. It reads active topic entries and checks whether each topic can be safely rewritten. When a scope's `MEMORY.md` exists, the compiler regenerates its quoted index in memory from safe entries. Hand edits to the index can disappear on the next write. Edit managed topic entries or use `cam remember` and `cam forget`.

The payload can include up to four distinct summary highlights (two per scope) and topic references for later lookup. Full topic bodies and archived entries stay out of this block. Check `startupOmissions` and `startupBudgetLedger` in `cam memory --json` for filtering and truncation.

## After Codex exits

- `autoMemoryEnabled` controls automatic durable sync. Turning it off leaves startup compilation and the independent continuity settings in place.
- `rollout.ts` streams JSONL, skips malformed JSON lines and propagates read failures. Parsed messages, calls and outputs remain in memory. Streaming bounds neither line size nor total evidence.
- `sync-service.ts` skips subagent rollouts for durable sync. Extraction and contradiction review favor explicit corrections and suppress conflicting candidates. Updates rebuild affected indexes. Unchanged writes and missing active targets can yield `noop`. History supports timelines and the sync audit records review decisions.
- Wrapper auto-save merges temporary working state from the latest relevant primary rollout when enabled. Manual save and refresh have distinct [selection and recovery rules](./session-continuity.md). Reviewer warnings and confidence belong in the audit.
- Instruction discovery reports files such as `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`. Sync leaves them untouched. [Dream review](./dream-reviewer-contract.md) (Chinese) can stage instruction proposals for manual application or explicitly promote approved durable entries.

## Storage

```text
~/.codex-auto-memory/
├── state.json
├── global/
└── projects/<project-id>/
    ├── project/
    ├── locals/<worktree-id>/
    ├── continuity/project/active.md
    ├── audit/
    ├── dream/
    └── team/retrieval-index.json

<scope>/
├── MEMORY.md
├── <topic>.md
├── retrieval-index.json
├── memory-history.jsonl
└── archive/
    ├── ARCHIVE.md
    ├── <topic>.md
    └── retrieval-index.json
```

Each scope follows the second tree as data accumulates. Use `global/` for personal preferences, `project/` for shared build commands and architecture, and `locals/<worktree-id>/` for worktree-specific notes. Git worktrees share a project via the common Git directory. Outside Git the resolved working directory identifies both scopes.

Local continuity defaults to `<project-root>/.codex-auto-memory/sessions/active.md`.

## Configuration precedence

From lowest to highest, the runtime applies defaults, user config, shared project config, local project config, explicit overrides and managed config.

- When `cam init` creates `.codex-auto-memory.local.json`, it sets `autoMemoryEnabled` to `true`. This overrides a shared `false`. Remove the local key to inherit the shared value.
- The runtime ignores `autoMemoryDirectory` and continuity settings in shared `codex-auto-memory.json`, including continuity defaults written by `cam init`. Use the local file for these overrides.
- The wrapper ignores shared `codexBinary` by default but accepts a local override. `cam doctor` ignores `codexBinary` from both project files, so it may probe a different executable.

## Retrieval and integrations

`cam recall search` defaults to `state=auto, limit=8`. It tries active entries first and searches archives on a miss. Use `timeline` for history and `details` for a selected ref. `cam mcp serve` offers the same read-only workflow. Retrieval indexes are derived JSON files. Search can fall back to Markdown. `cam memory reindex` rebuilds retrieval indexes separately from the Markdown indexes.

`cam integrations install --host codex` installs project MCP configuration, local helpers and a skill. Only `apply` adds managed guidance to that stack. See [host support](./host-surfaces.md) and [fallbacks](./integration-strategy.md) (Chinese), or [native migration criteria](./native-migration.en.md).
