# Dream Reviewer Contract

[代码与测试索引](../CONTRIBUTING.md#find-the-implementation-and-tests)

Dream 把会话摘要、相关记忆和待审候选保存在独立 JSON 文件。构建快照、记录审查结论、写入长期记忆是三种不同的操作。

## 查看线索

- `cam dream build` 手动写入快照和审计记录，无需开启自动构建。要用 `cam dream inspect` 只读查看快照，请将 `dreamSidecarEnabled` 设为 `true`，否则即使已有快照也会显示 `disabled`。
- `cam memory --json` 包含 `instructionLayer`、`loadReasons`、`startupBudgetLedger` 和 `dreamSidecar`。
- `cam session status --json` 和 `cam session load --json` 提供 `resumeContext` 和 `dreamSidecar`。
- `cam recall search pnpm --json` 的 `querySurfacing` 提供 `suggestedDreamRefs`、`suggestedInstructionFiles` 和 `suggestedTeamEntries`。

## 快照与审计

以下路径相对于记忆目录下的 `projects/<project-id>/`。

- 项目快照位于 `dream/shared/latest.json`，工作树快照位于 `dream/locals/<worktree-id>/latest.json`。
- 构建日志和恢复标记分别位于 `audit/dream-sidecar-log.jsonl` 和 `audit/dream-sidecar-recovery.json`。
- 快照包含 `continuityCompaction`、`relevantMemoryRefs`、`promotionCandidates` 和 `teamMemory`。候选分为指令类 `instructionLikeCandidates` 和长期记忆类 `durableMemoryCandidates`。

## 候选审查与写入

命令均以 `cam dream` 开头。先用 `candidates` 找到候选，再用 `--candidate-id <id>` 指定条目。审查队列保存在 `dream/review/registry.json`，审计和恢复文件分别为 `audit/dream-candidate-log.jsonl` 与 `audit/dream-candidate-recovery.json`。

| 子命令 | 作用和写入范围 |
| --- | --- |
| `candidates` | 列出候选。子会话候选默认处于 blocked 状态 |
| `adopt` | 允许受阻的子会话候选进入主审查流程，仍需审核 |
| `review` | 必须从 `--approve`、`--reject`、`--defer` 中选一项。只记录审核决定，不写长期记忆 |
| `promote-prep` | 记录准备状态和审计。长期记忆候选预览目标与生命周期，指令候选可生成提案文件 |
| `promote` | 经批准的长期记忆通过现有写入与审计流程落盘。指令候选只生成提案，进入 `manual-apply-pending` |
| `proposal` | 只读查看提案，不改变审查状态 |
| `apply-prep` | 更新提案文件与审查状态，准备人工应用步骤，不接受 `--target-file` |
| `verify-apply` | 人工应用后验证指令区块，确认成功才将候选标为 `manual-applied` |

## 指令提案

Dream 不直接改写指令文件。用 `promote-prep` 或 `promote` 的 `--target-file` 在仓库已发现的指令文件中指定目标。该选择不改变默认排序。检查 `selectedTarget`、`rankedTargets`、`guidanceBlock` 和 `patchPreview`，再按 `artifactPath`、`manualWorkflow` 和 `applyReadiness` 核对本地文件、摘要和差异。

候选处于 `manual-apply-pending` 时，若就绪状态为 `stale`，重新运行 `promote-prep` 和 `promote`。若为 `blocked`，先按 `blockedReason` 修复目标文件中重复或不成对的托管区块标记，再运行这两个命令。确认状态为 `safe` 后，人工应用提案并执行 `verify-apply`。

## 自动构建与只读查询

同时开启 `dreamSidecarEnabled` 和 `dreamSidecarAutoBuild` 时，包装器启动可按需使用最新主会话重建快照。普通 `cam memory` 查看、`cam dream inspect`、`cam recall`、MCP 检索和 `cam session status` / `load` 遇到快照或团队索引缺失时只报告诊断，不隐式重建。

`TEAM_MEMORY.md` 是仓库内的团队清单，条目来自 `team-memory/*.md`。项目索引通过 `dreamSidecar.teamMemory`、`resumeContext.suggestedTeamEntries` 和 `querySurfacing.suggestedTeamEntries` 提供只读提示。包装器启动时，若有查询线索和团队清单，开启 `dreamSidecarAutoBuild` 即可按需构建团队索引，即使 `dreamSidecarEnabled` 为 false。团队条目不支持长期记忆的 `timeline` 和 `details`。

## 启动和验证

团队提示和 Dream 引用只进入包装器的 Resume Context，不进入 `MEMORY.md`。具体顺序见[启动上下文](./architecture.md#启动上下文)。项目没有常驻的 Dream 后台服务。

运行 `pnpm test test/dream-sidecar.test.ts test/session-command.test.ts test/memory-command.test.ts test/recall-command.test.ts` 检查候选与查询行为。配置和存储变更另看 `test/config-loader.test.ts` 和 `test/memory-store.test.ts`。发布前按[发布检查表](./release-checklist.md)（英文）验收。
