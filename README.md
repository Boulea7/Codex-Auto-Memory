# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory 把项目约定、偏好和决策保存在本地 Markdown 主题文件里，方便跨会话检索和预览。

## 安装与试用

在临时 Git 仓库里试用，需要 Node 20+。

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam remember "camdemo Always run pnpm test before submitting changes in this project." --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

确认搜索结果和预览中都有 `camdemo`。用 `cam session status` 查看会话衔接设置。

默认的 `cam run` 需要 Codex 接受 `base_instructions`。若 CLI 拒绝该参数且支持直接加载 MCP 工具说明，请仅在可信项目中用 [`CAM_WRAPPER_INJECTION=mcp cam run`](./docs/native-migration.md)。这会把启动记忆发给模型，内容可能留在会话历史中。默认提取器也会将会话记录交给 Codex，请勿包含敏感信息。

[文档中心（简体中文）](./docs/README.md) · [代码索引](./CONTRIBUTING.md#repository-map) · [更新记录](./CHANGELOG.md)

<details>
<summary>其他安装方式</summary>

下载 [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases)，将 `<version>` 换成实际版本号。

`npm install --global ./codex-auto-memory-<version>.tgz`

**源码安装** (pnpm 10.11.0)

```bash
git clone https://github.com/Boulea7/Codex-Auto-Memory.git
cd Codex-Auto-Memory
pnpm install && pnpm build && pnpm link --global
```

</details>

[参与贡献](./CONTRIBUTING.md) · [提交问题](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
