# kotoba

nb-home に書き留めた言葉（単語・四字熟語・外国語など）から出題する、意味当てクイズアプリ。

## 構成（予定）

- 単語の元データは [cheeta9/nb-home](https://github.com/cheeta9/nb-home) の `words/vocab.md` と `books/*.md`
- ビルド時にスクリプトで単語を集めて `data/dict.json`（単語・読み・意味・出典）を作る
- アプリは `dict.json` を読むだけの静的サイト

## 単語を集める

```sh
pnpm extract                 # ~/src/github.com/cheeta9/nb/home から集める
pnpm extract /path/to/nb-home  # 場所を指定する（環境変数 NB_HOME でも可）
```

`data/words.json` に書き出す（生成物なので git 管理外）。書き方のルールから外れた行は警告として表示する。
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
