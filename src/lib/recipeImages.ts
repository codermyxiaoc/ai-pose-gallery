import type { CharacterCardItem, CostumeItem, PortraitItem, PoseItem, RecipeState } from '@/types/gallery'

/** Only active references belong in prompts, uploads, and generation history. */
export function effectiveRecipe(recipe: RecipeState): RecipeState {
  if (recipe.mode === 'character') {
    return { ...recipe, portrait: null, costume: recipe.characterCostume ?? null }
  }
  return { ...recipe, character: null, characterCostume: null }
}

export function referenceImageUrl(src: string): string {
  return /^(data:|blob:|https?:\/\/|\/)/i.test(src) ? src : `/${src}`
}

export function poseThumbPath(pose: PoseItem, useDepth = Boolean(pose.useDepth)): string {
  const raw = pose.缩略图
  if (pose.source === 'upload' || !useDepth || /^(data:|blob:|https?:\/\/)/i.test(raw)) return raw
  const clean = raw.replace(/^\/+/, '')
  if (clean.startsWith('thumbs/depth/')) return raw
  if (clean.startsWith('thumbs/')) {
    return `thumbs/depth/${clean.slice('thumbs/'.length).replace(/\.(jpe?g|png)$/i, '.webp')}`
  }
  return raw
}

export function poseImagePath(pose: PoseItem, useDepth = Boolean(pose.useDepth)): string {
  const raw = pose.原图 || pose.缩略图
  if (pose.source === 'upload' || !useDepth || /^(data:|blob:|https?:\/\/)/i.test(raw)) return raw
  const clean = raw.replace(/^\/+/, '')
  if (clean.startsWith('img/depth/')) return raw
  if (clean.startsWith('img/')) {
    return `img/depth/${clean.slice('img/'.length).replace(/\.(png|jpe?g)$/i, '.webp')}`
  }
  return raw
}

export function uploadedReferences(name: string, url: string, width: number, height: number, bytes: number) {
  const base = { id: crypto.randomUUID(), source: 'upload' as const, 原图: url, 缩略图: url, 检索: name }
  const portrait: PortraitItem = {
    ...base, 分区: '上传', 发长: '', 发型名称: name, 标题: name,
    宽: width, 高: height, 字节数: bytes, 精选: false, 热门: false,
  }
  const costume: CostumeItem = {
    ...base, 分类: '上传', 服装名称: name, 标签: [], 关键词: '', 预览图: url,
  }
  const pose: PoseItem = {
    ...base, 体系: '上传', 姿势编号: '', 分类: '上传', 姿势名称: name, 角度: '',
  }
  const character: CharacterCardItem = {
    ...base, 姓名: name, 性别: '', 年龄: '', 身高: '', 画风: '自定义', 分类: '上传',
    发型: '', 标题: name, 标签: [], 穿搭摘要: '', 色卡: [], 宽: width, 高: height, 字节数: bytes,
  }
  return { portrait, costume, pose, character }
}

// Also used when loading cached catalogs and recipes saved before these categories were removed.
export function isAvailablePose(item: PoseItem): boolean {
  return item.source === 'upload' || item.体系 === '全身单人・标准系' ||
    (item.体系 === '上半身单人' && item.分类 === '可爱系')
}

export function isAvailableCostume(item: CostumeItem): boolean {
  return !item.敏感 && item.分类 !== '内衣・睡衣' && item.分类 !== '性感穿搭'
}

export function restoreRecipe(saved?: Partial<RecipeState> | null): RecipeState {
  return {
    ...(saved?.mode !== undefined && { mode: saved.mode === 'character' ? 'character' : 'mix' }),
    ...(saved?.character !== undefined && { character: saved.character }),
    ...(saved?.characterCostume !== undefined && {
      characterCostume: saved.characterCostume && isAvailableCostume(saved.characterCostume) ? saved.characterCostume : null,
    }),
    portrait: saved?.portrait ?? null,
    costume: saved?.costume && isAvailableCostume(saved.costume) ? saved.costume : null,
    pose: saved?.pose && isAvailablePose(saved.pose) ? saved.pose : null,
    ...(saved?.background !== undefined && { background: saved.background }),
    extraImages: Array.isArray(saved?.extraImages) ? saved.extraImages : [],
    workflowImages: saved?.workflowImages ?? {},
    workflowImagesIdentity: saved?.workflowImagesIdentity,
  }
}

export function recipeBackup(recipe: RecipeState): RecipeState {
  return {
    mode: recipe.mode,
    character: recipe.character?.source === 'upload' ? null : recipe.character,
    characterCostume: recipe.characterCostume?.source === 'upload' ? null : recipe.characterCostume,
    portrait: recipe.portrait?.source === 'upload' ? null : recipe.portrait,
    costume: recipe.costume?.source === 'upload' ? null : recipe.costume,
    pose: recipe.pose?.source === 'upload' ? null : recipe.pose,
    ...(recipe.background !== undefined && { background: recipe.background }),
    extraImages: [],
    workflowImages: {},
  }
}
