import type { Category } from '../types/word.ts'
import type { Mode, QuizItem, Stats } from '../lib/quiz.ts'
import { CATEGORY_LABELS } from './labels.ts'

export interface Settings {
  mode: Mode
  categories: Category[]
  /** 1回に出す問題数。0 は全部 */
  count: number
  /** 間違えた言葉を多めに出す */
  weighted: boolean
}

interface Props {
  settings: Settings
  onChange: (s: Settings) => void
  poolSize: number
  allItems: QuizItem[]
  stats: Stats
  onStart: () => void
  onResetStats: () => void
}

const MODES: { value: Mode; label: string; hint: string }[] = [
  { value: 'meaning', label: '意味 → 言葉', hint: '意味を読んで、当てはまる言葉を選ぶ' },
  { value: 'word', label: '言葉 → 意味', hint: '言葉を見て、正しい意味を選ぶ' },
]

const COUNTS = [10, 20, 0]

export function Home({ settings, onChange, poolSize, allItems, stats, onStart, onResetStats }: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch })
  const countOf = (c: Category) => allItems.filter((it) => it.category === c).length
  const categories = [...new Set(allItems.map((it) => it.category))]

  const answered = allItems.filter((it) => stats[it.surface])
  const weak = answered.filter((it) => stats[it.surface].wrong > stats[it.surface].correct)

  function toggleCategory(c: Category) {
    const next = settings.categories.includes(c) ? settings.categories.filter((x) => x !== c) : [...settings.categories, c]
    set({ categories: next })
  }

  return (
    <div className="home">
      <p className="lead">書き留めてきた {allItems.length} の言葉から出題します。</p>

      <section className="field">
        <h2>出題のしかた</h2>
        <div className="segmented" role="radiogroup">
          {MODES.map((m) => (
            <label key={m.value} className={settings.mode === m.value ? 'active' : ''}>
              <input
                type="radio"
                name="mode"
                checked={settings.mode === m.value}
                onChange={() => set({ mode: m.value })}
              />
              <span className="segmented-label">{m.label}</span>
              <span className="segmented-hint">{m.hint}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="field">
        <h2>出す言葉</h2>
        <div className="chips">
          {categories.map((c) => (
            <label key={c} className={`chip ${settings.categories.includes(c) ? 'active' : ''}`}>
              <input type="checkbox" checked={settings.categories.includes(c)} onChange={() => toggleCategory(c)} />
              {CATEGORY_LABELS[c]}
              <span className="chip-count">{countOf(c)}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="field">
        <h2>問題数</h2>
        <div className="chips">
          {COUNTS.map((n) => (
            <label key={n} className={`chip ${settings.count === n ? 'active' : ''}`}>
              <input type="radio" name="count" checked={settings.count === n} onChange={() => set({ count: n })} />
              {n === 0 ? `全部（${poolSize}）` : `${n}問`}
            </label>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={settings.weighted} onChange={(e) => set({ weighted: e.target.checked })} />
          間違えた言葉を多めに出す
        </label>
      </section>

      <button type="button" className="primary start" disabled={poolSize === 0} onClick={onStart}>
        はじめる
      </button>
      {poolSize === 0 && <p className="note">出す言葉を1つ以上選んでください</p>}

      {answered.length > 0 && (
        <section className="progress-summary">
          <p>
            これまでに <strong>{answered.length}</strong> 語に挑戦、苦手は <strong>{weak.length}</strong> 語
          </p>
          <button
            type="button"
            className="link"
            onClick={() => {
              if (window.confirm('これまでの成績を消しますか？')) onResetStats()
            }}
          >
            成績を消す
          </button>
        </section>
      )}
    </div>
  )
}
