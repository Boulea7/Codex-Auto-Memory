# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory 让 Codex 在新会话里沿用项目约定、偏好和决策。记忆保存在本地 Markdown 主题文件中，启动前可以预览长期记忆部分。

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

确认搜索结果和启动预览中都有 `camdemo`。配置好 Codex CLI 后，用 `cam run` 启动会话。结束时默认会调用 Codex 从会话记录中提取记忆，请勿记录敏感信息。用 `cam session status` 查看可选的会话衔接设置。

[文档中心（简体中文）](./docs/README.md) · [代码索引](./CONTRIBUTING.md#repository-map) · [更新记录](./CHANGELOG.md)

<details>
<summary>其他安装方式</summary>

下载 [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases)，将 `<version>` 换成实际版本号。

`npm install --global ./codex-auto-memory-<version>.tgz`

**源码安装** (pnpm 10.11.0) · `pnpm install && pnpm build && pnpm link --global`

</details>

[参与贡献](./CONTRIBUTING.md) · [提交问题](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
