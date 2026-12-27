# 文件中心

[简体中文](./README.md) · [繁體中文 docs hub](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

## 從這裡開始

1. [安裝與試用](../README.zh-TW.md) · `cam --version` 應顯示版本號。
2. `cam init` 會建立缺少的 `codex-auto-memory.json` 和 `.codex-auto-memory.local.json`，將後者加入 `.gitignore`，並在 Git 本機排除清單中加入工作階段目錄。`--force` 會覆寫既有設定。執行 `cam memory` 確認實際儲存路徑。
3. `cam memory --print-startup` · 只預覽啟動內容中的長期記憶。可在 `Startup memory` 下查看入選的 `Highlights`。預覽時會在記憶體中重建現有的 `MEMORY.md` 索引，不會寫回磁碟。手動編輯主題檔時請保留各筆記錄的格式，改完再預覽。
4. 在專案目錄中使用 `CAM_WRAPPER_INJECTION=mcp cam run` 為本次啟動開啟[自動傳遞記憶](./native-migration.md)。同樣的前綴適用於 `cam exec`、`cam resume` 和 `cam exec resume`。啟動內容會隨暫時唯讀工具的命名空間說明一起傳送，無須呼叫工具。恢復時歷史紀錄可能仍有舊版本。

### 設定提示

初始化後，`cam memory` 可能會顯示 `Ignored session continuity local settings`。共用專案設定中的工作階段接續選項不會生效。預設不會自動載入或儲存工作階段摘要，長期記憶仍可使用。如需啟用，請在 `.codex-auto-memory.local.json` 將 `sessionContinuityAutoLoad` 或 `sessionContinuityAutoSave` 設為 `true`，再用 `cam session status` 確認。

### 查看同步紀錄並封存範例

使用 `cam memory --recent` 查看最近的同步紀錄。以下指令會封存專案內所有符合條件的使用中項目。省略 `--archive` 會刪除這些項目。搜尋不到使用中的項目時，仍可能看到封存結果。

```bash
cam forget camdemo --scope project --archive
```

## 其他安裝方式

### GitHub Release tarball

從 [GitHub Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases) 選擇版本，將下方所有 `<version>` 換成不含 `v` 的版本號。

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
```

下載後，請依照[首頁的其他安裝方式](../README.zh-TW.md)安裝壓縮檔或從原始碼建置。

<details>
<summary>請 Claude Code、OpenCode 或 Codex 代為安裝</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, follow the GitHub Release tarball instructions in the project README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## 技術文件

| 任務 | 可用語言 |
| --- | --- |
| 查找原始碼、測試與文件 | [English](../CONTRIBUTING.md#repository-map) |
| 瞭解啟動流程與儲存位置 | [中文](./architecture.md) · [English](./architecture.en.md) |
| 比較各工具支援的整合方式 | [中文](./host-surfaces.md) |
| 瞭解整合設計的取捨 | [中文](./integration-strategy.md) |
| 檢查工作階段摘要的儲存與更新 | [English](./session-continuity.md) |
| 審查 Dream 輸出 | [中文](./dream-reviewer-contract.md) |
| 評估移轉至 Codex 原生記憶的條件 | [中文](./native-migration.md) · [English](./native-migration.en.md) |
| 驗證發布套件 | [English](./release-checklist.md) |

[參與貢獻](../CONTRIBUTING.md) · [更新紀錄](../CHANGELOG.md) · [回報問題](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](../SUPPORT.md) · [SECURITY.md](../SECURITY.md) · [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) · [Apache-2.0](../LICENSE)
