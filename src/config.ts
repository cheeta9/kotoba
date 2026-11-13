import type { Category, WordEntry } from './types/word.ts'

/**
 * クイズに出題する種類。
 * 造語（coined）は意味が辞書にないため、慣用句（idiom）は当面使わないため外している。
 * 人名・作品名は nb-home 側で books の ## name に分けてあり、そもそも集めていない。
 */
export const QUIZ_CATEGORIES: readonly Category[] = ['word', 'yoji', 'foreign']

export function isQuizTarget(w: WordEntry): boolean {
  return QUIZ_CATEGORIES.includes(w.category)
}
