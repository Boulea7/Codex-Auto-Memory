# 架构设计

[English](./architecture.en.md) | [文档导航](./README.md) | [代码与测试索引](../CONTRIBUTING.md#find-the-implementation-and-tests)

长期记忆保存在本机的 Markdown 主题文件里。包装器在 Codex 启动前准备上下文，退出后处理会话记录。检索和会话恢复沿用同一套项目与工作树标识。

## 数据流

```mermaid
flowchart TD
    A[cam run / exec / resume] --> B[编译启动上下文]
    B --> C[运行 Codex]
    C --> D[读取 rollout JSONL]
    D --> E[提取并审查长期记忆变更]
    E --> F[写入主题并重建受影响的索引]
    F --> G[记录变更历史和同步审计]
    D --> H[可选的会话摘要]
    H --> I[保存项目共享和工作树本地状态]
    I --> B
    F --> B
    F --> J[cam recall / cam mcp serve]
```

## 启动上下文

包装器按下表顺序组装上下文。两条 `--print-startup` 命令分别预览其中一段。实际启动还取决于 [Codex CLI 是否接受包装器参数](./native-migration.md)。

设置 `CAM_WRAPPER_INJECTION=mcp` 后，包装器每次启动或恢复时编译一次快照。它用独立的随机名称注册本次运行所需的 stdio MCP 服务，通过 `omit_tools_from=["deferred","code_mode"]` 请求直接加载该服务，并将快照作为 JSON 放入命名空间说明。无参只读工具 `snapshot` 只能返回相同内容。无需安装检索服务，也不会改写 Codex 配置文件、已有指令、提示或标准输入。退出后的同步和会话保存仍由原有开关控制。

| 区块 | 何时出现 | 如何检查 |
| --- | --- | --- |
| Session Continuity | 开启 `sessionContinuityAutoLoad` 且存在合并后的会话状态，默认上限 60 行 | `cam session load --print-startup` |
| Resume Context | 有可用线索时加入，关闭自动加载仍可能出现。依次列出指令文件、Dream 引用、重点长期记忆和团队提示 | 对照 `cam session status --json` 的 `resumeContext`，字段与实际注入内容有差异 |
| 长期记忆 | 包装器启动时编译，`maxStartupLines` 默认 200 行，只约束这一段 | `cam memory --print-startup` |

`startup-memory.ts` 按 project-local、project、global 的顺序处理各层，读取活跃主题条目并检查文件能否安全改写。某层存在 `MEMORY.md` 时，编译器会用安全主题中的条目在内存中重建索引，引用这份索引。手改索引的内容可能在下次写入时丢失。要修改记忆，请编辑受管理的主题条目，或使用 `cam remember` 和 `cam forget`。

长期记忆区块最多展示四条去重摘要，每层最多两条，并提供按需查阅的主题引用。完整主题正文和归档条目不会进入这一段。用 `cam memory --json` 的 `startupOmissions` 和 `startupBudgetLedger` 排查过滤和截断原因。

## Codex 退出后

- `autoMemoryEnabled` 控制自动同步长期记忆。关闭后，启动编译和会话恢复选项仍独立生效。
- `rollout.ts` 逐行读取 JSONL，跳过损坏的 JSON 行，向调用方报告读取错误。解析后的消息、工具调用和输出仍保留在内存里，单行大小和证据总量都没有硬上限。
- `sync-service.ts` 同步长期记忆时跳过子会话。提取和冲突审查优先保留明确更正，抑制有冲突的候选。写入会重建受影响的索引。重复写入或找不到活跃目标时可能返回 `noop`。历史记录用于时间线，同步审计保留审查决定。
- 开启自动保存后，包装器从本次运行相关的最新主会话合并临时工作状态。手动保存和刷新各有[来源选择和恢复规则](./session-continuity.md)（英文）。审查警告与置信度保存在审计中。
- 指令发现会列出 `AGENTS.md`、`CLAUDE.md`、`GEMINI.md` 等文件，同步不会改写它们。[Dream 审查](./dream-reviewer-contract.md)可以生成供人工应用的指令提案，或显式写入已批准的长期记忆。

## 存储布局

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

各层随数据积累形成第二棵树。`global/` 保存个人偏好，`project/` 保存共享构建命令和架构约束，`locals/<worktree-id>/` 保存工作树特有的记录。Git 工作树通过公共 Git 目录识别同一项目。非 Git 目录以当前工作目录的真实路径识别项目和工作树。

本地会话状态默认位于 `<project-root>/.codex-auto-memory/sessions/active.md`。

## 配置优先级

运行时配置优先级从低到高依次是默认值、用户、项目共享、项目本地、显式覆盖和托管配置。

- `cam init` 新建 `.codex-auto-memory.local.json` 时会把 `autoMemoryEnabled` 设为 `true`，覆盖共享配置中的 `false`。要沿用共享值，请移除本地配置中的这个字段。
- 运行时忽略共享文件 `codex-auto-memory.json` 中的 `autoMemoryDirectory` 和会话恢复设置，包括 `cam init` 写入的会话恢复默认值。这些设置可写入本地配置。
- 包装器默认忽略共享配置中的 `codexBinary`，接受项目本地配置的覆盖。`cam doctor` 对两个项目配置文件中的 `codexBinary` 都会忽略，因此它检测的可执行文件可能与包装器实际使用的不同。

## 检索与集成

`cam recall search` 默认使用 `state=auto, limit=8`，先查活跃条目，未命中再查归档。用 `timeline` 追溯历史，`details` 查看指定引用。`cam mcp serve` 提供同样的只读检索。JSON 检索索引可从 Markdown 重建，搜索也可回退到 Markdown。`cam memory reindex` 只重建检索索引，不重写 Markdown 索引。

`cam integrations install --host codex` 安装项目 MCP 配置、本地脚本和技能。整套安装中只有 `apply` 会额外写入托管指引。详见[宿主支持](./host-surfaces.md)、[检索与回退](./integration-strategy.md)和[原生迁移条件](./native-migration.md)。
