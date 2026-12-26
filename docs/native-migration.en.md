# Native migration criteria

[简体中文](./native-migration.md) | [Architecture](./architecture.en.md) | [Code and tests](../CONTRIBUTING.md#find-the-implementation-and-tests)

For this repository, native Codex memory and hooks are still not ready to replace the wrapper until the checks below pass. This is a project acceptance decision. Feature availability depends on the installed Codex build.

## Wrapper compatibility

By default, `cam run`, `cam exec` and `cam resume` pass `-c base_instructions=…` through `src/lib/runtime/wrapper-injector.ts`. Codex CLI 0.179.0 rejects this argument before sending a model request. In 0.180.0, the [top-level field list](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/utils/cli/src/legacy_fields.rs#L8-L33) also omits this key and the [override validator](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/utils/cli/src/config_override.rs#L108-L122) rejects unknown fields.

If you see `unknown configuration field`, you can still use `cam remember`, `cam recall` and `cam memory --print-startup`, or query a configured read-only MCP server. A successful preview or `--help` check does not establish that the model received any memory.

### Opt in per invocation

Run one of these commands from the target project directory. Repeat the prefix on each launch or resume. Only the exact value `mcp` selects this mode.

```bash
CAM_WRAPPER_INJECTION=mcp cam run
CAM_WRAPPER_INJECTION=mcp cam exec "List the project test commands"
CAM_WRAPPER_INJECTION=mcp cam resume --last
CAM_WRAPPER_INJECTION=mcp cam exec resume --last "Continue the review"
```

- Use a local session in the same working directory. Change directories with `cd` first. The wrapper rejects `-C` or `--cd` targeting another directory and rejects `--remote`.
- CAM checks only the active working directory and cannot verify which project owns a thread. In tests resuming a project A session from project B, the MCP server rejected the original directory A due to a mismatch, but choosing the current directory (`-C .` or `Choose current` in the TUI) sent B’s new snapshot into A’s existing thread. Start a new thread when switching projects to keep their memory separate.
- Codex must load [static MCP tool namespace descriptions](./architecture.en.md) directly. A temporary read-only `snapshot` tool appears in the tool list. No call is needed. [Strict third-party tool handling](https://github.com/openai/codex/blob/def35dcf1e9d26e96d542cbe87d9db15d088cb6b/codex-rs/core/src/tools/spec_plan_strict_third_party_tests.rs#L8-L32) in Codex 0.179.0 can force deferred loading. Tool policies and model differences can also limit delivery. Successful server startup cannot confirm that the model received or used the full text.
- The snapshot goes to the model and may include local paths, project memory and optional session summaries. Use this only in trusted projects and review your memory sources first. Codex may store descriptions in developer messages, logs or session history. Earlier snapshots may coexist with the latest one on resume. Unsetting the variable leaves that history intact.
- The wrapper passes the text through a temporary file. Only metadata such as paths and a digest appear in the added arguments. On Windows, use a private temporary directory because the file inherits its access control list (ACL). Normal exit cleans up the file, but forced termination can leave a copy. File cleanup does not guarantee that child processes have exited. A blank snapshot adds no server. A description exceeding 512 KiB after framing and JSON escaping fails before launch. The server checks the working directory and file digest. Failures never trigger an automatic switch or a second run.

In tests against a local mock endpoint, Codex CLI 0.179.0 and 0.180.0 sent the latest snapshot and kept existing MCP tools in all four cases above. On resume, requests for `gpt-5.5` carried only the latest snapshot. Requests for `gpt-6.3-astra` also carried the earlier snapshot and a notice that the old tool was unavailable. CAM uses a fresh random server name to avoid overwriting existing configuration. Repeated resumes can accumulate duplicate content and extra tool metadata. Interactive tests used `--no-daemon`. Shared daemons, other versions and live model behavior remain unverified.

## Native features and CAM settings

- Codex controls native memory with [`features.memories`](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/features/src/lib.rs#L1742-L1748). [`memories.generate_memories` and `memories.use_memories`](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/config/src/types.rs#L339-L355) govern native generation and use. CAM's `autoMemoryEnabled` controls post-session durable sync. Startup compilation remains active. Session summaries have [separate load and save settings](./session-continuity.md).
- Codex uses [`features.hooks`](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/features/src/lib.rs#L1833-L1839) for native hooks. [`codex_hooks` is a legacy alias](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/features/src/legacy.rs#L48-L51). `cam hooks install` installs local helpers without registering native hooks.

## Gather evidence

1. Record the Codex version and compare `codex features list` with `cam doctor --json`. Some CAM builds recognize only `codex_hooks`, so a missing signal does not mean hooks are disabled. The separate `readiness.appServer` field reports `tui` or `tui_app_server` when available and may be null.
2. Compare the observed behavior with the official references below. Record the date, documented maturity, event timing, configuration scope and any differences across supported versions.
3. Exercise startup, resume, fork, compaction and exit with reproducible fixtures. Verify what evidence survives each event, including missing features and failed writes. Verify delivery in an actual request with synthetic data.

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
