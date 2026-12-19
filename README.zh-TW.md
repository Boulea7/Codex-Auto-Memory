# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory 將專案慣例、偏好和決策寫入本機的 `MEMORY.md` 與各主題檔。下次啟動 Codex 前，可以直接編輯 Markdown，確認新工作階段會讀到哪些內容。

## 安裝與驗證

需要 Node 20+。要執行 `cam run`，也要先設定好 Codex CLI。安裝後，請在暫用的 Git 儲存庫試用。

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam memory
```

`cam --version` 應顯示版本號。`cam init` 會列出儲存路徑，建立缺少的 `codex-auto-memory.json` 和 `.codex-auto-memory.local.json`，並將後者加入 `.gitignore`。使用 `--force` 會覆寫既有設定。

## 試著儲存一條專案慣例

```bash
cam remember "camdemo Use pnpm for tests" --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

搜尋結果應包含 `camdemo`。最後一行可以預覽啟動時載入的記憶。確認內容適合提供給 Codex 後，執行 `cam run`。工作階段結束後，工具會嘗試從紀錄中擷取長期記憶。預設會呼叫 Codex 進行擷取，請勿寫入敏感資訊。

| cam | Codex Auto Memory |
| --- | --- |
| `cam memory --recent` | 查看儲存位置及最近的同步紀錄 |
| `cam session status` | 查看工作階段的接續狀態。新設定預設關閉自動載入與儲存，仍可使用長期記憶 |
| `cam forget camdemo --scope project --archive` | 封存專案內符合條件的範例。省略 `--archive` 會刪除所有符合條件的項目 |

## 其他安裝方式

### GitHub Release tarball

從 [GitHub Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases) 選擇版本，將下方所有 `<version>` 換成不含 `v` 的版本號。

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
npm install --global ./codex-auto-memory-<version>.tgz
```

### 從原始碼安裝

在儲存庫根目錄使用 pnpm 10.11.0。

```bash
pnpm install
pnpm build
pnpm link --global
```

<details>
<summary>請 Claude Code、OpenCode 或 Codex 代為安裝</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, use the GitHub Release tarball instructions in this README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## [文件中心（繁體中文）](./docs/README.zh-TW.md)

- [架構設計（英文）](./docs/architecture.en.md) · [接續工作階段（英文）](./docs/session-continuity.md) · [發布檢查清單（英文）](./docs/release-checklist.md)
- [參與貢獻](./CONTRIBUTING.md) · [回報問題](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md)
- [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
