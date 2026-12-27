import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import type { CharacterCardItem } from '../src/types/gallery'
import { characterSearchText, type DataLabels } from '../src/i18n'
import { BODY_TYPE_OPTIONS, CHARACTER_SHEET_PRESETS, CHARACTER_SHEET_TEMPLATES } from '../src/lib/characterSheetPrompt'
import en from '../src/i18n/locales/en'
import th from '../src/i18n/locales/th'

const root = join(import.meta.dirname, '..')
const read = <T>(file: string): T => JSON.parse(readFileSync(join(root, 'data', file), 'utf8'))
const cards = read<CharacterCardItem[]>('character-zh.json')

test('original cards have unique ids, valid local images and matching catalog counts', () => {
  const meta = read<{ total: number; 各分类数量: Record<string, number>; 各画风数量: Record<string, number> }>('character-meta-zh.json')
  assert.equal(cards.length, 1000)
  assert.equal(cards.length, meta.total)
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length)
  for (const [field, counts] of [['分类', meta.各分类数量], ['画风', meta.各画风数量]] as const) {
    const actual: Record<string, number> = {}
    for (const card of cards) actual[card[field]] = (actual[card[field]] ?? 0) + 1
    assert.deepEqual(actual, counts)
  }
  for (const card of cards) {
    assert.equal(card.原图, `img/character/${card.id}.webp`)
    assert.equal(card.缩略图, `thumbs/character/${card.id}.webp`)
    assert.equal(statSync(join(root, card.原图)).size, card.字节数, card.id)
    assert.ok(statSync(join(root, card.缩略图)).size > 0, card.id)
  }
})

test('Chinese, English and Thai search cover all cards, labels, colors and categories', () => {
  const translations = ['en', 'th'].map((lang) => ({
    characters: read<DataLabels['characters']>(`i18n/${lang}/characters.json`),
    terms: read<DataLabels['terms']>(`i18n/${lang}/terms.json`),
  }))
  for (const card of cards) {
    const text = characterSearchText(card, translations)
    for (const key of [card.id, card.姓名, card.标题, ...card.色卡]) assert.ok(text.includes(key.toLowerCase()), key)
    for (const labels of translations) {
      const { name, title, summary, hair } = labels.characters[card.id]
      for (const value of [name, title, summary, hair]) assert.ok(value && text.includes(value.toLowerCase()), card.id)
      for (const key of [card.分类, card.画风, card.性别, ...card.标签, ...card.色卡]) {
        assert.ok(labels.terms[key] && text.includes(labels.terms[key].toLowerCase()), key)
      }
    }
  }
})

test('character creator has translations for dynamic labels as well as literal UI text', () => {
  const labels = [
    ...BODY_TYPE_OPTIONS,
    ...CHARACTER_SHEET_PRESETS.map((preset) => preset.label),
    ...CHARACTER_SHEET_TEMPLATES.flatMap((layout) => [layout.label, layout.summary]),
  ]
  for (const dict of [en, th]) for (const label of labels) assert.ok(dict[label], label)
})
