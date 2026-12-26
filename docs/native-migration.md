# 原生迁移条件

[English](./native-migration.en.md) | [架构设计](./architecture.md) | [代码与测试索引](../CONTRIBUTING.md#find-the-implementation-and-tests)

本仓库采用 companion-first 策略，默认保留包装器和 rollout JSONL。下列条件用于判断能否切换默认实现。具体功能是否可用取决于本机安装的 Codex 版本。

## 收集证据

1. 记录 Codex 版本、`codex features list` 和 `cam doctor --json`。`src/lib/runtime/codex-features.ts` 检查 `memories` 和 `codex_hooks`。另将 `tui` 或 `tui_app_server` 报告在 `readiness.appServer` 中，未检出时可为 null。
2. 对照下方官方资料，记录核验日期、成熟度、事件触发时机、配置范围和支持版本间的差异。
3. 用可复现的样例覆盖启动、恢复、分叉、压缩和退出，检查各阶段保留的证据，包括功能缺失和写入失败的情形。保留包装器回退路径。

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
