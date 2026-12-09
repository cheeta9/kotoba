/**
 * クイズの出題ロジック（画面に依存しない純粋な関数）。
 * 乱数は引数で渡せるようにして、テストで結果を固定できるようにしている。
 */
import type { Dict } from '../types/dict.ts'
import type { Category, WordEntry } from '../types/word.ts'

/** meaning: 意味を見て言葉を選ぶ / word: 言葉を見て意味を選ぶ */
export type Mode = 'meaning' | 'word'

export interface QuizItem extends WordEntry {
  meaning: string
}

export interface Question {
  item: QuizItem
  choices: QuizItem[]
  answerIndex: number
}

/** 言葉ごとの正解・不正解の回数。キーは surface */
export type Stats = Record<string, { correct: number; wrong: number }>

export type Rng = () => number

export const CHOICE_COUNT = 4

/** 指定した種類のうち、意味がある言葉だけを出題候補にする */
export function buildPool(words: WordEntry[], dict: Dict, categories: readonly Category[]): QuizItem[] {
  return words
    .filter((w) => categories.includes(w.category) && dict[w.surface])
    .map((w) => ({ ...w, meaning: dict[w.surface].meaning }))
}

/** 出やすさ。間違えた回数が多いほど重く、正解が続くほど軽くなる */
export function weightOf(stat?: { correct: number; wrong: number }): number {
  if (!stat) return 1
  return Math.max(0.3, 1 + stat.wrong * 1.5 - stat.correct * 0.5)
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 重み付きで重複なく count 件選ぶ。weighted が false なら均等 */
export function pickItems(
  pool: readonly QuizItem[],
  count: number,
  stats: Stats,
  weighted: boolean,
  rng: Rng = Math.random,
): QuizItem[] {
  const rest = [...pool]
  const picked: QuizItem[] = []
  while (picked.length < count && rest.length > 0) {
    const weights = rest.map((it) => (weighted ? weightOf(stats[it.surface]) : 1))
    let r = rng() * weights.reduce((a, b) => a + b, 0)
    let i = 0
    while (i < rest.length - 1 && r >= weights[i]) r -= weights[i++]
    picked.push(rest.splice(i, 1)[0])
  }
  return picked
}

/**
 * 1問作る。ハズレの選択肢はなるべく同じ種類（四字熟語なら四字熟語）から選ぶ。
 * 足りなければ（外国語など）ほかの種類から補う。
 */
export function makeQuestion(item: QuizItem, all: readonly QuizItem[], rng: Rng = Math.random): Question {
  const others = all.filter((it) => it.surface !== item.surface)
  const same = shuffle(others.filter((it) => it.category === item.category), rng)
  const diff = shuffle(others.filter((it) => it.category !== item.category), rng)
  const distractors = [...same, ...diff].slice(0, CHOICE_COUNT - 1)
  const choices = shuffle([item, ...distractors], rng)
  return { item, choices, answerIndex: choices.indexOf(item) }
}

export function recordAnswer(stats: Stats, surface: string, correct: boolean): Stats {
  const s = stats[surface] ?? { correct: 0, wrong: 0 }
  return { ...stats, [surface]: correct ? { ...s, correct: s.correct + 1 } : { ...s, wrong: s.wrong + 1 } }
}

/** 出典の本（あれば）を「『タイトル』著者」の形で返す */
export function sourceLabel(item: WordEntry): string | undefined {
  const book = item.sources.find((s) => s.book)?.book
  if (!book) return undefined
  const story = book.story && book.story !== book.title ? `「${book.story}」` : ''
  return `『${book.title}』${story}${book.author ? ` ${book.author}` : ''}`
}
