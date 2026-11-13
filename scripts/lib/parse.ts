import type { BookRef, Category, WordEntry } from '../../src/types/word.ts'

export interface ParseResult {
  entries: WordEntry[]
  warnings: string[]
}

/** words/vocab.md のセクション名 → 種類 */
const VOCAB_SECTIONS: Record<string, Category> = {
  単語: 'word',
  四字熟語: 'yoji',
  '慣用句・ことわざ': 'idiom',
  外国語: 'foreign',
  造語: 'coined',
}

/** books/*.md のうち単語として拾うセクション */
const BOOK_SECTIONS = new Set(['word', 'phrase'])

const ENTRY_RE = /^- (.+?)(?:（(.+)）)?$/
const HAS_KANJI = /\p{Script=Han}/u
const YOJI_RE = /^\p{Script=Han}{4}$/u
const READING_RE = /^[\p{Script=Hiragana}ー・ ]+$/u

/** 「タイトル-著者.md」を分解する。著者がないファイル名ならタイトルだけ返す */
export function parseBookFileName(fileName: string): BookRef {
  const base = fileName.replace(/\.md$/, '')
  const i = base.lastIndexOf('-')
  return i > 0 ? { title: base.slice(0, i), author: base.slice(i + 1) } : { title: base }
}

function parseEntry(
  line: string,
  category: Category,
  file: string,
  book: BookRef | undefined,
  warnings: string[],
): WordEntry | undefined {
  const m = ENTRY_RE.exec(line.trim())
  if (!m) return undefined
  const surface = m[1].trim()
  const paren = m[2]?.trim()
  const entry: WordEntry = { surface, category, sources: [{ file, ...(book && { book }) }] }
  const where = `${file}: 「${surface}」`

  if (category === 'foreign') {
    const [original, language] = (paren ?? '').split('／').map((s) => s.trim())
    if (original) entry.original = original
    if (language) entry.language = language
    if (!original || !language) warnings.push(`${where} 外国語は「カタカナ（原語／何語か）」の形にしてください`)
    return entry
  }

  if (paren) {
    entry.reading = paren
    if (!READING_RE.test(paren)) warnings.push(`${where} 読み「${paren}」がひらがなではありません`)
  }
  // 読みがないことの警告は、同じ単語をまとめた後に mergeEntries で出す
  return entry
}

/** words/vocab.md を解析する */
export function parseVocab(content: string, file: string): ParseResult {
  const entries: WordEntry[] = []
  const warnings: string[] = []
  let category: Category | undefined

  for (const line of content.split('\n')) {
    const h2 = /^## (.+)$/.exec(line)
    if (h2) {
      const name = h2[1].trim()
      category = VOCAB_SECTIONS[name]
      if (!category) warnings.push(`${file}: 知らないセクション「${name}」を読み飛ばしました`)
      continue
    }
    // 字下げした子の項目は補足メモなので拾わない
    if (!category || !line.startsWith('- ')) continue
    const entry = parseEntry(line, category, file, undefined, warnings)
    if (entry) entries.push(entry)
  }
  return { entries, warnings }
}

/** books/<タイトル>-<著者>.md を解析する */
export function parseBook(content: string, file: string, book: BookRef): ParseResult {
  const entries: WordEntry[] = []
  const warnings: string[] = []
  let section: string | undefined
  let story: string | undefined

  for (const line of content.split('\n')) {
    const h1 = /^# (.+)$/.exec(line)
    if (h1) {
      story = h1[1].trim()
      section = undefined
      continue
    }
    const h2 = /^## (.+)$/.exec(line)
    if (h2) {
      section = h2[1].trim()
      continue
    }
    if (!section || !BOOK_SECTIONS.has(section) || !line.startsWith('- ')) continue

    const surface = ENTRY_RE.exec(line.trim())?.[1].trim() ?? ''
    const category: Category =
      section === 'phrase' ? 'idiom' : YOJI_RE.test(surface) ? 'yoji' : 'word'
    const ref = story && story !== book.title ? { ...book, story } : book
    const entry = parseEntry(line, category, file, ref, warnings)
    if (entry) entries.push(entry)
  }
  return { entries, warnings }
}

/** 漢字を含むのに読みがない単語か（外国語・造語は対象外） */
export function needsReading(e: WordEntry): boolean {
  return !e.reading && e.category !== 'coined' && e.category !== 'foreign' && HAS_KANJI.test(e.surface)
}

/**
 * 同じ表記の単語を1件にまとめる。
 * 読みが食い違う場合は警告を出して最初のものを使う。まとめた後も読みがない単語も警告する
 */
export function mergeEntries(entries: WordEntry[], warnings: string[]): WordEntry[] {
  const bySurface = new Map<string, WordEntry>()
  for (const e of entries) {
    const existing = bySurface.get(e.surface)
    if (!existing) {
      bySurface.set(e.surface, { ...e, sources: [...e.sources] })
      continue
    }
    existing.sources.push(...e.sources)
    if (!existing.reading && e.reading) existing.reading = e.reading
    if (existing.reading && e.reading && existing.reading !== e.reading) {
      warnings.push(`「${e.surface}」の読みが食い違っています: ${existing.reading} / ${e.reading}`)
    }
  }
  const merged = [...bySurface.values()]
  for (const e of merged) {
    if (needsReading(e)) warnings.push(`${e.sources[0].file}: 「${e.surface}」 読みがありません`)
  }
  return merged
}
