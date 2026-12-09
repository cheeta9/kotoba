import { useMemo, useState } from 'react'
import { Home, type Settings } from './components/Home.tsx'
import { Quiz, type Answer } from './components/Quiz.tsx'
import { Result } from './components/Result.tsx'
import { QUIZ_CATEGORIES } from './config.ts'
import { dict, words } from './data.ts'
import { buildPool, makeQuestion, pickItems, recordAnswer, type Question, type QuizItem } from './lib/quiz.ts'
import { clearStats, loadSettings, loadStats, saveSettings, saveStats } from './lib/storage.ts'

const DEFAULT_SETTINGS: Settings = {
  mode: 'meaning',
  categories: [...QUIZ_CATEGORIES],
  count: 10,
  weighted: true,
}

type Screen = { name: 'home' } | { name: 'quiz'; questions: Question[] } | { name: 'result'; answers: Answer[] }

export default function App() {
  const allItems = useMemo(() => buildPool(words, dict, QUIZ_CATEGORIES), [])
  const [settings, setSettings] = useState(() => loadSettings(DEFAULT_SETTINGS))
  const [stats, setStats] = useState(loadStats)
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  // 問題を作り直したときに Quiz の中の状態をリセットするためのキー
  const [round, setRound] = useState(0)

  const pool = useMemo(() => allItems.filter((it) => settings.categories.includes(it.category)), [allItems, settings.categories])

  function updateSettings(next: Settings) {
    setSettings(next)
    saveSettings(next)
  }

  function start(items: QuizItem[]) {
    // ハズレの選択肢は、選んでいる種類に関係なく全体から（同じ種類を優先して）選ぶ
    setScreen({ name: 'quiz', questions: items.map((it) => makeQuestion(it, allItems)) })
    setRound((r) => r + 1)
  }

  function handleAnswer(item: QuizItem, correct: boolean) {
    setStats((prev) => {
      const next = recordAnswer(prev, item.surface, correct)
      saveStats(next)
      return next
    })
  }

  return (
    <div className="app">
      <header className="app-header">
        <button type="button" className="logo" onClick={() => setScreen({ name: 'home' })}>
          kotoba
        </button>
      </header>
      <main>
        {screen.name === 'home' && (
          <Home
            settings={settings}
            onChange={updateSettings}
            poolSize={pool.length}
            stats={stats}
            allItems={allItems}
            onStart={() => start(pickItems(pool, settings.count || pool.length, stats, settings.weighted))}
            onResetStats={() => {
              clearStats()
              setStats({})
            }}
          />
        )}
        {screen.name === 'quiz' && (
          <Quiz
            key={round}
            questions={screen.questions}
            mode={settings.mode}
            onAnswer={handleAnswer}
            onFinish={(answers) => setScreen({ name: 'result', answers })}
            onQuit={() => setScreen({ name: 'home' })}
          />
        )}
        {screen.name === 'result' && (
          <Result
            answers={screen.answers}
            onRetryWrong={(items) => start(items)}
            onAgain={() => start(pickItems(pool, settings.count || pool.length, stats, settings.weighted))}
            onHome={() => setScreen({ name: 'home' })}
          />
        )}
      </main>
    </div>
  )
}
