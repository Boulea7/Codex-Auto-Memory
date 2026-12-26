# Release checklist

Release only when the candidate has a focused change summary, passing tests, current docs and review evidence. Record the exact commit, package version, checks, remaining findings and publication route.

## Before tagging

1. Compare the five landing pages and matching docs hubs with the built CLI. Check Node 20+, the npm and GitHub Release tarball commands, source setup with pnpm, language labels, the issue chooser and private reporting links. Update both architecture and migration translations together. See the [Code and tests](../CONTRIBUTING.md#find-the-implementation-and-tests).
2. Run `pnpm install --frozen-lockfile` and `pnpm verify:release`. This runs `verify:ci` including type checks, docs contract, reviewer and CLI smoke, source tests, coverage, build, compiled CLI smoke, pack dry run and installed tarball smoke. Use the [package scripts](../package.json) to isolate failures.
3. Check `node dist/cli.js --version` against `package.json`. Review `pnpm pack:check` for stale outputs and missing files. Include compiled code, docs, schemas, all READMEs, contributor and support files, changelog and license. Run build and packaging checks serially because prepack rebuilds `dist/`. Use `pnpm pack:release` to produce a local tarball. It replaces `.release-artifacts/`.
4. Confirm the installed package runs `cam --version` and `cam session status --json`. Compare help, text and JSON across source, compiled and installed commands. Use `test/dist-cli-smoke.test.ts` and `test/tarball-install-smoke.test.ts` for field-level checks.
5. Run `node dist/cli.js audit` manually and record medium or high findings. Inspect `doctor --json` for native signals, topic and layout diagnostics, retrieval health and recommended commands. A missing `readiness.appServer` signal can be null. Follow [migration criteria](./native-migration.en.md) before changing compatibility claims.
6. Confirm Actions has the Release workflow enabled and a completed, successful **push** run of CI for the exact commit to tag. A pull request run alone does not qualify. Check the OS and Node matrix in `.github/workflows/ci.yml`. Before changing the pnpm action pin, review run 24561707575, pnpm/action-setup issues 225–228 and pnpm/pnpm issue 11264.
7. Check package ownership and whether the exact version already exists on npm. For automatic publication of a new version, configure the repository GitHub Actions `NPM_TOKEN` secret and verify the publishing identity and access before tagging.

## Runtime checks

Use a disposable repository, isolated home and synthetic rollout fixtures. Run commands with `node dist/cli.js` from the checkout, targeting the fixture with `--cwd` where supported. Repeat critical paths using the installed binary. Keep real host settings and sessions out of write tests.

### Startup and changes

- On an empty project, `memory --json`, `session status`, `session load` and doctor checks must leave the layout untouched. `memory reindex --scope all --state all --json` should report `rebuilt: []`. Test `init`, repeat initialization and intentional `--force` replacement in the fixture.
- Seed active, archived, duplicate, low-signal and unsafe entries. Check `memory --print-startup` against the [startup rules](./architecture.en.md#startup). Verify line budgets, rendered sections, highlights, refs and omissions by scope, target and stage. Unsafe topics should appear in diagnostics and stay out of rendered highlights and topic references.
- Run `remember` twice, then exercise multi-term `forget`, archive and missing matches with JSON. Compare matched, applied, noop, warning and entry counts. Check latest applied lifecycle versus latest attempt, lineage, history paths, timeline-only entries and follow-up commands. Empty matches should yield no fabricated refs or actions.
- Check `sync` and `memory --recent --json` for conflict suppression, rejected operations, reasons and counts. Verify recovery metadata and the `subagent-rollout` skip for durable sync.

### Retrieval

- Compare `recall search pnpm --json`, `recall timeline <ref> --json` and `recall details <ref> --json` with the read-only `search_memories`, `timeline_memories` and `get_memory_details` tools from `mcp serve`.
- Check `state=auto, limit=8` with an active hit, archived fallback and complete miss. Test `--state all` with global sorting and truncation. Compare `stateResolution`, `executionSummary`, ranks, result windows and totals against per-path matched, returned and dropped counts. Keep query hints separate from results.
- Test healthy, mixed and degraded indexes. Inspect retrieval mode, fallback reason and unsafe topic diagnostics even with a healthy index. Verify `memory reindex` rebuilds only the requested retrieval indexes, preserving Markdown and audit logs.
- Resolve active and archived refs. Compare timeline and details with Markdown, warnings, latest state, session, rollout, history, lineage and `latestAudit`.

### Session continuity and Dream

- Exercise [save, refresh and wrapper auto-save](./session-continuity.md#rollout-selection) with different sources. Verify `action`, `writeMode`, `rolloutSelection`, scope matching, unreadable files and the difference between automatic primary selection and explicit child-session paths.
- Inject summary and audit failures separately. Check restoration after a partial summary write and `summary-write` versus `audit-write` recovery. A successful retry should clear only matching recovery data.
- Compare status and load against the latest audit, confidence, warnings and recent history. Keep reviewer diagnostics out of the notes. Check `session load --print-startup` and load JSON for candidate versus rendered sources, omitted sections, provenance, mode and `futureCompactionSeam`. Verify optional continuity, Resume Context and durable memory in wrapper order.
- Exercise [Dream review](./dream-reviewer-contract.md) (Chinese) from build and inspect through candidate listing, adoption, review and promotion. Verify blocked child-session candidates require adoption. Confirm approval precedes durable writes and team hints remain separate from durable entries.
- Check that `promote-prep` records preparation and `proposal` only inspects artifacts. For instruction candidates, test `--target-file` on preparation and promotion. Check `patchPreview`, `artifactPath`, `manualWorkflow` and `applyReadiness`. Neither promotion nor `apply-prep` should edit instructions. Verify stale or rejected artifacts lose recommendations and manual verification closes `manual-apply-pending` as `manual-applied`.

### Host integration

- Compare help and JSON with [host support](./host-surfaces.md) (Chinese). Test `mcp print-config` and `mcp doctor` for Codex, Claude, Gemini and generic clients. Only Codex permits installation and managed guidance. Check project pinning separately from global wiring. Generic diagnostics should leave Codex-specific sections null.
- Repeat `mcp install --host codex` and check preservation of custom fields. Test `mcp apply-guidance --host codex` with existing text, fenced markers and malformed blocks. Ensure guidance remains portable and experimental hooks snippets avoid duplicating the TOML features table.
- Verify `integrations install --host codex` installs MCP, hooks and skills without touching `AGENTS.md`. Test `integrations apply --host codex` with safe and unsafe guidance. Preflight blocks must skip writes and report unattempted steps. For late failures, check rollback of files and dangling symlinks against `rollbackReport`, errors, success flags and per-step effective actions.
- Check `workflowContract` across print-config, both doctors, hooks and skills. Compare execution, model guidance and host wiring, including MCP → local bridge → resolved CLI. Test from another directory with `--cwd` and with `cam` missing from PATH. Keep canonical host wiring on `cam mcp serve`. Verify resolved Node fallback, shell requirements and `post-work-memory-review.sh` running sync, recent review and Dream candidate listing in order.
- Verify runtime, official-user and official-project skill installation. Skills provide guidance only. Compare installed and ready assets, preferred skill surface and recommended install command. Check preferred versus operational routes, blockers, `applyReadiness` and minimal reindex recommendations with `integrations doctor --host codex --json`.

## Publication and recovery

A pushed `v*` tag triggers `.github/workflows/release.yml`. It must equal `v<package.json.version>`. The workflow looks for the successful push CI run among the ten runs returned for that SHA, runs `pnpm verify:release`, then requires exactly one tarball from `pnpm pack:release`.

| npm preflight result | Workflow behavior |
| --- | --- |
| Exact version found | Skip npm publication and proceed to GitHub Release without requiring the token check. This lookup checks the version only. Verify the artifact separately. |
| Version lookup returns E404 | Require the token and `npm whoami`. For an existing package, check that it appears in the account's package list. A missing package is treated as a first publish. |
| Other registry failure, missing required token, failed access check or failed publish | Stop before uploading the GitHub Release asset. Resolve the cause before retrying. |

For new versions the workflow runs `npm publish --provenance --access public` on the packed tarball and uses that file for the GitHub Release. It creates the release with generated notes or replaces the same-named asset on an existing release.

For a **manual fallback**, use an authenticated maintainer machine at the verified commit, pack and verify the tarball, then publish that file to npm if the version is still missing. Record the publication route and checksum. Rerun the release workflow and compare the GitHub asset with the npm artifact, since a rerun packs again. Verify both install routes before announcing the release.
