# kotoba

nb-home に書き留めた言葉（単語・四字熟語・外国語など）から出題する、意味当てクイズアプリ。

## 構成（予定）

- 単語の元データは [cheeta9/nb-home](https://github.com/cheeta9/nb-home) の `words/vocab.md` と `books/*.md`
- ビルド時にスクリプトで単語を集めて `data/dict.json`（単語・読み・意味・出典）を作る
- アプリは `dict.json` を読むだけの静的サイト

## 開発

```sh
# Node は .node-version（nodenv）で指定
corepack enable
pnpm install
pnpm dev
```
