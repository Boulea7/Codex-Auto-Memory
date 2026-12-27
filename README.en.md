# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory stores project conventions, preferences and decisions in local Markdown topic files. Search and preview them across sessions.

## Install and try it

Try it in a disposable Git repository with Node 20+.

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam remember "camdemo Always run pnpm test before submitting changes in this project." --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

Check for `camdemo` in both results and preview. Use `cam session status` to inspect continuity settings.

By default, `cam run` requires Codex to accept `base_instructions`. If your CLI rejects it and supports direct MCP tool descriptions, try [`CAM_WRAPPER_INJECTION=mcp cam run`](./docs/native-migration.en.md) only in trusted projects. This sends startup memory to the model and may leave it in session history. The default extractor also sends session data to Codex. Keep secrets out of both.

[Documentation hub (English)](./docs/README.en.md) · [Repository map](./CONTRIBUTING.md#repository-map) · [Changelog](./CHANGELOG.md)

<details>
<summary>Other installation options</summary>

Download the [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases). Replace `<version>` with the version number.

`npm install --global ./codex-auto-memory-<version>.tgz`

**Build from source** (pnpm 10.11.0)

```bash
git clone https://github.com/Boulea7/Codex-Auto-Memory.git
cd Codex-Auto-Memory
pnpm install && pnpm build && pnpm link --global
```

</details>

[Contributing](./CONTRIBUTING.md) · [Issue Chooser](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
