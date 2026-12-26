# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory はプロジェクトの規約、好み、決定事項をローカルのトピック別 Markdown ファイルに保存します。別のセッションでも検索やプレビューができます。

## インストールと動作確認

Node 20+ を用意し、検証用の Git リポジトリで試してください。

```bash
npm install --global codex-auto-memory
cam --version
cam init
cam remember "camdemo Always run pnpm test before submitting changes in this project." --scope project
cam recall search camdemo --scope project
cam memory --print-startup
```

検索結果とプレビューの両方に `camdemo` が表示されることを確認します。`cam session status` で引き継ぎ設定を確認できます。

`cam run` には[対応する Codex CLI（英語）](./docs/native-migration.en.md) が必要です。Codex が `base_instructions` を拒否するとセッションは開始できませんが、手動検索は使えます。既定の抽出処理では Codex にセッションの記録を渡すため、機密情報を含めないでください。

[ドキュメントハブ（日本語）](./docs/README.ja.md) · [コード索引](./CONTRIBUTING.md#repository-map) · [変更履歴](./CHANGELOG.md)

<details>
<summary>その他のインストール方法</summary>

[GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases)をダウンロードし、`<version>` をバージョン番号に置き換えます。

`npm install --global ./codex-auto-memory-<version>.tgz`

**ソースからビルド** (pnpm 10.11.0)

```bash
git clone https://github.com/Boulea7/Codex-Auto-Memory.git
cd Codex-Auto-Memory
pnpm install && pnpm build && pnpm link --global
```

</details>

[開発への参加](./CONTRIBUTING.md) · [問題を報告](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
