# Codex Auto Memory

[简体中文](./README.md) · [繁體中文](./README.zh-TW.md) · [English](./README.en.md) · [日本語](./README.ja.md) · [Русский](./README.ru.md)

Codex Auto Memory は、プロジェクトの規約や好み、決定事項を次の Codex セッションに引き継ぎます。記憶はローカルのトピック別 Markdown ファイルに保存され、起動時に渡す長期記憶を事前に確認できます。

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

検索結果と起動時のプレビューの両方に `camdemo` が表示されることを確認します。Codex CLI を設定してから `cam run` でセッションを開始してください。既定では終了時に Codex を呼び出し、ログから記憶を抽出します。機密情報は記録しないでください。任意のセッション引き継ぎ設定は `cam session status` で確認できます。

[ドキュメントハブ（日本語）](./docs/README.ja.md) · [コード索引](./CONTRIBUTING.md#repository-map) · [変更履歴](./CHANGELOG.md)

<details>
<summary>その他のインストール方法</summary>

[GitHub Release tarball](https://github.com/Boulea7/Codex-Auto-Memory/releases)をダウンロードし、`<version>` をバージョン番号に置き換えます。

`npm install --global ./codex-auto-memory-<version>.tgz`

**ソースからビルド** (pnpm 10.11.0) · `pnpm install && pnpm build && pnpm link --global`

</details>

[開発への参加](./CONTRIBUTING.md) · [問題を報告](https://github.com/Boulea7/Codex-Auto-Memory/issues/new/choose) · [SUPPORT.md](./SUPPORT.md) · [SECURITY.md](./SECURITY.md) · [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) · [Apache-2.0](./LICENSE)
