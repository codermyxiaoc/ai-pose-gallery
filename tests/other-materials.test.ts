import assert from 'node:assert/strict'
import { closeSync, openSync, readFileSync, readSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import { buildRecipePrompt } from '../src/services/aiGenerator'
import type { RecipeState } from '../src/types/gallery'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const catalog = resolve(root, 'data/posewear')
const snapshots = {
  expr: 'expressions.4d8c9281d0.json',
  hair: 'hair.ed804ff71c.json',
  scene: 'scenes.4cdb0b2a29.json',
  light: 'lights.13b0832a46.json',
  prop: 'props.d704387f9f.json',
  furn: 'furniture.b4c3296b80.json',
}

interface RawItem {
  id: string
  cat: string
  ti: string
  zh: string
  en: string
  angles?: unknown[]
}

interface LocalItem {
  id: string
  subcategory: string
  name: string
  prompt: string
  angles: { t: string; i?: string; o?: string }[]
}

function readCatalog<T>(filename: string): T {
  return JSON.parse(readFileSync(resolve(catalog, filename), 'utf8')) as T
}

test('every source item, subcategory and view has a local thumbnail and full image', () => {
  const local = readCatalog<{ items: LocalItem[] }>('materials.local.json').items
  const byId = new Map(local.map((item) => [item.id, item]))
  const urls = new Set<string>()
  let total = 0
  for (const [type, filename] of Object.entries(snapshots)) {
    for (const source of readCatalog<RawItem[]>(filename)) {
      total++
      const id = type + ':' + source.id
      const item = byId.get(id)
      assert.ok(item, id)
      assert.equal(item.name, source.ti, id)
      assert.equal(item.subcategory, source.cat, id)
      assert.equal(item.prompt, source.zh, id)
      // Hair colors, bangs and eye shapes can have a single image directly on the record.
      assert.equal(item.angles.length, source.angles?.length || 1, id)
      for (const angle of item.angles) {
        assert.ok(angle.t && (angle.o || angle.i), id)
        urls.add(angle.t)
        urls.add((angle.o || angle.i)!)
      }
    }
  }
  assert.equal(byId.size, total)
  assert.equal(local.length, total)

  const header = Buffer.alloc(12)
  for (const url of urls) {
    assert.match(url, /^\/img\/other-materials\/[a-z0-9/_-]+\.(webp|jpe?g|png)$/i)
    const handle = openSync(resolve(root, url.slice(1)), 'r')
    try {
      assert.equal(readSync(handle, header, 0, header.length, 0), header.length, url)
      const webp = header.toString('ascii', 0, 4) === 'RIFF' && header.toString('ascii', 8, 12) === 'WEBP'
      const jpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
      const png = header.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      assert.ok(webp || jpeg || png, url)
    } finally {
      closeSync(handle)
    }
  }
})

test('hair, expression, scene, and lighting materials override conflicting portrait/style prompt instructions', () => {
  const baseRecipe: RecipeState = {
    portrait: {
      id: 'p1',
      分区: '正脸参考',
      发长: '短发',
      发型名称: '收腰感短发',
      标题: '收腰感短发（波波头）',
      宽: 800,
      高: 1000,
      字节数: 1000,
      精选: true,
      热门: true,
      缩略图: 'thumbs/p1.webp',
      原图: 'img/p1.webp',
      检索: '短发',
    },
    costume: null,
    pose: null,
    extraImages: [
      {
        id: 'hair:H001',
        name: '长发',
        url: '/img/other-materials/hair/H001.webp',
        materialType: 'hair',
        prompt: '长发，正面',
      },
      {
        id: 'expr:happy-001',
        name: '灿烂微笑',
        url: '/img/other-materials/expr/happy-001.webp',
        materialType: 'expr',
        prompt: '眉眼弯弯灿烂微笑',
      },
      {
        id: 'scene:E001',
        name: '现代客厅（白天）',
        url: '/img/other-materials/scene/E001.webp',
        materialType: 'scene',
        prompt: '现代客厅（白天）',
      },
      {
        id: 'light:L002',
        name: '日出侧光（标准）',
        url: '/img/other-materials/light/L002.webp',
        materialType: 'light',
        prompt: '日出侧光（标准）',
      },
    ],
  }

  const prompt = buildRecipePrompt(baseRecipe, 'posewear_ecommerce')
  // Portrait must NOT force the old short hairstyle when a hairstyle material is selected
  assert.ok(!prompt.includes('收腰感短发（波波头）'), 'portrait short hairstyle should be omitted when hair material overrides it')
  assert.match(prompt, /不要保留图1原有的发型与发长，必须完全替换为图2所示发型/)
  assert.match(prompt, /发型替换（高优先级 · 图2「长发」）/)
  assert.match(prompt, /表情替换（高优先级 · 图3「灿烂微笑」）/)
  assert.match(prompt, /场景环境（高优先级 · 图4「现代客厅（白天）」）/)
  assert.match(prompt, /光影氛围（高优先级 · 图5「日出侧光（标准）」）/)
  assert.match(prompt, /背景环境严格以指定场景参考图（图4）为准，不使用纯白或默认影棚背景/)
  assert.match(prompt, /布光方向与氛围严格以图5为准/)
})
