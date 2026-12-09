/**
 * 出題データ。data/words.json（pnpm extract で作る）と data/dict.json（意味）をビルド時に取り込む。
 */
import dictJson from '../data/dict.json'
import wordsJson from '../data/words.json'
import type { Dict } from './types/dict.ts'
import type { WordEntry } from './types/word.ts'

export const words = wordsJson as WordEntry[]
export const dict = dictJson as Dict
