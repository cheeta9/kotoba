import type { QuizItem } from '../lib/quiz.ts'
import type { Answer } from './Quiz.tsx'
import { WordDetail } from './WordDetail.tsx'

interface Props {
  answers: Answer[]
  onRetryWrong: (items: QuizItem[]) => void
  onAgain: () => void
  onHome: () => void
}

function message(rate: number) {
  if (rate === 1) return '全問正解！'
  if (rate >= 0.8) return 'よくできました'
  if (rate >= 0.5) return 'もう少し'
  return '覚えたての言葉が多いみたい'
}

export function Result({ answers, onRetryWrong, onAgain, onHome }: Props) {
  const score = answers.filter((a) => a.correct).length
  const wrong = answers.filter((a) => !a.correct).map((a) => a.question.item)
  const rate = answers.length ? score / answers.length : 0

  return (
    <div className="result">
      <section className="result-score">
        <p className="result-number">
          <strong>{score}</strong> / {answers.length}
        </p>
        <p className="result-message">{message(rate)}</p>
      </section>

      <div className="result-actions">
        {wrong.length > 0 && (
          <button type="button" className="primary" onClick={() => onRetryWrong(wrong)}>
            間違えた {wrong.length} 問をもう一度
          </button>
        )}
        <button type="button" className={wrong.length > 0 ? 'secondary' : 'primary'} onClick={onAgain}>
          新しい問題で続ける
        </button>
        <button type="button" className="link" onClick={onHome}>
          設定に戻る
        </button>
      </div>

      <section>
        <h2>ふりかえり</h2>
        <ul className="review">
          {answers.map((a) => (
            <li key={a.question.item.surface} className={a.correct ? 'ok' : 'ng'}>
              <span className="review-mark" aria-label={a.correct ? '正解' : '不正解'}>
                {a.correct ? '○' : '×'}
              </span>
              <WordDetail item={a.question.item} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
