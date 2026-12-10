# kotoba

nb-home に書き留めた言葉（単語・四字熟語・外国語など）から出題する、意味当てクイズアプリ。

https://cheeta9.github.io/kotoba/ （main に push すると GitHub Actions で自動で公開される）

## 構成

- 単語の元データは [cheeta9/nb-home](https://github.com/cheeta9/nb-home) の `words/vocab.md` と `books/*.md`
- `pnpm extract` で単語を集めて `data/words.json`（表記・読み・出典）、意味は `data/dict.json` に置く。どちらも git 管理する
- アプリはこの2つをビルド時に取り込むだけの静的サイト。nb-home がなくてもビルドできる

## クイズ

```sh
pnpm dev   # http://localhost:5173
```

- 4択。「意味 → 言葉」と「言葉 → 意味」の2通り
- 出す種類（言葉・四字熟語・外国語）と問題数（10・20・全部）を選べる
- 答えると読み・原語・出会った本を表示。間違えたときは選んだ言葉の意味も出す
- キーボードは 1〜4 で選択、Enter で次へ
- 成績はブラウザの localStorage に保存し、「間違えた言葉を多めに出す」で苦手な言葉が出やすくなる
- 出題ロジックは `src/lib/quiz.ts`（`pnpm test` でテスト）

## 単語を集める

```sh
pnpm extract                 # ~/src/github.com/cheeta9/nb/home から集める
pnpm extract /path/to/nb-home  # 場所を指定する（環境変数 NB_HOME でも可）
```

`data/words.json` に書き出す。nb-home に言葉を足したら実行してコミットする。書き方のルールから外れた行は警告として表示する。
nb-home 側の書き方のルールは nb-home の `.claude/CLAUDE.md` を参照。

| category | 元のセクション |
|---|---|
| `word` | vocab.md `## 単語`、books `## word`（四字熟語以外） |
| `yoji` | vocab.md `## 四字熟語`、books `## word` の漢字4文字 |
| `idiom` | vocab.md `## 慣用句・ことわざ`、books `## phrase` |
| `foreign` | vocab.md `## 外国語` |
| `coined` | vocab.md `## 造語` |

books の `## name`（人名・作品名）、`## fav` などは集めない。
クイズに出す種類は `src/config.ts` の `QUIZ_CATEGORIES` で決める（今は `word` / `yoji` / `foreign`）。

## 意味を作る

```sh
export ANTHROPIC_API_KEY=...   # または `ant auth login`
pnpm meanings --dry-run        # API を呼ばずに対象だけ表示
pnpm meanings --limit 20       # お試しで20件だけ
pnpm meanings                  # 意味がないクイズ対象を全部
```

`data/words.json` のクイズ対象のうち、`data/dict.json` にまだ意味がない単語だけを Claude（claude-opus-5-5）で作る。
`data/dict.json` は git 管理する。意味を手で直したら `status` を `"verified"` にする（`"generated"` のままでも上書きはされない。作り直したいときはその項目を消して再実行）。

## 開発

```sh
# Node は .node-version（nodenv）で指定
corepack enable
pnpm install
pnpm dev
```
