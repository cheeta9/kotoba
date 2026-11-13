/** 単語の種類。nb-home の words/vocab.md のセクション、books/*.md の ## word / ## phrase に対応する */
export type Category = 'word' | 'yoji' | 'idiom' | 'foreign' | 'coined'

export interface BookRef {
  title: string
  author?: string
  /** 短編集の場合の短編タイトル（# 見出し） */
  story?: string
}

export interface Source {
  /** nb-home からの相対パス */
  file: string
  book?: BookRef
}

export interface WordEntry {
  /** 表記。単語の一意キーも兼ねる */
  surface: string
  /** 読み（ひらがな）。外国語・造語・かなだけの単語にはない */
  reading?: string
  /** 外国語の原語 */
  original?: string
  /** 外国語の言語名 */
  language?: string
  category: Category
  sources: Source[]
}
