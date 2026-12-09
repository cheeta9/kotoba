import { sourceLabel, type QuizItem } from '../lib/quiz.ts'

/** 言葉の表記・読み・原語・意味・出典をまとめて見せる */
export function WordDetail({ item, showMeaning = true }: { item: QuizItem; showMeaning?: boolean }) {
  const source = sourceLabel(item)
  return (
    <div className="word-detail">
      <div className="word-head">
        <span className="word-surface">{item.surface}</span>
        {item.reading && <span className="word-reading">{item.reading}</span>}
        {item.original && (
          <span className="word-reading">
            {item.original}
            {item.language && `（${item.language}）`}
          </span>
        )}
      </div>
      {showMeaning && <p className="word-meaning">{item.meaning}</p>}
      {source && <p className="word-source">出会った本：{source}</p>}
    </div>
  )
}
