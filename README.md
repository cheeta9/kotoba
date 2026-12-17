# kotoba

nb-home に書き留めた言葉（単語・四字熟語・外国語など）から出題する、意味当てクイズアプリ。

https://cheeta9.github.io/kotoba/ （main に push すると GitHub Actions で自動で公開される）

## 構成

- 言葉のデータ（`words.json`・`dict.json`・`config.json`）は private の [cheeta9/kotoba-data](https://github.com/cheeta9/kotoba-data) にあり、`data/` にサブモジュールとして読み込む
- アプリはこれをビルド時に取り込むだけの静的サイト。GitHub Actions はデプロイキー（Secrets の `DATA_DEPLOY_KEY`）で kotoba-data を読む
- 言葉の集め方・意味の書き方は kotoba-data の README を参照

## クイズ

- 4択。「意味 → 言葉」と「言葉 → 意味」の2通り
- 出す種類（言葉・四字熟語・外国語）と問題数（10・20・全部）を選べる
- 答えると読み・原語・出会った本を表示。間違えたときは選んだ言葉の意味も出す
- キーボードは 1〜4 で選択、Enter で次へ
- 成績はブラウザの localStorage に保存し、「間違えた言葉を多めに出す」で苦手な言葉が出やすくなる
- 出題ロジックは `src/lib/quiz.ts`（`pnpm test` でテスト）

## データを更新したとき

```sh
git -C data pull          # kotoba-data の最新を取る
git add data && git commit -m "Update data" && git push   # push すると自動で公開
```

## 開発

```sh
# Node は .node-version（nodenv）で指定
git clone --recurse-submodules https://github.com/cheeta9/kotoba.git   # kotoba-data を読める権限が必要
corepack enable
pnpm install
pnpm dev
```
