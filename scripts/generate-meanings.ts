/**
 * data/words.json のクイズ対象のうち、data/dict.json に意味がない単語の意味を Claude で作る。
 *
 *   pnpm meanings --dry-run    # API を呼ばずに対象だけ表示
 *   pnpm meanings --limit 20   # 最初の20件だけ作る（お試し用）
 *   pnpm meanings              # 全部作る
 *
 * 認証は ANTHROPIC_API_KEY（または `ant auth login` のプロファイル）。
 * 20件ごとに dict.json に保存するので、途中で止まってもそこまでの結果は残る。
 */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import Anthropic from '@anthropic-ai/sdk'
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod'
import * as z from 'zod/v4'
import { isQuizTarget } from '../src/config.ts'
import type { Dict } from '../src/types/dict.ts'
import type { WordEntry } from '../src/types/word.ts'

const MODEL = 'claude-opus-5-5'
const BATCH_SIZE = 20

const { values: args } = parseArgs({
  options: {
    'dry-run': { type: 'boolean', default: false },
    limit: { type: 'string' },
  },
})

const dataDir = resolve(import.meta.dirname, '../data')
const wordsFile = resolve(dataDir, 'words.json')
const dictFile = resolve(dataDir, 'dict.json')

const words: WordEntry[] = JSON.parse(
  await readFile(wordsFile, 'utf8').catch(() => {
    throw new Error(`${wordsFile} がありません。先に pnpm extract を実行してください`)
  }),
)
const dict: Dict = JSON.parse(await readFile(dictFile, 'utf8').catch(() => '{}'))

let targets = words.filter((w) => isQuizTarget(w) && !dict[w.surface])
if (args.limit) targets = targets.slice(0, Number(args.limit))

console.log(`クイズ対象 ${words.filter(isQuizTarget).length} 件のうち、意味がない ${targets.length} 件を作ります`)
if (args['dry-run']) {
  for (const w of targets) console.log(`  - ${describe(w)}`)
  process.exit(0)
}
if (targets.length === 0) process.exit(0)

const ResultSchema = z.object({
  items: z.array(
    z.object({
      surface: z.string().describe('入力された見出し語をそのまま'),
      meaning: z.string().describe('意味'),
    }),
  ),
})

const SYSTEM = `あなたは国語辞典の編集者です。渡された言葉それぞれに、意味当てクイズで出題する「意味」を書いてください。

- 日本語で、国語辞典の語釈のように簡潔に書く（目安は20〜60字）
- 意味の文中に見出し語そのものや、その読みを含めない（答えが分かってしまうため）
- 意味が複数ある語は、一般的なものを1つか2つに絞る
- 四字熟語は字面の説明ではなく、使われるときの意味を書く
- 季語の場合は、どの季節の言葉かも書く
- 外国語は日本語で意味を書き、何語の言葉かは書かない
- 本の中で出会った言葉は出典の本を添えるが、本の文脈に引きずられず一般的な意味を書く`

function describe(w: WordEntry): string {
  const parts = [w.surface]
  if (w.reading) parts.push(`読み: ${w.reading}`)
  if (w.original) parts.push(`原語: ${w.original}（${w.language}）`)
  parts.push(`種類: ${w.category}`)
  const book = w.sources.find((s) => s.book)?.book
  if (book) parts.push(`出典: ${book.title}`)
  return parts.join(' / ')
}

async function writeDict() {
  // words.json の並び順で書き出し、words.json から消えた単語は末尾に残す
  const ordered: Dict = {}
  for (const w of words) if (dict[w.surface]) ordered[w.surface] = dict[w.surface]
  for (const [k, v] of Object.entries(dict)) if (!ordered[k]) ordered[k] = v
  await writeFile(dictFile, JSON.stringify(ordered, null, 2) + '\n')
}

const client = new Anthropic()
let done = 0
const failed: string[] = []

for (let i = 0; i < targets.length; i += BATCH_SIZE) {
  const batch = targets.slice(i, i + BATCH_SIZE)
  const expected = new Set(batch.map((w) => w.surface))

  let response
  try {
    response = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'medium', format: betaZodOutputFormat(ResultSchema) },
      // 安全上の理由で断られた場合は、Anthropic 推奨のモデルでサーバー側でやり直す
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: SYSTEM,
      messages: [{ role: 'user', content: batch.map((w) => `- ${describe(w)}`).join('\n') }],
    })
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      throw new Error('API キーが無効です。ANTHROPIC_API_KEY を確認してください', { cause: error })
    }
    if (error instanceof Anthropic.APIError) {
      console.error(`  ✗ ${i + 1}〜${i + batch.length} 件目: API エラー ${error.status} ${error.message}`)
      failed.push(...expected)
      continue
    }
    throw error
  }

  if (response.stop_reason !== 'end_turn' || !response.parsed_output) {
    console.error(`  ✗ ${i + 1}〜${i + batch.length} 件目: 応答が不完全です（stop_reason: ${response.stop_reason}）`)
    failed.push(...expected)
    continue
  }

  const now = new Date().toISOString()
  for (const item of response.parsed_output.items) {
    if (!expected.has(item.surface)) {
      console.warn(`  ? 頼んでいない語が返ってきたので捨てました: ${item.surface}`)
      continue
    }
    dict[item.surface] = { meaning: item.meaning.trim(), status: 'generated', model: response.model, updatedAt: now }
    expected.delete(item.surface)
    done++
  }
  failed.push(...expected)
  await writeDict()
  console.log(`  ✓ ${Math.min(i + BATCH_SIZE, targets.length)} / ${targets.length}`)
}

console.log(`\n${done} 件の意味を作りました → ${dictFile}`)
if (failed.length) console.warn(`作れなかった ${failed.length} 件（もう一度実行すると再挑戦します）: ${failed.join('、')}`)
