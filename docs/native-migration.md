# 原生迁移条件

[English](./native-migration.en.md) | [架构设计](./architecture.md) | [代码与测试索引](../CONTRIBUTING.md#find-the-implementation-and-tests)

本仓库采用 companion-first 策略，默认保留包装器和 rollout JSONL。下列条件用于判断能否切换默认实现。具体功能是否可用取决于本机安装的 Codex 版本。

## 包装器兼容性

默认情况下，`cam run`、`cam exec` 和 `cam resume` 通过 `src/lib/runtime/wrapper-injector.ts` 传入 `-c base_instructions=…`。Codex CLI 0.179.0 会在请求模型前拒绝这个参数。0.180.0 的[顶层字段列表](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/utils/cli/src/legacy_fields.rs#L8-L33)也不含此键，[参数校验](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/utils/cli/src/config_override.rs#L108-L122)会拒绝未知字段。

遇到 `unknown configuration field` 错误时，可继续用 `cam remember`、`cam recall` 和 `cam memory --print-startup`，或通过已配置的只读 MCP 按需检索。预览和 `--help` 成功都不能证明模型收到了记忆。

### 按次启用 MCP

在目标项目目录中选择一条命令。每次启动或恢复都要带上这个前缀。只有值恰为 `mcp` 时才使用新入口。

```bash
CAM_WRAPPER_INJECTION=mcp cam run
CAM_WRAPPER_INJECTION=mcp cam exec "列出项目的测试命令"
CAM_WRAPPER_INJECTION=mcp cam resume --last
CAM_WRAPPER_INJECTION=mcp cam exec resume --last "继续检查"
```

- 仅用于同一工作目录的本地会话。请先 `cd` 到目标目录。跨目录的 `-C`、`--cd` 和远程连接 `--remote` 会报错。
- CAM 只核对实际运行目录，无法确认历史线程属于哪个项目。实测从项目 B 恢复项目 A 的会话时，选择原目录 A 会因目录不符被 MCP 服务拒绝，选择当前目录（`-C .` 或交互界面的 `Choose current`）则会把 B 的新快照送入 A 的旧线程。为避免混用项目记忆，请在切换项目时新开线程。
- Codex 需要直接加载 [MCP 工具的静态命名空间说明](./architecture.md)。临时只读工具 `snapshot` 会出现在工具列表中，无需调用。Codex 0.179.0 的[第三方工具严格模式](https://github.com/openai/codex/blob/def35dcf1e9d26e96d542cbe87d9db15d088cb6b/codex-rs/core/src/tools/spec_plan_strict_third_party_tests.rs#L8-L32)可强制延迟加载。工具策略和模型差异也可能导致说明不完整。服务启动成功无法证明模型收到或采用了全文。
- 快照会发给模型，可能包含本地路径、项目记忆和已启用的会话摘要。仅在可信项目中启用，并先核对记忆来源。Codex 可能把说明写入开发者消息、日志或会话历史，恢复时旧快照和新快照可能并存。移除环境变量不会清除历史。
- 包装器通过临时文件传递正文，命令行只携带路径、摘要等元数据。Windows 上文件权限继承自临时目录的 ACL，请使用私有临时目录。正常退出会清理文件，强制终止可能留下副本。文件清理不保证子进程已退出。空白快照不添加服务。说明含固定文字和 JSON 转义后超过 512 KiB 会在启动前报错。服务会核对工作目录和文件摘要。失败时不会自动切换入口或重跑任务。

用 Codex CLI 0.179.0 和 0.180.0 向本地模拟端点发请求时，上述四个入口都传入了最新快照，并保留了已有 MCP 工具。恢复时，`gpt-5.5` 的请求只含最新快照，`gpt-6.3-astra` 的请求还保留旧快照和旧工具下线提示。每次使用随机服务名以避免覆盖已有配置，重复恢复可能累积相同内容和额外的工具元数据。交互测试使用 `--no-daemon`。未验证共享守护进程、其他版本或真实模型如何使用这些内容。

## 区分原生功能与 CAM 设置

- Codex 的 [`features.memories`](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/features/src/lib.rs#L1742-L1748) 控制原生记忆。[`memories.generate_memories` 和 `memories.use_memories`](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/config/src/types.rs#L339-L355) 分别控制原生记忆的生成与使用。CAM 的 `autoMemoryEnabled` 控制包装器退出后的长期记忆同步，不会关闭启动编译。会话摘要另有[加载和保存开关](./session-continuity.md)（英文）。
- Codex 的原生钩子开关是 [`features.hooks`](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/features/src/lib.rs#L1833-L1839)，[`codex_hooks` 是旧别名](https://github.com/openai/codex/blob/cc8ab2ea5654c15673ca3095fee461c88429a0c3/codex-rs/features/src/legacy.rs#L48-L51)。`cam hooks install` 只安装本地辅助脚本，不注册原生钩子。

## 收集证据

1. 记录 Codex 版本，对照 `codex features list` 和 `cam doctor --json`。旧版 CAM 可能只识别 `codex_hooks`，诊断缺项不代表宿主禁用了钩子。`readiness.appServer` 单独报告 `tui` 或 `tui_app_server`，未检出时可为 null。
2. 对照下方官方资料，记录核验日期、成熟度、事件触发时机、配置范围和支持版本间的差异。
3. 用可复现的样例覆盖启动、恢复、分叉、压缩和退出，检查各阶段保留的证据，包括功能缺失和写入失败的情形。用合成数据核对实际请求中的记忆内容。

## 切换默认实现的验收条件

- 依赖的行为有公开文档，跨版本稳定，可在 CI 或本地自动化中稳定复现。
- 保留可编辑的 Markdown 主题、紧凑的 `MEMORY.md` 索引、项目与工作树隔离、更正、归档、检索和审计历史。
- 会话恢复仍有独立行数预算、实际渲染的来源路径、省略记录和失败恢复规则。压缩后复验[会话恢复约定](./session-continuity.md)（英文）。
- 在 `src/lib/runtime/contracts.ts` 的 `SessionSource`、`MemoryExtractorAdapter` 和 `RuntimeInjector` 接口处对比候选实现与包装器现有行为。通过 `src/lib/domain/memory-store.ts` 中的 `MemoryStore` 类核验落盘结果。

本地脚本、技能和检索 MCP 可在保持这些数据边界的前提下独立演进。

## 复核时查阅的官方资料

- Codex CLI overview: <https://developers.openai.com/codex/cli>
- Codex feature maturity: <https://developers.openai.com/codex/feature-maturity>
- Codex changelog: <https://developers.openai.com/codex/changelog>
- Codex config basics: <https://developers.openai.com/codex/config-basic>
- Codex config reference: <https://developers.openai.com/codex/config-reference>
