import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Dict } from '../types/dict.ts'
import type { WordEntry } from '../types/word.ts'
import { buildPool, makeQuestion, pickItems, recordAnswer, sourceLabel, weightOf, type QuizItem } from './quiz.ts'

/** 決まった順に値を返す乱数（テスト用） */
function seq(...values: number[]) {
  let i = 0
  return () => values[i++ % values.length]
}

const entry = (surface: string, category: WordEntry['category']): WordEntry => ({
  surface,
  category,
  sources: [{ file: 'words/vocab.md' }],
})
const item = (surface: string, category: WordEntry['category']): QuizItem => ({ ...entry(surface, category), meaning: `${surface}の意味` })

describe('buildPool', () => {
  it('指定した種類で、意味があるものだけ残す', () => {
    const dict: Dict = {
      僥倖: { meaning: '思いがけない幸運', status: 'generated', model: 'x', updatedAt: '' },
      約痕: { meaning: '造語', status: 'generated', model: 'x', updatedAt: '' },
    }
    const pool = buildPool([entry('僥倖', 'word'), entry('邂逅', 'word'), entry('約痕', 'coined')], dict, ['word'])
    assert.deepEqual(pool.map((p) => [p.surface, p.meaning]), [['僥倖', '思いがけない幸運']])
  })
})

describe('makeQuestion', () => {
  const pool = [
    item('天香桂花', 'yoji'),
    item('暗香疎影', 'yoji'),
    item('火樹銀花', 'yoji'),
    item('破鏡重円', 'yoji'),
    item('僥倖', 'word'),
    item('サウダージ', 'foreign'),
  ]

  it('正解を含む4択で、ハズレは同じ種類から選ぶ', () => {
    const q = makeQuestion(pool[0], pool, Math.random)
    assert.equal(q.choices.length, 4)
    assert.equal(q.choices[q.answerIndex], pool[0])
    assert.ok(q.choices.every((c) => c.category === 'yoji'))
    assert.equal(new Set(q.choices.map((c) => c.surface)).size, 4)
  })

  it('同じ種類が足りなければほかの種類で補う', () => {
    const q = makeQuestion(pool[5], pool, Math.random)
    assert.equal(q.choices.length, 4)
    assert.equal(q.choices[q.answerIndex].surface, 'サウダージ')
  })
})

describe('pickItems', () => {
  const pool = [item('a', 'word'), item('b', 'word'), item('c', 'word')]

  it('重複なく指定数だけ選び、候補より多くは選ばない', () => {
    assert.equal(new Set(pickItems(pool, 2, {}, true).map((p) => p.surface)).size, 2)
    assert.equal(pickItems(pool, 10, {}, true).length, 3)
  })

  it('間違えた言葉ほど選ばれやすい', () => {
    // a=0.3（正解が多い）, b=1, c=7（間違いが多い）。合計 8.3 の 0.5 倍 → c が選ばれる
    const stats = { a: { correct: 5, wrong: 0 }, c: { correct: 0, wrong: 4 } }
    assert.equal(pickItems(pool, 1, stats, true, seq(0.5))[0].surface, 'c')
    assert.equal(pickItems(pool, 1, stats, false, seq(0.5))[0].surface, 'b')
  })
})

describe('weightOf / recordAnswer', () => {
  it('回数を記録し、重みに反映する', () => {
    let stats = recordAnswer({}, '僥倖', false)
    stats = recordAnswer(stats, '僥倖', true)
    assert.deepEqual(stats['僥倖'], { correct: 1, wrong: 1 })
    assert.equal(weightOf(stats['僥倖']), 2)
    assert.equal(weightOf(undefined), 1)
  })
})

describe('sourceLabel', () => {
  it('本の出典を表示用にする', () => {
    const w: WordEntry = {
      surface: '星食',
      category: 'word',
      sources: [{ file: 'words/vocab.md' }, { file: 'b.md', book: { title: '私たちが星座を盗んだ理由', author: '北山猛邦', story: '恋煩い' } }],
    }
    assert.equal(sourceLabel(w), '『私たちが星座を盗んだ理由』「恋煩い」 北山猛邦')
    assert.equal(sourceLabel(entry('僥倖', 'word')), undefined)
  })
})
