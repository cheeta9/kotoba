import config from '../data/config.json'
import type { Category } from './types/word.ts'

/** クイズに出題する種類。kotoba-data の config.json で決める（意味を作る対象と同じ） */
export const QUIZ_CATEGORIES = config.quizCategories as readonly Category[]
