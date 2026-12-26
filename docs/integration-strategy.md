# 集成策略

[代码与测试索引](../CONTRIBUTING.md#find-the-implementation-and-tests)

使用[兼容的 Codex CLI](./native-migration.md) 时，包装器负责启动注入和会话结束后的同步。hook / skill / MCP 让代理在工作中按需查阅同一套 Markdown 记忆。接入不同客户端时，保留统一的检索与审计行为，宿主配置各自处理。Claude、Gemini 和通用客户端采用手动接入（manual-only），详见[宿主支持](./host-surfaces.md)。

## 代理何时读取什么

| 目的 | CLI | MCP 工具 |
| --- | --- | --- |
| 定位相关条目 | `cam recall search <query>` | `search_memories` |
| 查变更历史 | `cam recall timeline <ref>` | `timeline_memories` |
| 读选定条目的完整内容 | `cam recall details <ref>` | `get_memory_details` |

先搜索，再按需查时间线或详情。默认 `state=auto`、`limit=8`，活跃条目未命中才查归档。需要一起比较时显式选 `--state all`。

结果不符合预期时，查看搜索 JSON 的 `stateResolution`、`executionSummary` 和 `searchOrder`。用 `globalLimitApplied`、`truncatedCount` 和 `diagnostics.checkedPaths[]` 中的 `returnedCount`、`droppedCount` 区分未命中、全局截断和回退到 Markdown 的情况。

## 执行路径

1. 优先使用 `cam mcp serve` 提供的只读工具。
2. MCP 不可用时，可用 `cam hooks install` 安装的本地 `memory-recall.sh`。同一安装包还包含兼容脚本和 `recall-bridge.md`。安装这些文件不会给 Codex 注册原生生命周期事件。
3. 桥接脚本不可运行时，使用诊断中解析出的 CLI 启动命令。缺少 PATH 中的 `cam` 时，检查是否有可验证的 Node 和已安装的 CLI 路径。最终以实际检索结果为准。

`cam skills install` 将这套操作写入 `codex-auto-memory-recall` 技能。默认 `runtime` 使用 `$CODEX_HOME/skills` 或 `~/.codex/skills`。用 `--surface official-user` 安装到 `~/.agents/skills`，用 `--surface official-project` 安装到项目的 `.agents/skills`。整套安装或应用使用 `--skill-surface`。技能和 `AGENTS.md` 指引都应与 `workflowContract` 保持一致。

## 工作结束后

`post-work-memory-review.sh` 依次调用 `cam sync`、`cam memory --recent` 和 `cam dream candidates`。同步可能改写长期记忆，前一步失败时脚本会停止。手动更正可用 `cam remember` 和 `cam forget`，通过 JSON 的 `lifecycleAction`、`latestLifecycleAttempt`、`lineageSummary` 和路径追查变更。临时进度另用 [session continuity](./session-continuity.md)（英文）保存。

## 扩展约束

- 新索引要能从 Markdown 等本地记录重建。自动化仍须保留纠错、去重、归档、审计和显式恢复路径。
- `cam mcp print-config --host codex` 可能显示旧示例 `codex_hooks = true`。先用 `codex features list` 核对本机的 `hooks` 状态，保留已有设置。只读 MCP 检索无需启用原生 hooks。
- 若未来另建跨宿主核心，优先共享记忆语义。宿主事件、插件格式和安装权限留给各自适配器。
