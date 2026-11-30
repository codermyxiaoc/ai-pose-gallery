import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isAvailableCostume, isAvailablePose, restoreRecipe, uploadedReferences } from '../src/lib/recipeImages'
import type { RecipeState } from '../src/types/gallery'

const uploaded = uploadedReferences('my reference', 'data:image/png;base64,AA==', 1, 1, 1)
const normalPose = { ...uploaded.pose, source: undefined, 体系: '全身单人・标准系', 分类: '坐姿' }
const normalCostume = { ...uploaded.costume, source: undefined, 分类: '春季穿搭' }

test('cached catalogs expose only the current pose and costume categories', () => {
  assert.ok(isAvailablePose(normalPose))
  assert.ok(isAvailablePose({ ...normalPose, 体系: '上半身单人', 分类: '可爱系' }))
  for (const [体系, 分类] of [
    ['全身单人・性感系', '站姿'], ['双人缠绵', '坐位'],
    ['上半身单人', '性感・大胆系'], ['上半身单人', '挤胸・强调事业线系'],
  ]) {
    assert.equal(isAvailablePose({ ...normalPose, 体系, 分类 }), false)
  }
  assert.ok(isAvailableCostume(normalCostume))
  for (const 分类 of ['内衣・睡衣', '性感穿搭']) {
    assert.equal(isAvailableCostume({ ...normalCostume, 分类 }), false)
  }
  assert.equal(isAvailableCostume({ ...normalCostume, source: 'charadb', 敏感: true }), false)
})

test('restoring an old recipe clears retired slots but retains uploads, normal slots and workflow images', () => {
  const extra = { id: 'drawing', name: 'sketch', url: 'data:image/png;base64,AA==' }
  const saved: RecipeState = {
    portrait: uploaded.portrait,
    costume: { ...normalCostume, 分类: '内衣・睡衣' },
    pose: { ...normalPose, useDepth: true, 体系: '双人缠绵' },
    workflowImagesIdentity: 'workflow', workflowImages: { '12': extra }, extraImages: [extra],
  }
  assert.deepEqual(restoreRecipe(saved), { ...saved, costume: null, pose: null })
  const ordinary = { ...saved, costume: normalCostume, pose: { ...normalPose, useDepth: true } }
  assert.deepEqual(restoreRecipe(ordinary), ordinary)
  const uploads = { ...saved, ...uploaded }
  assert.deepEqual(restoreRecipe(uploads), uploads)
})
