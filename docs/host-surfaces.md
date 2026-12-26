# 宿主支持与写入范围

[代码与测试索引](../CONTRIBUTING.md#find-the-implementation-and-tests)

`cam recall` 和 `cam mcp serve` 提供同一套只读检索接口（read-only retrieval surface）。Codex 还支持包装器启动、rollout 提取、技能安装和托管指引。其余宿主由使用者手动接入 MCP。

## 先看目标文件

用 `cam mcp print-config --host <host>` 预览配置，用 `cam mcp doctor --host <host>` 检查。一次检查全部宿主可用 `--host all`，此值仅适用于 doctor。

| `--host` | 配置位置 | 如何固定项目 | 由 CAM 写入宿主配置 |
| --- | --- | --- | --- |
| `codex` | 项目下的 `.codex/config.toml` | `cwd` 字段 | 显式安装 |
| `claude` | 项目下的 `.mcp.json` | `cam mcp serve --cwd <project-root>` | 否 |
| `gemini` | 项目下的 `.gemini/settings.json` | `cwd` 字段，片段保留 `trust: false` | 否 |
| `generic` | 客户端自行决定，提供 JSON 命令片段 | 显式 `--cwd`，需手动确认 | 否 |

Claude、Gemini 和通用客户端只提供配置提示及只读诊断。通用客户端没有固定文件可供验证。OpenCode 和 OpenClaw 可供适配设计参考，目前没有专用 `--host` 值。

## Codex 安装选择

| 命令 | 写入范围 |
| --- | --- |
| `cam mcp install --host codex` | 项目配置中的 `codex_auto_memory` 服务项，尽量保留可安全合并的自定义字段 |
| `cam mcp apply-guidance --host codex` | 仅管理仓库根目录 `AGENTS.md` 中带标记的区块 |
| `cam integrations install --host codex --json` | 项目 MCP 配置、本地桥接脚本和技能，保留 `AGENTS.md` 原样 |
| `cam integrations apply --host codex --json` | 安装上述三项并管理 `AGENTS.md`。预检发现标记不安全时跳过整套写入 |
| `cam integrations doctor --host codex` | 只读检查整套配置、检索路径、技能和指引区块 |

请保存安装或应用时的 JSON 输出。若中途失败，检查 `rollbackReport`、`rollbackSucceeded` 和各步骤的 `effectiveAction`。若当时未加 `--json`，请保留报错信息。两种情况下都要运行 `cam integrations doctor --host codex` 核实磁盘现状。用户级配置可能已存在，仍需单独确认项目级配置和项目路径。

## 如何读诊断

- `recommendedRoute` 表示首选路径。`currentlyOperationalRoute` 和 `routeEvidence` 给出当前环境的判断依据。分别查看 `preferredRouteBlockers` 与 `currentOperationalBlockers`，确认是首选路径受阻还是回退路径本身也不可用。
- `routeKind`、`shellDependencyLevel` 和 `hostMutationRequired` 说明执行方式和前置条件。脚本存在不保证当前 shell 可以运行它，doctor 也不能证明宿主已成功调用工具。
- `preferredSkillSurface`、`recommendedSkillInstallCommand`、`installedSkillSurfaces` 和 `readySkillSurfaces` 描述技能的安装建议与状态。技能向代理提供操作指引。
- `applyReadiness` 表示能否安全应用托管指引。`retrievalSidecar` 提示索引问题，按建议的最小 scope 和 state 修复。

修改宿主支持时，同步检查 `src/lib/integration/mcp-hosts.ts`、`register-commands.ts`、编译后及安装后的 `--help`。另见[集成策略](./integration-strategy.md)和[发布检查](./release-checklist.md)（英文）。
