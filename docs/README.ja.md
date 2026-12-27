# ドキュメント

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語 docs hub](./README.ja.md) · [Русский](./README.ru.md)

## はじめに

1. [インストールと動作確認](../README.ja.md) · `cam --version` でバージョンを確認します。
2. `cam init` は `codex-auto-memory.json` と `.codex-auto-memory.local.json` がなければ作成し、後者を `.gitignore` に追加します。セッション用ディレクトリは Git のローカル除外リストに追加されます。`--force` を付けると既存の設定を上書きします。実際の保存先は `cam memory` で確認してください。
3. `cam memory --print-startup` · 起動時のコンテキストのうち、長期記憶だけをプレビューします。`Startup memory` の `Highlights` に選ばれた要約が表示されます。既存の `MEMORY.md` 索引はメモリ上で再構築され、ディスクには書き戻されません。トピックファイルを手動で編集する際は、項目の書式を保ち、再度プレビューしてください。
4. プロジェクトのディレクトリで `CAM_WRAPPER_INJECTION=mcp cam run` を実行すると、今回の起動時に[記憶を自動送信](./native-migration.en.md)します。`cam exec`、`cam resume`、`cam exec resume` の前にも同じ環境変数を指定できます。一時的な読み取り専用ツールの名前空間の説明に記憶が含まれるため、呼び出しは不要です。再開時の履歴に以前の内容が残る場合があります。

### 設定に関する警告

初期化後に `cam memory` で `Ignored session continuity local settings` と表示されることがあります。プロジェクトの共有設定ではセッションの引き継ぎを制御できません。既定では要約の自動読み込みと自動保存は無効ですが、長期記憶は使えます。`.codex-auto-memory.local.json` で `sessionContinuityAutoLoad` または `sessionContinuityAutoSave` を `true` にすると有効になります。`cam session status` で確認してください。

### 同期履歴の確認とサンプルのアーカイブ

`cam memory --recent` で最近の同期履歴を確認できます。以下のコマンドはプロジェクト内で一致する有効な項目をすべてアーカイブします。`--archive` を省くと削除されます。有効な項目に一致しない場合は、アーカイブ済みの項目も検索結果に表示されることがあります。

```bash
cam forget camdemo --scope project --archive
```

## その他のインストール方法

### GitHub Release tarball

[GitHub Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases) でバージョンを選び、以下の `<version>` をすべて先頭の `v` を除いたバージョン番号に置き換えます。

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
```

ダウンロードしたファイルのインストールやソースからのビルドについては、[README のその他のインストール方法](../README.ja.md)をご覧ください。

<details>
<summary>Claude Code、OpenCode、Codex にインストールを依頼する</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, follow the GitHub Release tarball instructions in the project README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## 技術資料

| 目的 | 対応言語 / Language availability |
| --- | --- |
| コード、テスト、資料を探す | [English](../CONTRIBUTING.md#repository-map) |
| 起動手順と保存先を調べる | [中文](./architecture.md) · [English](./architecture.en.md) |
| ホストごとの連携機能を比較する | [中文](./host-surfaces.md) |
| 連携方式の選定理由を知る | [中文](./integration-strategy.md) |
| セッション要約の保存と更新を確認する | [English](./session-continuity.md) |
| Dream の出力をレビューする | [中文](./dream-reviewer-contract.md) |
| Codex 標準のメモリへの移行を検討する | [中文](./native-migration.md) · [English](./native-migration.en.md) |
| リリースを検証する | [English](./release-checklist.md) |

[開発への参加](../CONTRIBUTING.md) · [変更履歴](../CHANGELOG.md) · [問題を報告](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](../SUPPORT.md) · [SECURITY.md](../SECURITY.md) · [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) · [Apache-2.0](../LICENSE)
