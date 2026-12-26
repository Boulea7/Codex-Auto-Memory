# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory carries project conventions, preferences and decisions into new Codex sessions. It stores notes locally in Markdown topic files so you can preview the durable memory included at startup.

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

Look for `camdemo` in both the search results and the startup preview. With the Codex CLI configured, start a session with `cam run`. By default, the wrapper calls Codex to extract memories from the session log on exit. Keep sensitive data out of the log. Use `cam session status` to check optional session continuity settings.

[Documentation hub (English)](./docs/README.en.md) · [Repository map](./CONTRIBUTING.md#repository-map) · [Changelog](./CHANGELOG.md)

<details>
<summary>Other installation options</summary>

Download the [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases). Replace `<version>` with the version number.

`npm install --global ./codex-auto-memory-<version>.tgz`

**Build from source** (pnpm 10.11.0) · `pnpm install && pnpm build && pnpm link --global`

</details>

[Contributing](./CONTRIBUTING.md) · [Issue Chooser](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
