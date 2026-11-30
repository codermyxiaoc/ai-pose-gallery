import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comparisonReferences } from '../src/lib/comparisonReferences'
import { snapshotGeneration } from '../src/lib/generationSnapshot'
import { recipeBackup, restoreRecipe, uploadedReferences } from '../src/lib/recipeImages'
import { backgroundReferenceIssue, buildRecipePrompt, usesBackgroundSheet } from '../src/services/aiGenerator'
import { pixAiSources } from '../src/services/pixai'
import { DEFAULT_API_CONFIG } from '../src/store/studioConfig'

const background = {
  id: 'legacy-background',
  name: '旧场景参考',
  category: '场景',
  image: 'https://example.com/legacy-background.webp',
  prompt: '窗外有雨，屋内有暖光',
}
const recipe = { ...uploadedReferences('reference', 'data:image/png;base64,AA==', 1, 1, 1), background }

test('background selection and edited description survive restoration and historical comparison', async () => {
  assert.deepEqual(restoreRecipe(recipeBackup(recipe)).background, background)
  const prompt = buildRecipePrompt(recipe)
  assert.match(prompt, /背景：参考图4/)
  assert.ok(prompt.includes(background.prompt))
  const snapshot = await snapshotGeneration(recipe, DEFAULT_API_CONFIG, prompt)
  assert.deepEqual(snapshot.recipe.background, background)
  assert.deepEqual(comparisonReferences({
    id: 'test', createdAt: 0, provider: 'gpt', model: 'model', recipeSummary: '', prompt, imageUrl: 'result', snapshot,
  }).find((ref) => ref.id === 'background')?.url, background.image)
})

test('background delivery respects fixed slots and retains all sources on a limited-image model', () => {
  const pixai = { ...DEFAULT_API_CONFIG, activeProvider: 'pixai' as const }
  assert.match(backgroundReferenceIssue(recipe, pixai)!, /PixAI/)
  assert.throws(() => pixAiSources(recipe), /背景/)
  const comfy = { ...DEFAULT_API_CONFIG, activeProvider: 'comfyui' as const }
  assert.match(backgroundReferenceIssue(recipe, comfy)!, /拼图节点/)
  assert.equal(backgroundReferenceIssue(recipe, { ...comfy, comfyuiParams: {
    ...comfy.comfyuiParams, stitchedNodeId: 'sheet', workflowJson: JSON.stringify({ sheet: { class_type: 'LoadImage', inputs: { image: 'base.png' } } }),
  } }), null)
  const qwen = { ...DEFAULT_API_CONFIG, activeProvider: 'qwen' as const }
  assert.equal(usesBackgroundSheet(recipe, qwen), true)
  assert.match(buildRecipePrompt(recipe, 'realistic', [], qwen), /拼图内已标注/)
  assert.equal(usesBackgroundSheet({ ...recipe, background: null }, qwen), false)
  assert.equal(usesBackgroundSheet(recipe, { ...DEFAULT_API_CONFIG, activeProvider: 'gpt' }), false)
})
