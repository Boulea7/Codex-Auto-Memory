# Session Continuity

[Code and tests](../CONTRIBUTING.md#find-the-implementation-and-tests)

Use continuity to resume unfinished work across conversations or worktrees. Keep lasting commands, preferences and architectural decisions in [durable memory](./architecture.en.md). Continuity stores editable working notes locally. It provides neither transcript archiving nor cloud sync.

## Inspect before writing

- `cam session status` shows generation, rollout path, evidence counts, written paths and recent audit history. `cam session load` adds both layers and the merged brief. Both are read-only.
- `cam session load --print-startup` previews the temporary block. Check it against the current checkout and the user's latest request. `cam memory --print-startup` previews the durable block separately.
- `cam session open` creates the local continuity directory if needed and opens it. `cam session clear` removes selected state. Review the scope first, especially in legacy mode where clearing local state removes files ending in `-session.tmp`.
- `cam session save` keeps merge semantics. It can use existing summaries when generating the next brief.
- `cam session refresh` ignores existing continuity during generation and replaces the selected layers directly. It does not clear files first. Check `action`, `writeMode` and `rolloutSelection` in JSON to verify the source and operation.

## Rollout selection

Read each row from left to right. The first available source wins.

| Action | Sources in priority order | Write mode |
| --- | --- | --- |
| Manual save | Explicit `--rollout` → matching recovery marker → latest primary project rollout → latest matching audit entry | Merge |
| Manual refresh | Explicit `--rollout` → matching recovery marker → latest matching audit entry → latest primary project rollout | Replace |
| Wrapper auto-save | Latest primary rollout among candidates for this run. Skip if none qualify. | Merge |

The default `--scope both` requires a `both` marker or audit entry. A `project` or `project-local` request can also reuse a `both` record. Only the requested layers are written. If a selected file cannot be read, the command fails without trying the next source.

The primary-rollout filter applies to automatic discovery. Explicit paths and paths from matching recovery or audit records can select a subagent rollout. Durable `cam sync` separately skips subagent evidence.

## Storage and configuration

| Layer | Default path | Purpose |
| --- | --- | --- |
| Shared project | `~/.codex-auto-memory/projects/<project-id>/continuity/project/active.md` | Progress and decisions shared across Git worktrees |
| Project-local | `<project-root>/.codex-auto-memory/sessions/active.md` | Local edits, environment notes and next steps |

With `sessionContinuityLocalPathStyle` set to `claude` instead of the default `codex`, the local path is `<project-root>/.claude/sessions/<date>-<short-id>-session.tmp`. Reads use the latest modified session file. Merge uses today's path. Replace reuses the active file if present and keeps older files.

Both `sessionContinuityAutoLoad` and `sessionContinuityAutoSave` default to false. Set these, the path style or `maxSessionContinuityLines` in `.codex-auto-memory.local.json`, user config or managed config. Even though `cam init` writes defaults into shared `codex-auto-memory.json`, the runtime ignores continuity settings from that file.

## Continuity data model

The summarizer produces `project` and `projectLocal` layers. Both carry `goal`, `confirmedWorking`, `triedAndFailed`, `notYetTried`, `incompleteNext` and `filesDecisionsEnvironment`.

Shared notes usually contain verified results, failed attempts, decisions and prerequisites. Local notes usually carry exact next steps, edits and local-only evidence. File notes prefer repository-relative paths and recognize both diff and managed patch syntax. Generic requests like “Continue” should preserve a saved goal and avoid inventing next steps. Concrete questions can still identify a goal.

## Extraction checks

The default `extractorMode=codex` prompt groups successful and failed commands, file writes, explicit next steps and untried ideas. The runtime validates the returned JSON. Malformed output, missing layers or an empty summary despite clear evidence trigger the heuristic fallback.

Conflicting package-manager, storage and retrieval instructions can produce reviewer warnings. References and required services can coexist without implying a conflict.

## Audit and recovery

Keep summaries compact because reviewer/debug data belongs in an audit surface. Under `projects/<project-id>/audit/` in the memory root, inspect these files.

- `session-continuity-log.jsonl` records preferred and actual extractor, fallback reason, confidence, warnings, evidence counts, rollout and written paths. The `trigger` distinguishes manual save, manual refresh and wrapper auto-save. The `writeMode` distinguishes merge and replace.
- `session-continuity-recovery.json` is a best-effort failure marker. For `summary-write`, the store attempts to restore snapshots after a file write fails. For `audit-write`, summary files were already written. Verify their contents before retrying. Successful persistence attempts to clear only a matching marker. Trigger and write mode explain the failure but do not identify the marker.

All four commands expose `latestContinuityAuditEntry` and `recentContinuityAuditEntries` in JSON. Save and refresh return `diagnostics`. Load and status return `latestContinuityDiagnostics`. The compact prior-history preview groups consecutive repeats, keeping distinct triggers and write modes separate.

## Startup behavior

With auto-load enabled and merged state available, the wrapper prepends a bounded `# Session Continuity` block (default 60 lines). It can also include a separate `# Resume Context` with pointers even when auto-load is off. The durable block follows. See [startup ordering](./architecture.en.md#startup).

Status and load JSON expose `resumeContext` with goal, next steps, instruction files, `suggestedDurableRefs` and `suggestedTeamEntries`. These hints never promote candidates. Wrapper startup may refresh a Dream snapshot when both `dreamSidecarEnabled` and `dreamSidecarAutoBuild` are true. Status and load leave missing or stale indexes untouched. See [Dream review](./dream-reviewer-contract.md) (Chinese).

Use `cam session load --json` to inspect the compiled block.

- `sourceFiles`: only the source continuity files that actually rendered into the bounded startup block
- `candidateSourceFiles`: all candidate continuity files that were considered before the line budget was applied
- `sectionsRendered`: whether each startup section (`sources`, `goal`, `confirmedWorking`, `triedAndFailed`, `notYetTried`, `incompleteNext`, `filesDecisionsEnvironment`) actually rendered
- `omissions` / `omissionCounts`: reviewer-visible budget trimming for source provenance and sections
- `continuitySectionKinds` / `continuitySourceKinds`: compact structural summaries for what kinds of startup continuity were present
- `continuityProvenanceKind`: currently `temporary-continuity`
- `continuityMode`: currently `startup`
- `futureCompactionSeam`: a structured placeholder that marks where future compact/session-summary rebuilds should re-enter the startup contract

For native compatibility criteria and upstream references, see [native migration](./native-migration.en.md).
