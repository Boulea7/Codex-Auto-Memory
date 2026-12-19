# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory はプロジェクトの規約や設定の好み、判断の理由をローカルの `MEMORY.md` とトピック別の Markdown ファイルに保存します。次のセッションで Codex に渡す内容を事前に確認し、ファイルを直接編集できます。

## インストールと動作確認

Node 20+ が必要です。`cam run` を使う前に Codex CLI も設定してください。インストール後は検証用の Git リポジトリで試せます。

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam memory
```

`cam --version` でバージョンを確認します。`cam init` は保存先を表示し、`codex-auto-memory.json` と `.codex-auto-memory.local.json` がなければ作成します。後者は `.gitignore` に追加されます。`--force` を付けると既存の設定を上書きします。

## プロジェクトの規約を記録する

```bash
cam remember "camdemo Use pnpm for tests" --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

検索結果に `camdemo` が含まれることを確認します。最後のコマンドで起動時のメモリをプレビューできます。Codex に渡してよい内容か確認してから `cam run` を実行してください。終了時にセッションログから長期メモリの抽出を試みます。既定では抽出にも Codex を使うため、機密情報の記録は避けてください。

| cam | Codex Auto Memory |
| --- | --- |
| `cam memory --recent` | 保存先と最近の同期履歴を確認する |
| `cam session status` | セッションの引き継ぎ状況を確認する。初期設定では引き継ぎ情報の自動読み込みと自動保存は無効ですが、長期メモリは使えます |
| `cam forget camdemo --scope project --archive` | プロジェクト内で一致した項目をアーカイブする。`--archive` を省くと一致した項目がすべて削除されます |

## その他のインストール方法

### GitHub Release tarball

[GitHub Releases](https://github.com/Boulea7/Codex-Auto-Memory/releases) でバージョンを選び、以下の `<version>` をすべて先頭の `v` を除いたバージョン番号に置き換えます。

```bash
curl -fLO https://github.com/Boulea7/Codex-Auto-Memory/releases/download/v<version>/codex-auto-memory-<version>.tgz
npm install --global ./codex-auto-memory-<version>.tgz
```

### ソースからビルドする

リポジトリのルートで pnpm 10.11.0 を使います。

```bash
pnpm install
pnpm build
pnpm link --global
```

<details>
<summary>Claude Code、OpenCode、Codex にインストールを依頼する</summary>

```text
Install codex-auto-memory with npm install --global codex-auto-memory.
If unavailable, use the GitHub Release tarball instructions in this README.
Verify with cam --version. Check whether this repository is initialized.
Run cam init only if needed. Do not overwrite existing configuration or
change unrelated files. Report the commands you ran and the results.
```

</details>

## [ドキュメントハブ（日本語）](./docs/README.ja.md)

- [アーキテクチャ（英語）](./docs/architecture.en.md) · [セッションの引き継ぎ（英語）](./docs/session-continuity.md) · [リリース前の確認事項（英語）](./docs/release-checklist.md)
- [開発への参加](./CONTRIBUTING.md) · [問題を報告](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md)
- [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
