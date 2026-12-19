# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory 把项目约定、偏好和决策写进本地的 `MEMORY.md` 和主题文件。下次启动 Codex 前，你可以直接编辑 Markdown，检查哪些内容会带入新会话。

## 安装与验证

需要 Node 20+。`cam run` 还需要已配置好的 Codex CLI。安装后，进入一个临时 Git 仓库试用。

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam memory
```

`cam --version` 应输出版本号。`cam init` 会显示存储路径，创建缺失的 `codex-auto-memory.json` 和 `.codex-auto-memory.local.json`，并把后者加入 `.gitignore`。`--force` 会覆盖已有配置。

## 试存一条项目约定

```bash
cam remember "camdemo Use pnpm for tests" --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

搜索结果应包含 `camdemo`。最后一条命令可预览启动记忆。确认内容可以交给 Codex 后，运行 `cam run`。会话结束后，工具会尝试从本次会话记录提取长期记忆。默认提取器会调用 Codex，请勿写入敏感信息。

| cam | Codex Auto Memory |
| --- | --- |
| `cam memory --recent` | 查看存储位置和最近的同步记录 |
| `cam session status` | 检查会话衔接状态。新配置默认关闭自动加载和保存，长期记忆仍可使用 |
| `cam forget camdemo --scope project --archive` | 仅归档项目内匹配的示例。省略 `--archive` 会删除所有匹配项 |

## 其他安装方式

### GitHub Release tarball

从 [GitHub Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases) 选择版本，用不带 `v` 的版本号替换两处 `<version>` 后运行下载命令。安装命令也要替换版本号。

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
npm install --global ./codex-auto-memory-<version>.tgz
```

### 源码安装

在源码仓库根目录使用 pnpm 10.11.0。

```bash
pnpm install
pnpm build
pnpm link --global
```

<details>
<summary>请 Claude Code、OpenCode 或 Codex 代装</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, use the GitHub Release tarball instructions in this README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## [文档中心（简体中文）](./docs/README.md)

- [架构设计](./docs/architecture.md) · [会话衔接（英文）](./docs/session-continuity.md) · [发布清单（英文）](./docs/release-checklist.md)
- [参与贡献](./CONTRIBUTING.md) · [提交问题](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md)
- [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
