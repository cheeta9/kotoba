/** data/dict.json の1件。キーは WordEntry.surface */
export interface DictEntry {
  /** クイズで出す意味。見出し語そのものは含めない */
  meaning: string
  /** generated: AI が作ったまま / verified: 人が確認・修正した（再生成で上書きしない） */
  status: 'generated' | 'verified'
  /** 作ったモデル。手で書いた場合は "manual" */
  model: string
  /** 作った日時（ISO 8601） */
  updatedAt: string
}

export type Dict = Record<string, DictEntry>
