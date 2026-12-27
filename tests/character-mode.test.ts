import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comparisonReferences } from '../src/lib/comparisonReferences'
import { snapshotGeneration } from '../src/lib/generationSnapshot'
import { randomSlot } from '../src/lib/randomRecipe'
import { effectiveRecipe, recipeBackup, restoreRecipe, uploadedReferences } from '../src/lib/recipeImages'
import { backgroundReferenceIssue, buildRecipePrompt, generateCharacterImage, stitchRecipeCanvas, usesBackgroundSheet } from '../src/services/aiGenerator'
import { DEFAULT_PIXAI_PARAMS, pixAiPayload, pixAiSources } from '../src/services/pixai'
import { DEFAULT_API_CONFIG } from '../src/store/studioConfig'
import type { RecipeState } from '../src/types/gallery'

const uploaded = uploadedReferences('local card', 'data:image/png;base64,AA==', 1, 1, 1)
const card = { ...uploaded.character, id: 'char_001', source: undefined, 姓名: '美晴', 标题: '春日', 原图: 'img/character/char_001.webp' }
const pose = { ...uploaded.pose, id: 'pose', source: undefined, 体系: '全身单人・标准系', 分类: '站姿', 原图: 'img/standing.png' }
const dress = { ...uploaded.costume, id: 'dress', source: undefined, 分类: '春季穿搭', 服装名称: '蓝色衬衫裙', 预览图: 'img/costume/dress.webp' }
const recipe: RecipeState = {
  mode: 'character', character: card, pose,
  portrait: { ...uploaded.portrait, 原图: 'img/portrait/old.webp' },
  costume: { ...dress, id: 'mix', 服装名称: '旧风衣', 预览图: 'img/costume/old.webp' },
}
const changed: RecipeState = { ...recipe, characterCostume: dress }
const mix: RecipeState = { ...changed, mode: 'mix' }

test('mode changes keep both selections but only active references reach generation', () => {
  assert.equal(effectiveRecipe(recipe).portrait, null)
  assert.equal(effectiveRecipe(recipe).costume, null)
  assert.equal(effectiveRecipe(changed).costume, dress)
  assert.deepEqual(effectiveRecipe(effectiveRecipe(changed)), effectiveRecipe(changed))
  assert.equal(effectiveRecipe(mix).character, null)
  assert.equal(effectiveRecipe(mix).characterCostume, null)
  assert.equal(effectiveRecipe(mix).costume, recipe.costume)
  assert.equal(effectiveRecipe(mix).portrait, recipe.portrait)
  const switched = randomSlot(changed, 'costume', 'similar', { costumes: [dress, { ...dress, id: 'next' }] }, false)!
  assert.equal(switched.characterCostume?.id, 'next')
  assert.equal(switched.costume, recipe.costume)
  assert.equal(switched.character, card)
  assert.equal(switched.pose, pose)
})

test('the original outfit, explicit swap, materials and camera have matching reference numbers', () => {
  const prompt = buildRecipePrompt(recipe)
  assert.match(prompt, /角色设定卡：图1/)
  assert.match(prompt, /整套服装、鞋袜与配饰完全一致/)
  assert.match(prompt, /按照图2中人体模型/)
  assert.match(prompt, /穿着图1角色设定卡中的完整服装与配饰/)
  assert.doesNotMatch(prompt, /旧风衣|改穿下方|• 服装：|无脸展示|• 人物：/)
  const swap = buildRecipePrompt({
    ...changed, extraImages: [
      { id: 'hair', url: 'hair', name: '长发', materialType: 'hair', materialSubcategory: '发型' },
      { id: 'scene', url: 'scene', name: '客厅', materialType: 'scene' },
    ],
  }, 'realistic', [], { ...DEFAULT_API_CONFIG, cameraShot: 'full_body' })
  assert.match(swap, /改穿下方服装参考图/)
  assert.match(swap, /图2中展示的整套服装和配饰（参考名称：蓝色衬衫裙）/)
  assert.match(swap, /按照图3中人体模型/)
  assert.match(swap, /发型替换（高优先级 · 图4「长发」）/)
  assert.match(swap, /场景环境（高优先级 · 图5「客厅」）/)
  assert.match(swap, /镜头：全身构图/)
  assert.doesNotMatch(swap, /旧风衣|无脸展示|角色设定卡：[^\n]*发型/)
  assert.doesNotMatch(buildRecipePrompt(mix), /角色设定卡|蓝色衬衫裙/)
  assert.match(buildRecipePrompt(mix), /旧风衣/)
})

test('turnaround keeps the chosen pose in three full views without a conflicting camera or single-view layout', () => {
  const prompt = buildRecipePrompt(changed, 'concept_sheet', [], { ...DEFAULT_API_CONFIG, cameraShot: 'closeup' })
  assert.match(prompt, /图3只提供动作参考/)
  assert.match(prompt, /正面、侧面和背面/)
  assert.match(prompt, /穿着图2的服装/)
  assert.doesNotMatch(prompt, /单人图|特写镜头|按照图3中人体模型的动作和镜头角度/)
})

test('backup preserves catalog choices and excludes uploads, snapshots and comparisons contain only active references', async () => {
  const saved = restoreRecipe(recipeBackup(changed))
  assert.equal(saved.mode, 'character')
  assert.equal(saved.character, card)
  assert.equal(saved.characterCostume, dress)
  assert.equal(saved.costume, recipe.costume)
  const local = { ...recipe, character: uploaded.character, characterCostume: uploaded.costume }
  assert.equal(recipeBackup(local).character, null)
  assert.equal(recipeBackup(local).characterCostume, null)
  const snapshot = await snapshotGeneration(local, DEFAULT_API_CONFIG, 'test')
  assert.equal(snapshot.recipe.portrait, null)
  assert.equal(snapshot.recipe.character?.原图, uploaded.character.原图)
  assert.equal(snapshot.recipe.costume?.id, uploaded.costume.id)
  assert.ok(!JSON.stringify(snapshot).includes('旧风衣'))
  const history = { id: 'r', createdAt: 1, imageUrl: 'out', prompt: 'test', recipeSummary: '', provider: 'gpt' as const, model: 'test', snapshot }
  assert.deepEqual(comparisonReferences(history).map((ref) => ref.id), ['character', 'costume', 'pose'])
  assert.deepEqual(comparisonReferences({ ...history, snapshot: { ...snapshot, recipe } }).map((ref) => ref.id), ['character', 'pose'])
})

test('GPT image edits receive exactly the numbered references, including local card data and depth maps', async (t) => {
  const requests: string[][] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body))
    requests.push(body.images.map((image: { image_url: string }) => image.image_url))
    return Response.json({ data: [{ url: 'https://example.test/out.png' }] })
  })
  const config = structuredClone(DEFAULT_API_CONFIG)
  config.activeProvider = 'gpt'
  config.providers.gpt.apiKey = 'test'
  const generate = (input: RecipeState) => generateCharacterImage({ recipe: input, prompt: buildRecipePrompt(input), config })
  await generate(recipe)
  await generate({ ...changed, character: uploaded.character, pose: { ...pose, useDepth: true } })
  await generate(mix)
  await assert.rejects(generate({ ...recipe, character: null }), /选择或上传角色卡/)
  assert.equal(requests.length, 3)
  assert.deepEqual(requests[0], ['https://ai-pose-gallery.anhao.app/img/character/char_001.webp', 'https://ai-pose-gallery.pages.dev/img/standing.png'])
  assert.deepEqual(requests[1], [uploaded.character.原图, 'https://ai-costume-gallery.pages.dev/img/costume/dress.webp', 'https://ai-pose-depth-gallery.pages.dev/img/standing.png'])
  assert.equal(requests[2].length, 3)
  assert.match(requests[2][0], /portrait-gallery/)
  assert.match(requests[2][1], /old.webp/)
})

test('PixAI uses card then optional clothing then pose, and keeps the free combination three-slot requirement', () => {
  assert.deepEqual(pixAiSources(recipe), [card.原图, pose.原图])
  assert.deepEqual(pixAiSources(changed), [card.原图, dress.预览图, pose.原图])
  assert.deepEqual(pixAiSources(mix), [recipe.portrait!.原图, recipe.costume!.预览图, pose.原图])
  for (const ids of [['card', 'pose'], ['card', 'outfit', 'pose']]) {
    assert.deepEqual(pixAiPayload('test', DEFAULT_PIXAI_PARAMS, ids).contextImages, ids)
  }
  assert.throws(() => pixAiSources({ ...recipe, pose: null }), /角色卡模式/)
  assert.throws(() => pixAiSources({ ...mix, costume: null }), /三张/)
  assert.throws(() => pixAiPayload('test', DEFAULT_PIXAI_PARAMS, ['card']), /两张或三张/)
})

test('image limits count active references and reject unsupported materials without silently dropping the card', () => {
  const extraImages = [{ id: 'sc', name: 'scene', url: 'scene.webp', materialType: 'scene' }]
  const qwen = { ...DEFAULT_API_CONFIG, activeProvider: 'qwen' as const }
  assert.equal(usesBackgroundSheet({ ...recipe, extraImages }, qwen), false)
  assert.equal(usesBackgroundSheet({ ...changed, extraImages }, qwen), true)
  const doubao = structuredClone(DEFAULT_API_CONFIG)
  doubao.activeProvider = 'doubao'
  doubao.providers.doubao.model = 'doubao-seededit-3-0-i2i-250628'
  assert.equal(usesBackgroundSheet(recipe, doubao), true)
  assert.match(backgroundReferenceIssue({ ...recipe, extraImages }, { ...DEFAULT_API_CONFIG, activeProvider: 'pixai' })!, /角色卡模式/)
})

test('ComfyUI rejects conflicting or missing bindings before contacting the server', async () => {
  const config = structuredClone(DEFAULT_API_CONFIG)
  config.activeProvider = 'comfyui'
  const generate = (input: RecipeState) => generateCharacterImage({ recipe: input, prompt: 'test', config })
  await assert.rejects(generate(recipe), /双图姿态迁移/)
  config.comfyuiParams.costumeNodeId = 'none'
  await assert.rejects(generate(changed), /请为服装选择图像节点/)
  config.comfyuiParams.portraitNodeId = config.comfyuiParams.poseNodeId
  await assert.rejects(generate(recipe), /不能共用/)
})

test('stitched card, pose and custom workflow references follow the same order as the prompt', (t) => {
  const workflow = [
    { id: 'extra', name: 'detail', url: 'detail.png' },
    { id: 'sheet', name: 'design', role: 'character_sheet' as const, url: 'design.png' },
  ]
  const prompt = buildRecipePrompt(recipe, 'realistic', workflow)
  assert.match(prompt, /角色设定卡：图2/)
  assert.match(prompt, /按照图3中人体模型/)
  assert.match(prompt, /工作流参考：参考图4/)
  const images: string[] = []
  const labels: string[] = []
  const ctx = {
    drawImage() {}, fillRect() {},
    fillText(text: string) { if (text.startsWith('图')) labels.push(text) },
  }
  class TestImage {
    width = 1200
    height = 800
    onload?: () => void
    set src(url: string) { images.push(url); this.onload?.() }
  }
  Object.assign(globalThis, {
    Image: TestImage,
    document: { createElement: () => ({ getContext: () => ctx, toDataURL: () => 'preview' }) },
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, 'Image')
    Reflect.deleteProperty(globalThis, 'document')
  })
  return stitchRecipeCanvas(recipe, workflow).then(() => {
    assert.deepEqual(images, ['/design.png', '/' + card.原图, '/' + pose.原图, '/detail.png'])
    assert.deepEqual(labels, ['图1 · 角色设定参考', '图2 · 角色卡', '图3 · 姿势', '图4 · 工作流参考'])
  })
})
