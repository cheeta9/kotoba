import { useCallback, useEffect, useRef, useState } from 'react'
import type { Mode, Question, QuizItem } from '../lib/quiz.ts'
import { WordDetail } from './WordDetail.tsx'

export interface Answer {
  question: Question
  chosen: number
  correct: boolean
}

interface Props {
  questions: Question[]
  mode: Mode
  onAnswer: (item: QuizItem, correct: boolean) => void
  onFinish: (answers: Answer[]) => void
  onQuit: () => void
}

export function Quiz({ questions, mode, onAnswer, onFinish, onQuit }: Props) {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  const nextRef = useRef<HTMLButtonElement>(null)

  const question = questions[index]
  const current = answers[index] as Answer | undefined
  const isLast = index === questions.length - 1

  const choose = useCallback(
    (i: number) => {
      if (current) return
      const correct = i === question.answerIndex
      setAnswers((prev) => [...prev, { question, chosen: i, correct }])
      onAnswer(question.item, correct)
    },
    [current, question, onAnswer],
  )

  const next = useCallback(() => {
    if (!current) return
    if (isLast) onFinish(answers)
    else setIndex((i) => i + 1)
  }, [current, isLast, answers, onFinish])

  // 1〜4 で選ぶ、Enter で次へ
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const n = Number(e.key)
      if (n >= 1 && n <= question.choices.length) choose(n - 1)
      else if (e.key === 'Enter' && current) {
        e.preventDefault()
        next()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [question, current, choose, next])

  useEffect(() => {
    if (current) nextRef.current?.focus()
  }, [current])

  const score = answers.filter((a) => a.correct).length
  const chosenItem = current && !current.correct ? question.choices[current.chosen] : undefined

  return (
    <div className="quiz">
      <div className="quiz-top">
        <span className="quiz-count">
          {index + 1} / {questions.length}
        </span>
        <span className="quiz-score">正解 {score}</span>
        <button type="button" className="link" onClick={onQuit}>
          やめる
        </button>
      </div>
      <div className="bar" aria-hidden="true">
        <div className="bar-fill" style={{ width: `${(answers.length / questions.length) * 100}%` }} />
      </div>

      <section className="prompt" aria-live="polite">
        <p className="prompt-label">{mode === 'meaning' ? 'この意味の言葉は？' : 'この言葉の意味は？'}</p>
        {mode === 'meaning' ? (
          <p className="prompt-meaning">{question.item.meaning}</p>
        ) : (
          <p className="prompt-word">{question.item.surface}</p>
        )}
      </section>

      <ol className={`choices ${mode === 'meaning' ? 'choices-word' : 'choices-meaning'}`}>
        {question.choices.map((c, i) => {
          const state = !current
            ? ''
            : i === question.answerIndex
              ? 'correct'
              : i === current.chosen
                ? 'wrong'
                : 'dim'
          return (
            <li key={c.surface}>
              <button type="button" className={`choice ${state}`} onClick={() => choose(i)} disabled={!!current}>
                <span className="choice-key">{i + 1}</span>
                <span className="choice-text">{mode === 'meaning' ? c.surface : c.meaning}</span>
              </button>
            </li>
          )
        })}
      </ol>

      {current && (
        <section className={`feedback ${current.correct ? 'is-correct' : 'is-wrong'}`}>
          <p className="feedback-title">{current.correct ? '正解！' : '残念…'}</p>
          {/* 意味は問題文か選択肢に出ているので、ここでは読みと出典を見せる */}
          <WordDetail item={question.item} showMeaning={false} />
          {chosenItem && (
            <div className="chosen">
              <p className="chosen-label">選んだのは</p>
              <WordDetail item={chosenItem} />
            </div>
          )}
          <button type="button" ref={nextRef} className="primary" onClick={next}>
            {isLast ? '結果を見る' : '次へ'}
          </button>
        </section>
      )}
    </div>
  )
}
