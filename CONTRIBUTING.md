# Contributing

## Repository map

Start with the behavior you need to change. Follow the command into its implementation, then run the matching tests. Paths below are relative to the [source checkout](https://github.com/Boulea7/Codex-Auto-Memory). You can browse [source](https://github.com/Boulea7/Codex-Auto-Memory/tree/main/src) and [tests](https://github.com/Boulea7/Codex-Auto-Memory/tree/main/test) without installing anything. These links follow main. For a released version, match `cam --version` to its tag in [Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases).

The npm package includes `dist/cli.js`, schemas and docs. Development commands below require the source checkout. For installed usage, see [setup](./README.en.md), [guides](./docs/README.en.md), [changes by version](./CHANGELOG.md) and [support](./SUPPORT.md).

```text
.
├── src/
│   ├── cli.ts                       CLI entry point
│   └── lib/
│       ├── cli/register-commands.ts command names, flags and help
│       ├── commands/                action dispatch and output
│       ├── runtime/                 runtime-context.ts, session source and wrapper injection
│       ├── config/                  schema, precedence and writes
│       ├── domain/
│       │   ├── project-context.ts   project and worktree identity
│       │   ├── startup-memory.ts    scope order, highlights and line budget
│       │   ├── resume-context.ts    wrapper pointers and reviewer hints
│       │   ├── rollout.ts           JSONL evidence and provenance
│       │   ├── sync-service.ts      extraction, review and persistence
│       │   ├── memory-*.ts          Markdown store, lifecycle, retrieval and audit
│       │   ├── session-continuity*  temporary summaries, storage and recovery
│       │   └── dream-*.ts           snapshots and promotion candidates
│       ├── extractor/               prompts, heuristics, conflict checks and summarizers
│       ├── integration/             host config, guidance and installable assets
│       ├── mcp/retrieval-server.ts  read-only tools
│       ├── security/                audit and patterns
│       └── util/                    files, paths, processes and text
├── schemas/                         memory operations and continuity JSON schemas
├── test/
│   ├── *-command.test.ts            command behavior and JSON output
│   ├── *.test.ts                    domain tests, docs contract and smoke suites
│   ├── fixtures/rollouts/           synthetic JSONL evidence
│   └── helpers/                     isolated CLI, filesystem, session and MCP fixtures
├── README*.md                       five language entry points
├── docs/
│   ├── README*.md                   matching language hubs
│   ├── architecture*.md             startup and storage
│   ├── native-migration*.md         compatibility criteria
│   └── *.md                         feature and release guides below
└── .github/workflows/               ci.yml and release.yml
```

### Find the implementation and tests

Paths in this table start at `src/lib/` and `test/` in the source checkout. Run one suite with `pnpm test test/memory-command.test.ts`. Use the dedicated smoke scripts below for built packages.

| Guide | Implementation | Tests |
| --- | --- | --- |
| [Startup](./docs/architecture.en.md#startup) · [中文](./docs/architecture.md) | `commands/wrapper.ts`, `domain/startup-memory.ts` | `memory-command.test.ts`, `wrapper-session-continuity.test.ts` |
| [Sync](./docs/architecture.en.md#after-codex-exits) | `domain/sync-service.ts`, `extractor/` | `sync-service.test.ts`, `extractor.test.ts` |
| [Storage](./docs/architecture.en.md#storage) | `domain/memory-store.ts`, `config/load-config.ts` | `memory-store.test.ts`, `config-loader.test.ts` |
| [Retrieval (中文)](./docs/integration-strategy.md) | `domain/memory-retrieval.ts`, `mcp/retrieval-server.ts` | `recall-command.test.ts`, `retrieval-contract.test.ts` |
| [Hosts (中文)](./docs/host-surfaces.md) | `integration/mcp-hosts.ts`, `integration/codex-stack.ts` | `mcp-command.test.ts`, `integrations-command.test.ts` |
| [Continuity](./docs/session-continuity.md) | `commands/session.ts`, `domain/session-continuity-persistence.ts` | `session-command.test.ts`, `session-continuity.test.ts` |
| [Dream (中文)](./docs/dream-reviewer-contract.md) | `commands/dream.ts`, `domain/dream-candidates.ts` | `dream-sidecar.test.ts`, `instruction-proposal.test.ts` |
| [Native migration](./docs/native-migration.en.md) · [中文](./docs/native-migration.md) | `runtime/codex-features.ts`, `commands/doctor.ts` | `codex-features.test.ts`, `doctor-command.test.ts` |
| [Release](./docs/release-checklist.md) | `cli/register-commands.ts`, package scripts and workflows | `docs-contract.test.ts`, `dist-cli-smoke.test.ts`, `tarball-install-smoke.test.ts` |

## Development and tests

Use Node 20+ and pnpm 10.11.0. Run `pnpm install --frozen-lockfile` and `pnpm dev --help`. For commands that write files, use a disposable project and isolated home directories as in `test/helpers/cli-runner.ts`.

| Change | Start with |
| --- | --- |
| Docs or packaging contract | `pnpm test:docs-contract` |
| Continuity or reviewer output | `pnpm test:reviewer-smoke` |
| Command behavior or host integration | `pnpm test:cli-smoke` |
| Compiled CLI or help | `pnpm test:dist-cli-smoke` (builds first) |
| Package contents or installed behavior | `pnpm test:tarball-install-smoke` |

Run `pnpm lint` and `pnpm test` for the source suite. The two build-dependent smoke tests run separately and share `dist/`, so run them serially. For full verification use `pnpm verify:ci`. See [package scripts](./package.json) and the [release checklist](./docs/release-checklist.md).

## Pull requests

- Keep the change focused. Explain the user-visible effect, tests run and remaining gaps in the [PR template](https://github.com/Boulea7/Codex-Auto-Memory/blob/main/.github/pull_request_template.md).
- Cover logic changes with tests. Update the matching docs above for behavior, configuration and file layout changes. Keep sibling languages aligned or identify any remaining gaps.
- Verify compiled and installed behavior for changes to packaging, help, integration readiness, MCP snippets, managed `AGENTS.md` guidance or skill locations.
- Keep the CLI stable during refactors. Favor small modules, editable Markdown and English code comments. Evaluate external patterns against the Codex workflow and its audit requirements.

## Coding guidelines

- Register commands in `src/lib/cli/register-commands.ts` and compose dependencies in `src/lib/runtime/runtime-context.ts`.
- Keep rollout selection and dispatch in `commands/session.ts`, output formatting in `commands/session-presenters.ts` and shared writes in `domain/session-continuity-persistence.ts`. Preserve the [selection and merge rules](./docs/session-continuity.md#rollout-selection). Keep confidence and warnings in audit output.
- Test session commands and wrapper auto-save separately. Reuse the fixtures in `test/helpers/`.

## Reporting Issues

When opening a bug, include:

- your OS
- Node and pnpm versions
- Codex CLI version
- whether the session ran through `cam run`, `cam exec`, `cam resume`, or `cam session`
- relevant memory directory structure or rollout path if safe to share
- output of `cam audit --json` and `cam doctor --json` if available

Please redact secrets before posting logs or memory files.
