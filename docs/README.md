# 文档中心

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

## 从这里开始

1. [安装与试用](../README.md) · `cam --version` 应显示版本号。
2. `cam init` 会创建缺失的 `codex-auto-memory.json` 和 `.codex-auto-memory.local.json`，将后者加入 `.gitignore`，并在 Git 本地排除列表中添加会话目录。`--force` 会覆盖已有配置。运行 `cam memory` 核对实际存储路径。
3. `cam memory --print-startup` · 只预览启动上下文中的长期记忆。可在 `Startup memory` 下查看入选的 `Highlights`。预览时在内存中重建已有的 `MEMORY.md` 索引，不写回磁盘。手动修改主题文件时请保留条目格式，改完再预览。
4. 在项目目录中用 `CAM_WRAPPER_INJECTION=mcp cam run` 为本次启动启用[自动传递记忆](./native-migration.md)。同样的前缀适用于 `cam exec`、`cam resume` 和 `cam exec resume`。启动内容随临时只读工具的命名空间说明一起发送，无需调用工具。恢复时历史里可能仍有旧版本。

### 配置提示

初始化后，`cam memory` 可能提示 `Ignored session continuity local settings`。共享项目配置里的会话衔接设置不会生效。自动加载和保存会话摘要默认关闭，不影响长期记忆。需要启用时，在 `.codex-auto-memory.local.json` 中将 `sessionContinuityAutoLoad` 或 `sessionContinuityAutoSave` 设为 `true`，再用 `cam session status` 确认。

### 检查同步记录并归档示例

用 `cam memory --recent` 检查最近的同步记录。下面的命令会归档项目内所有匹配的活动条目。省略 `--archive` 会删除它们。搜索找不到活动条目时，仍可能返回归档结果。

```bash
cam forget camdemo --scope project --archive
```

## 其他安装方式

### GitHub Release tarball

从 [GitHub Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases) 选择版本，将所有 `<version>` 换成不含前缀 `v` 的版本号。

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
```

下载后，按[首页的其他安装方式](../README.md)安装压缩包或从源码构建。

<details>
<summary>请 Claude Code、OpenCode 或 Codex 代装</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, follow the GitHub Release tarball instructions in the project README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## 技术文档

| 任务 | 可用语言 |
| --- | --- |
| 从源码目录查找实现、测试和文档 | [English](../CONTRIBUTING.md#repository-map) |
| 了解启动流程和存储位置 | [中文](./architecture.md) · [English](./architecture.en.md) |
| 比较各宿主支持的集成方式 | [中文](./host-surfaces.md) |
| 了解集成设计取舍 | [中文](./integration-strategy.md) |
| 检查会话摘要的保存和刷新 | [English](./session-continuity.md) |
| 审查 Dream 输出 | [中文](./dream-reviewer-contract.md) |
| 评估迁移到 Codex 原生记忆的条件 | [中文](./native-migration.md) · [English](./native-migration.en.md) |
| 验证发布包 | [English](./release-checklist.md) |

[参与贡献](../CONTRIBUTING.md) · [更新记录](../CHANGELOG.md) · [提交问题](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](../SUPPORT.md) · [SECURITY.md](../SECURITY.md) · [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) · [Apache-2.0](../LICENSE)
