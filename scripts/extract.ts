/**
 * nb-home から単語を集めて data/words.json に書き出す。
 *
 *   pnpm extract [nb-home のパス]
 *
 * パスは引数 → 環境変数 NB_HOME → ~/src/github.com/cheeta9/nb/home の順で決める。
 */
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { isQuizTarget, QUIZ_CATEGORIES } from '../src/config.ts'
import type { WordEntry } from '../src/types/word.ts'
import { mergeEntries, parseBook, parseBookFileName, parseVocab } from './lib/parse.ts'

const nbHome = resolve(
  process.argv[2] ?? process.env.NB_HOME ?? join(homedir(), 'src/github.com/cheeta9/nb/home'),
)
const outFile = resolve(import.meta.dirname, '../data/words.json')

const all: WordEntry[] = []
const warnings: string[] = []

const vocabFile = 'words/vocab.md'
const vocab = parseVocab(await readFile(join(nbHome, vocabFile), 'utf8'), vocabFile)
all.push(...vocab.entries)
warnings.push(...vocab.warnings)

const bookFiles = (await readdir(join(nbHome, 'books')))
  .filter((f) => f.endsWith('.md') && f !== 'fav.md')
  .sort()
for (const name of bookFiles) {
  const file = `books/${name}`
  const r = parseBook(await readFile(join(nbHome, file), 'utf8'), file, parseBookFileName(name))
  all.push(...r.entries)
  warnings.push(...r.warnings)
}

// JSON で読みやすいように項目の並びをそろえる
const words: WordEntry[] = mergeEntries(all, warnings).map((w) => ({
  surface: w.surface,
  reading: w.reading,
  original: w.original,
  language: w.language,
  category: w.category,
  sources: w.sources,
}))

await mkdir(resolve(outFile, '..'), { recursive: true })
await writeFile(outFile, JSON.stringify(words, null, 2) + '\n')

const counts = new Map<string, number>()
for (const w of words) counts.set(w.category, (counts.get(w.category) ?? 0) + 1)
const summary = [...counts].map(([k, n]) => `${k}: ${n}`).join(', ')
console.log(`${nbHome} から ${words.length} 件を集めました（${summary}）`)
console.log(`うちクイズ対象（${QUIZ_CATEGORIES.join(', ')}）: ${words.filter(isQuizTarget).length} 件`)
console.log(`→ ${outFile}`)
if (warnings.length) {
  console.warn(`\n警告 ${warnings.length} 件:`)
  for (const w of warnings) console.warn(`  - ${w}`)
}
