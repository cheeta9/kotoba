import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { mergeEntries, parseBook, parseBookFileName, parseVocab } from './parse.ts'

describe('parseVocab', () => {
  const md = `## 単語
- 僥倖（ぎょうこう）
- がらんどう
- 環
  - 子の項目は拾わない

## 四字熟語
- 天香桂花（てんこうけいか）

## 外国語
- サウダージ（Saudade／ポルトガル語）

## 造語
- 約痕

## 知らない
- 無視される
`
  const { entries, warnings } = parseVocab(md, 'words/vocab.md')

  it('セクションごとに種類を付ける', () => {
    assert.deepEqual(
      entries.map((e) => [e.surface, e.category]),
      [
        ['僥倖', 'word'],
        ['がらんどう', 'word'],
        ['環', 'word'],
        ['天香桂花', 'yoji'],
        ['サウダージ', 'foreign'],
        ['約痕', 'coined'],
      ],
    )
  })

  it('読み・原語・言語を取り出す', () => {
    assert.equal(entries[0].reading, 'ぎょうこう')
    assert.equal(entries[1].reading, undefined)
    assert.equal(entries[4].original, 'Saudade')
    assert.equal(entries[4].language, 'ポルトガル語')
  })

  it('知らないセクションを警告する', () => {
    assert.equal(warnings.length, 1)
    assert.match(warnings[0], /知らないセクション「知らない」/)
  })
})

describe('parseBook', () => {
  const book = parseBookFileName('私たちが星座を盗んだ理由-北山猛邦.md')

  it('ファイル名からタイトルと著者を取り出す', () => {
    assert.deepEqual(book, { title: '私たちが星座を盗んだ理由', author: '北山猛邦' })
  })

  it('word / phrase だけ拾い、四字熟語と短編タイトルを判定する', () => {
    const md = `# 恋煩い
## word

- 豪放磊落（ごうほうらいらく）

# 私たちが星座を盗んだ理由
## word
- 星食（せいしょく）

## phrase
- 欠伸を嚙み殺す（あくびをかみころす）

## name
- セザンヌ

## fav
- 拾わない一文
`
    const { entries } = parseBook(md, 'books/x.md', book)
    assert.deepEqual(
      entries.map((e) => [e.surface, e.category, e.sources[0].book?.story]),
      [
        ['豪放磊落', 'yoji', '恋煩い'],
        ['星食', 'word', undefined],
        ['欠伸を嚙み殺す', 'idiom', undefined],
      ],
    )
  })
})

describe('mergeEntries', () => {
  it('同じ表記をまとめて出典を並べ、読みの食い違いを警告する', () => {
    const warnings: string[] = []
    const merged = mergeEntries(
      [
        { surface: '鷹揚', reading: 'おうよう', category: 'word', sources: [{ file: 'a.md' }] },
        { surface: '鷹揚', reading: 'おうよう', category: 'word', sources: [{ file: 'b.md' }] },
        { surface: '終夜', reading: 'よもすがら', category: 'word', sources: [{ file: 'a.md' }] },
        { surface: '終夜', reading: 'しゅうや', category: 'word', sources: [{ file: 'b.md' }] },
      ],
      warnings,
    )
    assert.equal(merged.length, 2)
    assert.deepEqual(merged[0].sources.map((s) => s.file), ['a.md', 'b.md'])
    assert.equal(warnings.length, 1)
  })

  it('片方にだけ読みがあれば補い、まとめた後も読みがない漢字の単語だけ警告する', () => {
    const warnings: string[] = []
    const merged = mergeEntries(
      [
        { surface: '愚にもつかぬ', category: 'idiom', sources: [{ file: 'a.md' }] },
        { surface: '愚にもつかぬ', reading: 'ぐにもつかぬ', category: 'idiom', sources: [{ file: 'b.md' }] },
        { surface: '環', category: 'word', sources: [{ file: 'a.md' }] },
        { surface: 'がらんどう', category: 'word', sources: [{ file: 'a.md' }] },
        { surface: '約痕', category: 'coined', sources: [{ file: 'a.md' }] },
      ],
      warnings,
    )
    assert.equal(merged[0].reading, 'ぐにもつかぬ')
    assert.deepEqual(warnings, ['a.md: 「環」 読みがありません'])
  })
})
