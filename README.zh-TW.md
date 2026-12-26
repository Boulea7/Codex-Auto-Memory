# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory 將專案慣例、偏好與決策存放在本機 Markdown 主題檔中，方便跨工作階段搜尋與預覽。

## 安裝與試用

請在暫用的 Git 儲存庫中試用，需要 Node 20+。

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam remember "camdemo Always run pnpm test before submitting changes in this project." --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

確認搜尋結果和預覽都包含 `camdemo`。用 `cam session status` 查看工作階段接續設定。

`cam run` 需要[相容的 Codex CLI](./docs/native-migration.md)。如果 Codex 拒絕 `base_instructions`，工作階段無法啟動，仍可手動搜尋。預設擷取器會呼叫 Codex 處理工作階段紀錄，請勿記錄敏感資訊。

[文件中心（繁體中文）](./docs/README.zh-TW.md) · [程式碼索引](./CONTRIBUTING.md#repository-map) · [更新紀錄](./CHANGELOG.md)

<details>
<summary>其他安裝方式</summary>

下載 [GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases)，將 `<version>` 換成實際版本號。

`npm install --global ./codex-auto-memory-<version>.tgz`

**從原始碼安裝** (pnpm 10.11.0)

```bash
git clone https://github.com/Boulea7/Codex-Auto-Memory.git
cd Codex-Auto-Memory
pnpm install && pnpm build && pnpm link --global
```

</details>

[參與貢獻](./CONTRIBUTING.md) · [回報問題](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
