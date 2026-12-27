import { generateWithPixAi, PIXAI_MODELS, type PixAiTaskHandle, type PreparedPixAiGeneration } from './pixai'
import type { ApiConfig, ExtraReferenceImage, ImageProviderId, RecipeState } from '@/types/gallery'
import { getGptInputFidelity } from '@/lib/gptImageCapabilities'
import { applyWorkflowOverrides, getWorkflowImages, validateReferenceCombinations, workflowIdentity, type ComfyObjectInfo } from '@/lib/comfyWorkflowParameters'
import { effectiveRecipe, poseImagePath, referenceImageUrl } from '@/lib/recipeImages'
import qwen2509ThreeImageWorkflow from '@/workflows/qwen_image_edit_2509_3img.api.json'

export interface ProviderModelOption {
  value: string
  label: string
}

export interface PreparedComfyGeneration {
  workflow: Record<string, unknown>
}

export const PROVIDER_META: Record<
  ImageProviderId,
  {
    id: ImageProviderId
    name: string
    shortName: string
    defaultBaseUrl: string
    docUrl: string
    models: ProviderModelOption[]
  }
> = {
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    shortName: 'Gemini',
    defaultBaseUrl: 'https://generativelanguage.googleapis.com',
    docUrl: 'https://ai.google.dev/gemini-api/docs/image-generation',
    models: [
      { value: 'gemini-3.1-flash-image-preview', label: 'gemini-3.1-flash-image-preview' },
      { value: 'gemini-3-pro-image-preview', label: 'gemini-3-pro-image-preview' },
      { value: 'gemini-2.5-flash-image', label: 'gemini-2.5-flash-image' },
      { value: 'gemini-2.5-flash-image-preview', label: 'gemini-2.5-flash-image-preview' },
      { value: 'custom', label: '自定义模型 ID' },
    ],
  },
  gpt: {
    id: 'gpt',
    name: 'OpenAI GPT Image',
    shortName: 'GPT',
    defaultBaseUrl: 'https://api.openai.com/v1',
    docUrl: 'https://platform.openai.com/docs/guides/image-generation',
    models: [
      { value: 'gpt-image-2.6-sunburst', label: 'gpt-image-2.6-sunburst' },
      { value: 'gpt-image-2.6-flare', label: 'gpt-image-2.6-flare' },
      { value: 'gpt-image-2.5', label: 'gpt-image-2.5' },
      { value: 'gpt-image-2.5-sunburst', label: 'gpt-image-2.5-sunburst' },
      { value: 'gpt-image-2.5-flare', label: 'gpt-image-2.5-flare' },
      { value: 'gpt-image-2', label: 'gpt-image-2' },
      { value: 'gpt-image-1.5', label: 'gpt-image-1.5' },
      { value: 'gpt-image-1', label: 'gpt-image-1' },
      { value: 'custom', label: '自定义模型 ID' },
    ],
  },
  qwen: {
    id: 'qwen',
    name: '阿里云百炼 Qwen',
    shortName: 'Qwen',
    defaultBaseUrl: 'https://dashscope.aliyuncs.com',
    docUrl: 'https://help.aliyun.com/zh/model-studio/qwen-image-edit-api',
    models: [
      { value: 'qwen-image-3.0-pro', label: 'qwen-image-3.0-pro' },
      { value: 'qwen-image-2.1-pro', label: 'qwen-image-2.1-pro' },
      { value: 'qwen-image-2.1-turbo', label: 'qwen-image-2.1-turbo' },
      { value: 'qwen-image-2.0-pro', label: 'qwen-image-2.0-pro' },
      { value: 'qwen-image-edit-plus', label: 'qwen-image-edit-plus' },
      { value: 'custom', label: '自定义模型 ID' },
    ],
  },
  doubao: {
    id: 'doubao',
    name: '字节火山方舟 Doubao',
    shortName: 'Doubao',
    defaultBaseUrl: 'https://ark.cn-beijing.volces.com',
    docUrl: 'https://www.volcengine.com/docs/82379/1541523',
    models: [
      { value: 'doubao-seedream-5-0', label: 'doubao-seedream-5-0' },
      { value: 'doubao-seedream-5-0-lite', label: 'doubao-seedream-5-0-lite' },
      { value: 'doubao-seedream-4-5-251128', label: 'doubao-seedream-4-5-251128' },
      { value: 'doubao-seedream-4-0-250828', label: 'doubao-seedream-4-0-250828' },
      { value: 'doubao-seededit-3-0-i2i-250628', label: 'doubao-seededit-3-0-i2i-250628' },
      { value: 'custom', label: '自定义模型 ID / Endpoint' },
    ],
  },
  pixai: {
    id: 'pixai', name: 'PixAI', shortName: 'PixAI',
    defaultBaseUrl: 'https://api.pixai.art',
    docUrl: 'https://platform.pixai.art/en/docs/api-v2/image/createImage',
    models: PIXAI_MODELS,
  },
  comfyui: {
    id: 'comfyui',
    name: '本地 ComfyUI',
    shortName: 'ComfyUI',
    // 本地开发时走 /comfy 同源代理；线上站点直连 ComfyUI Desktop 默认端口 8000
    defaultBaseUrl: defaultComfyBaseUrl(),
    docUrl: 'https://docs.comfy.org/essentials/comfyui_server',
    models: [
      { value: 'qwen_image_edit_2509', label: 'qwen_image_edit_2509（由工作流决定）' },
      { value: 'custom', label: '自定义名称（仅用于记录显示）' },
    ],
  },
}

export const STYLE_PRESETS: Record<string, { label: string; prompt: string }> = {
  none: {
    label: '无预设（跟随参考图）',
    prompt: '',
  },
  realistic: {
    label: '写实人像写真',
    prompt: '写实商业摄影级质感，85mm 人像镜头，自然柔和光影，真实肌肤纹理与织物细节，8k 高清画质。',
  },
  fashion: {
    label: '日韩杂志画报',
    prompt: '日韩时尚穿搭杂志画报风格，干净极简摄影棚背景，高级色调，突出人物颜值与服装剪裁。',
  },
  film: {
    label: '复古胶片写真',
    prompt: '35mm 富士胶片摄影质感，轻微胶片颗粒，柔和复古暖调，自然街拍光影与电影呼吸感。',
  },
  semi_real: {
    label: '2.5D 游戏原画立绘',
    prompt: '2.5D 半写实高精度游戏角色原画，唯美厚涂光影，精致五官与华丽布料金属质感。',
  },
  anime: {
    label: '日系二次元插画',
    prompt: '日系精致二次元插画风格，细腻赛璐璐与厚涂光影过渡，动漫角色立绘质感，色彩通透干净。',
  },
  cel_anime: {
    label: '新海诚感动画电影',
    prompt: '动画电影级画面质感，清澈高饱和光影，细腻体积光与发丝高光，干净唯美的动漫色彩。',
  },
  manga: {
    label: '日式黑白漫画网点',
    prompt: '日本黑白漫画原稿风格，利落精准的G笔线稿，细腻漫画网点纸阴影与层次对比。',
  },
  render3d: {
    label: '3D 次世代角色渲染',
    prompt: 'Unreal Engine 5 / Octane Render 次世代 3D 角色渲染，细腻次表面散射肌肤材质，电影级布光。',
  },
  chibi_box: {
    label: '3D 潮玩手办质感',
    prompt: '高品质 PVC 涂装完成品手办质感，柔和摄影棚柔光箱布光，精致材质高光与微距景深。',
  },
  cyberpunk: {
    label: '赛博朋克霓虹',
    prompt: '赛博朋克科幻视觉风格，雨夜霓虹冷暖双色轮廓光，未来感材质反光与电影级氛围。',
  },
  concept_sheet: {
    label: '角色设定集立绘（纯白底）',
    prompt: '标准角色设定集全身立绘，纯白干净无杂物背景，均匀漫反射布光，清晰展示全身服装结构与配饰细节。',
  },
  posewear_studio: {
    label: '影棚大片',
    prompt: '高端时尚影棚，柔和主光，浅灰无缝背景，杂志画册质感，人物与服装边缘清晰。',
  },
  posewear_street: {
    label: '城市街拍',
    prompt: '城市街拍抓拍，自然日光，浅景深，真实街头环境与轻微运动感。',
  },
  posewear_ecommerce: {
    label: '电商白底',
    prompt: '电商模特图，纯白背景，均匀布光，全身构图，服装细节清楚，商品目录质感。',
  },
  posewear_film: {
    label: '胶片氛围',
    prompt: '35mm 胶片摄影，暖色调，轻微颗粒，黄金时刻光线，自然电影氛围。',
  },
  posewear_anime: {
    label: '动漫插画',
    prompt: '高质量动漫插画，干净线稿，柔和赛璐璐上色，角色立绘质感。',
  },
}

// 合成台「风格」12 宫格快捷选项（与 STYLE_PRESETS 键保持兼容）
export const STUDIO_STYLE_GRID: { id: string; label: string }[] = [
  { id: 'realistic', label: '照片质感' },
  { id: 'posewear_studio', label: '影棚大片' },
  { id: 'posewear_street', label: '城市街拍' },
  { id: 'posewear_ecommerce', label: '电商白底' },
  { id: 'posewear_film', label: '胶片氛围' },
  { id: 'posewear_anime', label: '动漫插画' },
  { id: 'fashion', label: '杂志画报' },
  { id: 'semi_real', label: '游戏原画' },
  { id: 'concept_sheet', label: '角色三视图' },
  { id: 'manga', label: '黑白漫画' },
  { id: 'chibi_box', label: '3D 手办' },
  { id: 'cyberpunk', label: '霓虹夜色' },
]

export const QUICK_ASPECT_RATIOS: { id: NonNullable<ApiConfig['quickAspectRatio']>; label: string }[] = [
  { id: 'auto', label: '自动' },
  { id: '3:4', label: '3:4' },
  { id: '2:3', label: '2:3' },
  { id: '1:1', label: '1:1' },
  { id: '4:3', label: '4:3' },
  { id: '9:16', label: '9:16' },
  { id: '16:9', label: '16:9' },
]

export const CAMERA_SHOTS: { id: NonNullable<ApiConfig['cameraShot']>; label: string; prompt: string }[] = [
  { id: 'auto', label: '自动', prompt: '' },
  { id: 'full_body', label: '全身', prompt: '全身构图，人物从头到脚完整入画，保留鞋履与地面关系。' },
  { id: 'three_quarter', label: '七分身', prompt: '七分身构图（膝盖以上），兼顾服装穿搭层次与人物姿态。' },
  { id: 'half_body', label: '半身', prompt: '半身构图（腰部以上），突出人物神态、发型与上装细节。' },
  { id: 'closeup', label: '特写', prompt: '近景特写镜头（肩部以上），聚焦五官细节、妆容与眼神光。' },
  { id: 'low_angle', label: '仰拍', prompt: '低角度仰拍视角，拉长人物比例并增强画面气场与空间感。' },
  { id: 'high_angle', label: '俯拍', prompt: '高角度俯拍视角，构图灵动自然，富有画面纵深感。' },
  { id: 'back_view', label: '背面', prompt: '背面视角（背影），从人物正后方拍摄，完整展示人物最终发型的后部长度、层次与轮廓、服装背面剪裁及姿态轮廓。' },
]

// 按实际传入模型的图片顺序动态生成「图1 / 图2 / 图3...」明确指代，支持附加上传图片
// 用自然语言逐项描述（人物 / 服装 / 姿势），实测比堆砌要点更能让多图编辑模型还原服装、避免照搬人体模型线条
const PHOTO_STYLES = new Set(['realistic', 'fashion', 'film', 'posewear_studio', 'posewear_street', 'posewear_ecommerce', 'posewear_film'])

type HairSubcategory = '发型' | '刘海' | '发色' | '发饰' | '瞳色' | '瞳型'

function resolveHairSubcategory(extra: ExtraReferenceImage): HairSubcategory {
  if (
    extra.materialSubcategory === '发型' ||
    extra.materialSubcategory === '刘海' ||
    extra.materialSubcategory === '发色' ||
    extra.materialSubcategory === '发饰' ||
    extra.materialSubcategory === '瞳色' ||
    extra.materialSubcategory === '瞳型'
  ) {
    return extra.materialSubcategory
  }
  const idMatch = /^hair:H(\d+)$/.exec(extra.id)
  if (idMatch) {
    const n = Number(idMatch[1])
    if (n >= 37 && n <= 48) return '刘海'
    if (n >= 49 && n <= 68) return '发色'
    if (n >= 69 && n <= 84) return '发饰'
    if (n >= 95 && n <= 113) return '瞳色'
    if (n >= 114 && n <= 122) return '瞳型'
    return '发型'
  }
  const text = `${extra.name} ${extra.prompt || ''}`
  if (/刘海|中分|偏分/.test(text)) return '刘海'
  if (/瞳型|爱心瞳|星星瞳|竖瞳|猫眼|发光眼/.test(text)) return '瞳型'
  if (/瞳|眼/.test(text) && !/遮眼/.test(text)) return '瞳色'
  if (/发夹|发箍|发带|发饰|蝴蝶结|头纱|发簪|皇冠|王冠/.test(text)) return '发饰'
  if (/(黑|棕|金|银|白|粉|红|蓝|紫|绿|灰|橙|挑染|渐变)发/.test(text)) return '发色'
  return '发型'
}

function buildMaterialClause(extra: ExtraReferenceImage, imgIdx: number, portraitIdx: number): string {
  const portraitRef = portraitIdx ? `图${portraitIdx}` : '人像参考图'
  const detail = extra.prompt && extra.prompt !== extra.name ? `（参考特征：${extra.prompt}）` : ''
  const title = extra.name || '所选素材'

  if (extra.materialType === 'hair') {
    const sub = resolveHairSubcategory(extra)
    switch (sub) {
      case '发型':
        return `• 发型替换（高优先级 · 图${imgIdx}「${title}」）：必须将人物原有发型与发长完全替换为图${imgIdx}所示的「${title}」${detail}，严格还原图${imgIdx}的头发长度、层次、卷度与整体轮廓，彻底覆盖${portraitRef}原本的旧发型（绝不沿用${portraitRef}的旧发长）；无论正面、侧面还是背面视角，都必须完整呈现该发型的真实长度与垂落效果；仅迁移发型本身，不要复制图${imgIdx}的人物五官、二次元画风或服装。`
      case '刘海':
        return `• 刘海替换（高优先级 · 图${imgIdx}「${title}」）：将人物额前刘海替换为图${imgIdx}所示的「${title}」${detail}，覆盖${portraitRef}原有刘海形态，保持角色本人脸型五官与其余造型一致，不要复制图${imgIdx}的脸部或服装。`
      case '发色':
        return `• 发色替换（高优先级 · 图${imgIdx}「${title}」）：将人物整体头发颜色完全替换为图${imgIdx}所示的「${title}」${detail}，彻底覆盖${portraitRef}原有发色，保持发丝自然光泽与质感。`
      case '发饰':
        return `• 发饰佩戴（图${imgIdx}「${title}」）：为人物头发自然佩戴图${imgIdx}所示的「${title}」${detail}，准确还原发饰的造型、材质、配色与佩戴位置，与发型自然贴合。`
      case '瞳色':
        return `• 瞳色替换（图${imgIdx}「${title}」）：将人物瞳孔颜色替换为图${imgIdx}所示的「${title}」${detail}，保留角色原有眼型、眼神与身份特征。`
      case '瞳型':
        return `• 瞳型参考（图${imgIdx}「${title}」）：参考图${imgIdx}所示的「${title}」${detail}刻画人物眼部神采与瞳孔形态，保留角色本人的面部身份。`
    }
  }

  switch (extra.materialType) {
    case 'expr':
      return `• 表情替换（高优先级 · 图${imgIdx}「${title}」）：必须将人物面部表情替换为图${imgIdx}所示的「${title}」${detail}，精准迁移眉眼弯度、眼神焦点、嘴型与情绪张力，覆盖${portraitRef}原本的默认表情，同时严格保持角色本人的五官与身份一致。`
    case 'scene':
      return `• 场景环境（高优先级 · 图${imgIdx}「${title}」）：将人物自然置入图${imgIdx}所示的「${title}」${detail}空间环境中，严格匹配场景透视、背景陈设、景深与地面接触阴影；画面背景完全以图${imgIdx}为准，覆盖风格中的默认纯色或影棚背景。`
    case 'light':
      return `• 光影氛围（高优先级 · 图${imgIdx}「${title}」）：严格采用图${imgIdx}所示的「${title}」${detail}布光方案，还原主光源方向、色温冷暖对比、轮廓高光与阴影落点，统一作用于人物肌肤、发丝、服装与背景环境。`
    case 'prop':
      return `• 道具融合（图${imgIdx}「${title}」）：让人物自然手持或搭配使用图${imgIdx}所示的「${title}」${detail}，准确还原物件的形状、材质与真实比例，手部握持姿势和接触阴影自然协调。`
    case 'furn':
      return `• 家具陈设（图${imgIdx}「${title}」）：将图${imgIdx}所示的「${title}」${detail}按真实比例置入画面并与人物姿势自然互动（坐靠、倚扶或置于身旁），匹配空间透视与接地阴影。`
    default:
      return `• 附加参考：融合图${imgIdx}（${extra.name || '补充元素'}）中的元素、配饰、背景或光影细节。${extra.prompt ? `参考描述：${extra.prompt}` : ''}`
  }
}

export function usesBackgroundSheet(input: RecipeState, config: ApiConfig): boolean {
  const recipe = effectiveRecipe(input)
  const hasMaterials = Boolean(recipe.background || recipe.extraImages?.some((extra) => extra.materialType))
  if (!hasMaterials && !recipe.character) return false
  const provider = config.activeProvider
  if (provider === 'comfyui') return hasMaterials
  if (provider === 'pixai') return false
  const total = [recipe.character, recipe.portrait, recipe.costume, recipe.pose, recipe.background].filter(Boolean).length
    + (recipe.extraImages?.length || 0) + Number(config.sendStitchedSheet)
  const endpoint = config.providers[provider]
  const model = endpoint.model === 'custom' ? endpoint.customModel : endpoint.model
  if (provider === 'doubao' && model.includes('seededit-3')) return total > 1
  if (provider === 'qwen' || (provider === 'gemini' && model.includes('2.5-flash'))) return total > 3
  return total > 6
}

export function backgroundReferenceIssue(recipe: RecipeState, config: ApiConfig): string | null {
  const hasMaterials = recipe.extraImages?.some((extra) => extra.materialType)
  if (!recipe.background && !hasMaterials) return null
  if (config.activeProvider === 'pixai' && recipe.mode === 'character') {
    return 'PixAI 角色卡模式只接收角色卡、可选换装和姿势。请移除背景及其他素材，或切换生成服务。'
  }
  if (config.activeProvider === 'pixai') return hasMaterials
    ? 'PixAI 仅接收人像、服装和姿势。请移除其他素材或切换生成服务。'
    : 'PixAI 仅接收人像、服装和姿势。请移除背景，或切换生成服务。'
  if (config.activeProvider === 'comfyui') {
    const cp = config.comfyuiParams
    if (!parseComfyWorkflowNodes(cp.workflowJson).imageNodes.some((node) => node.id === cp.stitchedNodeId) ||
        [cp.portraitNodeId, cp.costumeNodeId, cp.poseNodeId].includes(cp.stitchedNodeId)) {
      return hasMaterials ? '请为其他素材绑定独立的参考拼图节点，或切换生成服务。' : '请为背景绑定独立的参考拼图节点，或切换生成服务。'
    }
  }
  return null
}

export function buildRecipePrompt(input: RecipeState, stylePreset = 'realistic', workflowImages: ExtraReferenceImage[] = [], config?: ApiConfig): string {
  const recipe = effectiveRecipe(input)
  if (recipe.mode === 'character' && !recipe.character) return '请先选择或上传角色卡。'
  const styleInfo = STYLE_PRESETS[stylePreset] ?? STYLE_PRESETS.realistic
  const isPhoto = PHOTO_STYLES.has(stylePreset)
  const turnaround = stylePreset === 'concept_sheet'
  const faceless = !recipe.character && !recipe.portrait && !workflowImages.some((image) => image.role === 'character_sheet') && Boolean(recipe.costume && recipe.pose)
  const clauses: string[] = []
  let idx = 1
  let portraitIdx = 0
  let costumeIdx = 0

  // 预扫描附加素材，自动检测是否需要覆盖人像原有发型 / 刘海 / 发色 / 表情或风格默认背景 / 光影，避免提示词冲突
  const extras = recipe.extraImages || []
  const extraStartIdx =
    1 +
    workflowImages.filter((image) => image.role === 'character_sheet').length +
    Number(Boolean(recipe.character)) +
    Number(Boolean(recipe.portrait)) +
    Number(Boolean(recipe.costume)) +
    Number(Boolean(recipe.pose)) +
    Number(Boolean(recipe.background)) +
    workflowImages.filter((image) => image.role !== 'character_sheet').length
  const hairStyleIdxs: number[] = []
  const bangsIdxs: number[] = []
  const hairColorIdxs: number[] = []
  const exprIdxs: number[] = []
  const sceneIdxs: number[] = []
  const lightIdxs: number[] = []
  extras.forEach((extra, offset) => {
    const imgNo = extraStartIdx + offset
    if (extra.materialType === 'hair') {
      const sub = resolveHairSubcategory(extra)
      if (sub === '发型') hairStyleIdxs.push(imgNo)
      else if (sub === '刘海') bangsIdxs.push(imgNo)
      else if (sub === '发色') hairColorIdxs.push(imgNo)
    } else if (extra.materialType === 'expr') {
      exprIdxs.push(imgNo)
    } else if (extra.materialType === 'scene') {
      sceneIdxs.push(imgNo)
    } else if (extra.materialType === 'light') {
      lightIdxs.push(imgNo)
    }
  })
  const overridesHairStyle = hairStyleIdxs.length > 0
  const overridesBangs = bangsIdxs.length > 0
  const overridesHairColor = hairColorIdxs.length > 0
  const overridesExpr = exprIdxs.length > 0
  const overridesScene = Boolean(recipe.background) || sceneIdxs.length > 0
  const overridesLight = lightIdxs.length > 0

  workflowImages.filter((image) => image.role === 'character_sheet').forEach(() => {
    clauses.push(recipe.character
      ? `• 工作流角色设定参考：图${idx}只用于补充细节，角色身份与穿搭以下方角色设定卡和换装要求为准。`
      : '• 角色设定参考：提供的设定集展示同一角色的多个视角与细节，不是多个不同人物。保持角色的脸型、五官、发型、发色、肤色及服装配饰一致；只把它作为角色参考，成品布局遵循当前工作流的输出设置。')
    idx++
  })

  if (recipe.character) {
    portraitIdx = idx
    const card = recipe.character
    // Catalog titles describe the original outfit and can conflict with a swap.
    const name = card.source === 'upload' ? '' : `（${recipe.costume ? card.姓名 : `${card.姓名} · ${card.标题}`}）`
    const keep = ['脸型', '五官', '肤色', '身材比例']
    if (!overridesHairStyle) keep.push(overridesBangs ? '发型轮廓（不含刘海）' : '发型')
    if (!overridesHairColor) keep.push('发色')
    const outfit = recipe.costume
      ? '服装改穿下方服装参考图中的整套穿搭。'
      : '保持整套服装、鞋袜与配饰完全一致。'
    const layout = turnaround ? '按目标三视图版式重新排列。' : '仅生成一张完整的单人图。'
    clauses.push(`• 角色设定卡：图${idx}${name}中的不同视角与细节均属于同一位角色。严格保持其${keep.join('、')}一致。${outfit}不要复制角色卡的网格排版、边框、色卡、拆解图或文字标签。${layout}`)
    idx++
  }
  if (recipe.portrait) {
    portraitIdx = idx
    const hairDesc =
      recipe.portrait.发型名称 && recipe.portrait.发型名称 !== '标准基础款'
        ? recipe.portrait.标题
        : recipe.portrait.发长
    const skin = `人物的肤色必须与图${idx}人物一致，所有裸露皮肤（包括服装镂空处露出的皮肤）必须与脸部肤色统一，统一后的肤色与质感按风格要求呈现。`
    const outfit = recipe.costume ? '' : `保留图${idx}人物原有可见服装与配饰，不复制姿势参考图的服装或白模外观。`
    const overrideHints: string[] = []
    let identityKeep = ''
    if (overridesHairStyle && overridesHairColor) {
      identityKeep = '仅保持其脸型和五官身份一致'
      overrideHints.push(`不要沿用图${idx}原有的发型、发长和发色，发型以图${hairStyleIdxs.join('、图')}为准，发色以图${hairColorIdxs.join('、图')}为准`)
    } else if (overridesHairStyle) {
      identityKeep = '保持其脸型、五官身份和发色一致'
      overrideHints.push(`不要保留图${idx}原有的发型与发长，必须完全替换为图${hairStyleIdxs.join('、图')}所示发型`)
    } else if (overridesHairColor) {
      identityKeep =
        recipe.portrait.source === 'upload'
          ? '保持其脸型、五官和发型轮廓一致'
          : `保持其脸型、五官和发型轮廓（${hairDesc}）一致`
      overrideHints.push(`不要沿用图${idx}原有发色，发色必须改为图${hairColorIdxs.join('、图')}所示发色`)
    } else {
      identityKeep =
        recipe.portrait.source === 'upload'
          ? '保持其脸型、五官、发型和发色一致'
          : `保持其脸型、五官、发型（${hairDesc}）和发色一致`
    }
    if (overridesBangs && !overridesHairStyle) {
      overrideHints.push(`额前刘海替换为图${bangsIdxs.join('、图')}所示造型`)
    }
    if (overridesExpr) {
      overrideHints.push(`面部表情替换为图${exprIdxs.join('、图')}所示神态，不要照搬图${idx}原有表情`)
    }
    const overrideSuffix = overrideHints.length ? `（${overrideHints.join('；')}）` : ''
    clauses.push(`• 人物：图${idx}中的人物，${identityKeep}${overrideSuffix}。${skin}${outfit}`)
    idx++
  }
  if (recipe.costume) {
    costumeIdx = idx
    clauses.push(
      recipe.costume.source === 'upload'
        ? `• 服装：让人物穿上图${idx}中展示的整套服装和配饰，每件单品的颜色、款式、面料与配饰都以图${idx}为准。`
        : `• 服装：让人物穿上图${idx}中展示的整套服装和配饰（参考名称：${recipe.costume.服装名称}），每件单品的颜色、款式、面料与配饰都以图${idx}为准，名称仅作辅助说明。`
    )
    idx++
  }
  if (recipe.pose) {
    const wear = costumeIdx ? `，穿着图${costumeIdx}的服装`
      : recipe.character ? `，穿着图${portraitIdx}角色设定卡中的完整服装与配饰` : ''
    const body = isPhoto
      ? `最终画面中的人物是真人，皮肤真实自然${wear}`
      : `人物的肤色与质感按风格要求呈现${wear}`
    clauses.push(
      turnaround
        ? `• 姿势：图${idx}只提供动作参考，保持同一姿势分别展示正面、侧面和背面${wear}。忽略参考图的镜头角度、人物外观和服装。`
        : recipe.pose.source === 'upload'
          ? `• 姿势：按照图${idx}中的人物动作和镜头角度摆姿势；仅参考姿势与构图，不复制图${idx}人物的外观与服装，${body}。`
          : `• 姿势：按照图${idx}中人体模型的动作和镜头角度摆姿势（${recipe.pose.姿势名称}，${recipe.pose.角度}）；图${idx}只是动作示意，${body}。`
    )
    idx++
  }
  if (faceless) {
    clauses.push('• 无脸展示：生成一位穿着参考服装的成年展示人物，脸部保持无五官的自然肤色表面，不添加眼睛、鼻子、嘴巴或具体人物身份；全身裸露皮肤的颜色统一，不照搬服装图或姿势图的灰白人台材质。')
  }
  if (recipe.background) {
    clauses.push(`• 背景：参考${config?.activeProvider === 'comfyui' ? '拼图中标注「背景」的画面' : `图${idx}`}的场景、空间和光照。场景以此参考为准。${recipe.background.prompt}`)
    idx++
  }
  for (const reference of workflowImages.filter((image) => image.role !== 'character_sheet')) {
    clauses.push(`• 工作流参考：参考图${idx}（${reference.name || '补充参考'}）中的相关元素，具体用途以工作流要求为准。`)
    idx++
  }
  for (const extra of extras) {
    clauses.push(buildMaterialClause(extra, idx, portraitIdx))
    idx++
  }

  const shotInfo = turnaround ? undefined : CAMERA_SHOTS.find((item) => item.id === config?.cameraShot)
  const ratioValue = config?.quickAspectRatio && config.quickAspectRatio !== 'auto' ? config.quickAspectRatio : ''

  if (clauses.length === 0) {
    const emptyLines = ['请先选择人像/服装/姿势或上传附加参考图。']
    if (styleInfo.prompt) emptyLines.push(`• 风格：${styleInfo.prompt}`)
    if (shotInfo?.prompt) emptyLines.push(`• 镜头：${shotInfo.prompt}`)
    if (ratioValue) emptyLines.push(`• 画幅：${ratioValue} 构图比例。`)
    return emptyLines.join('\n')
  }

  const target = turnaround ? '角色三视图' : faceless ? '人物穿搭展示图' : isPhoto ? '真实人物照片' : '人物图像'
  const lines = [
    `请根据${workflowImages.some((image) => image.role === 'character_sheet') ? '提供的角色设定参考' : `提供的 ${idx - 1} 张参考图`}，生成一张完整的${target}：`,
    ...clauses,
  ]
  if (turnaround) {
    lines.push('• 版式：同一位角色、同一套造型，从左到右依次为正面、侧面和背面。三幅均为等比例全身正交视图，头顶与脚底对齐，画面不裁切。')
  }
  if (config && usesBackgroundSheet(recipe, config)) {
    lines.unshift(turnaround ? '参考拼图内已标注图号和用途，请按下述版式重绘三视图。' : '参考拼图内已标注图号和用途，请按各栏内容合成一个连续场景。')
  }
  if (styleInfo.prompt) {
    const styleOverrides: string[] = []
    if (overridesScene) {
      styleOverrides.push(`背景环境严格以指定场景参考图${sceneIdxs.length ? `（图${sceneIdxs.join('、图')}）` : ''}为准，不使用纯白或默认影棚背景`)
    }
    if (overridesLight) {
      styleOverrides.push(`布光方向与氛围严格以图${lightIdxs.join('、图')}为准`)
    }
    const styleNote = styleOverrides.length ? ` 注意：${styleOverrides.join('；')}。` : ''
    lines.push(`• 风格：${styleInfo.prompt} ${faceless ? '人物比例协调，手部自然，脸部无五官，光影统一。' : '人物比例协调，手部与五官自然，光影统一。'}${styleNote}`)
  }
  if (shotInfo?.prompt) {
    lines.push(`• 镜头：${shotInfo.prompt}`)
  }
  if (ratioValue) {
    lines.push(`• 画幅：${ratioValue} 构图比例。`)
  }
  lines.push('画面中没有任何文字、标志或水印。')
  return lines.join('\n')
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取文件失败'))
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxSide = 1024
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const c = document.createElement('canvas')
        c.width = Math.round(img.width * scale)
        c.height = Math.round(img.height * scale)
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
        resolve(c.toDataURL('image/png'))
      }
      img.onerror = () => reject(new Error('解析图片失败'))
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  })
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error(`加载图片失败: ${src}`))
    img.src = referenceImageUrl(src)
  })
}

export async function stitchRecipeCanvas(input: RecipeState, workflowImages: ExtraReferenceImage[] = []): Promise<string> {
  const recipe = effectiveRecipe(input)
  const list: Array<{ tag: string; sub: string; src: string }> = []
  let idx = 1

  for (const image of workflowImages.filter((item) => item.role === 'character_sheet')) {
    list.push({ tag: `图${idx++} · 角色设定参考`, sub: image.name, src: image.url })
  }
  const cardIndex = recipe.character ? list.length : -1
  if (recipe.character) {
    list.push({
      tag: `图${idx++} · 角色卡`,
      sub: recipe.character.source === 'upload' || recipe.costume ? recipe.character.姓名 : `${recipe.character.姓名} · ${recipe.character.标题}`,
      src: recipe.character.原图 || recipe.character.缩略图,
    })
  }
  if (recipe.portrait) {
    list.push({
      tag: `图${idx++} · 人像`,
      sub: recipe.portrait.标题,
      src: recipe.portrait.原图 || recipe.portrait.缩略图,
    })
  }
  if (recipe.costume) {
    list.push({
      tag: `图${idx++} · 服装`,
      sub: `${recipe.costume.分类} · ${recipe.costume.服装名称}`,
      src: recipe.costume.预览图 || recipe.costume.原图 || recipe.costume.缩略图,
    })
  }
  if (recipe.pose) {
    list.push({
      tag: `图${idx++} · 姿势`,
      sub: `${recipe.pose.姿势名称}（${recipe.pose.角度}${recipe.pose.useDepth ? ' · 深度图' : ''}）`,
      src: poseImagePath(recipe.pose),
    })
  }
  if (recipe.background) {
    list.push({ tag: `图${idx++} · 背景`, sub: recipe.background.name, src: recipe.background.image })
  }
  for (const image of workflowImages.filter((item) => item.role !== 'character_sheet')) {
    list.push({ tag: `图${idx++} · 工作流参考`, sub: image.name, src: image.url })
  }
  for (const extra of recipe.extraImages || []) {
    list.push({
      tag: `图${idx++} · 附加`,
      sub: extra.name || '自定义参考图',
      src: extra.url,
    })
  }

  if (!list.length) {
    throw new Error('请至少选择或上传 1 张参考图')
  }

  const imgs = await Promise.all(list.map((x) => loadImage(x.src)))
  const cellW = 480
  const cardH = 640
  const pad = 20
  const headH = 62
  const canvas = document.createElement('canvas')
  // A landscape card spans two cells. Leave the other slots at portrait width.
  const wide = cardIndex >= 0 && imgs[cardIndex].width > imgs[cardIndex].height
  const cells = list.length + Number(wide)
  const columns = recipe.background || recipe.extraImages?.length || workflowImages.length ? Math.ceil(Math.sqrt(cells)) : cells
  const wrap = wide && cardIndex % columns === columns - 1
  const rows = Math.ceil((cells + Number(wrap)) / columns)
  canvas.width = columns * cellW + (columns + 1) * pad
  canvas.height = rows * (cardH + headH + pad) + pad
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#111318'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  imgs.forEach((img, i) => {
    const cell = i + Number(wide && i > cardIndex) + Number(wrap && i >= cardIndex)
    const cardW = wide && i === cardIndex ? cellW * 2 + pad : cellW
    const x = pad + (cell % columns) * (cellW + pad)
    const y = pad + Math.floor(cell / columns) * (cardH + headH + pad)
    ctx.fillStyle = '#1e222b'
    ctx.fillRect(x, y, cardW, cardH + headH)
    ctx.fillStyle = '#f4f5f7'
    ctx.fillRect(x, y + headH, cardW, cardH)

    const scale = Math.min(cardW / img.width, cardH / img.height)
    const dw = img.width * scale
    const dh = img.height * scale
    ctx.drawImage(img, x + (cardW - dw) / 2, y + headH + (cardH - dh) / 2, dw, dh)

    ctx.fillStyle = '#a1a1aa'
    ctx.font = '600 12px Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif'
    ctx.fillText(list[i].tag, x + 14, y + 23)

    ctx.fillStyle = '#ffffff'
    ctx.font = '700 15px Inter, -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif'
    ctx.fillText(list[i].sub.slice(0, 26), x + 14, y + 46)
  })

  return canvas.toDataURL('image/jpeg', 0.92)
}

// 将本地相对路径自动解析为公网可访问的 HTTPS URL
// - 若当前站点已部署在公网 HTTPS 域名，优先使用当前站点 URL
// - 若在 localhost 本地开发，自动映射为对应图库的公网源站 URL
export function toPublicHttpsUrl(src: string): string {
  if (/^https?:\/\//i.test(src) || src.startsWith('data:')) return src
  const clean = src.replace(/^\/+/, '')

  if (
    typeof window !== 'undefined' &&
    window.location.protocol === 'https:' &&
    !['localhost', '127.0.0.1'].includes(window.location.hostname)
  ) {
    return `${window.location.origin}/${clean}`
  }

  if (clean.startsWith('img/character/') || clean.startsWith('thumbs/character/')) {
    return `https://ai-pose-gallery.anhao.app/${clean}`
  }
  if (clean.startsWith('img/portrait/')) {
    const filename = clean.slice('img/portrait/'.length).replace(/\.webp$/i, '.png')
    return `https://ai-portrait-gallery.pages.dev/img/${filename}`
  }
  if (clean.startsWith('thumbs/portrait/')) {
    return `https://ai-portrait-gallery.pages.dev/thumbs/${clean.slice('thumbs/portrait/'.length)}`
  }
  if (clean.startsWith('img/costume/') || clean.startsWith('thumbs/costume/')) {
    return `https://ai-costume-gallery.pages.dev/${clean}`
  }
  if (clean.startsWith('img/depth/')) {
    const filename = clean.slice('img/depth/'.length).replace(/\.webp$/i, '.png')
    return `https://ai-pose-depth-gallery.pages.dev/img/${filename}`
  }
  if (clean.startsWith('thumbs/depth/')) {
    const filename = clean.slice('thumbs/depth/'.length).replace(/\.webp$/i, '.jpg')
    return `https://ai-pose-depth-gallery.pages.dev/thumbs/${filename}`
  }
  return `https://ai-pose-gallery.pages.dev/${clean}`
}

export async function srcToPngDataUrl(src: string): Promise<string> {
  if (src.startsWith('data:image/')) return src
  const img = await loadImage(src)
  const maxSide = /^\/?img\/character\//.test(src) ? 1536 : 1024
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * scale)
  c.height = Math.round(img.height * scale)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  return c.toDataURL('image/png')
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [head, b64] = dataUrl.split(',')
  const mime = head.match(/:(.*?);/)?.[1] || 'image/png'
  const bin = atob(b64)
  const arr = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i)
  return new Blob([arr], { type: mime })
}

export async function smartFetch(
  targetUrl: string,
  init: RequestInit,
  useProxy: boolean
): Promise<Response> {
  if (!useProxy) {
    return fetch(targetUrl, init)
  }
  const headers = new Headers(init.headers)
  headers.set('x-target-url', targetUrl)
  return fetch('/api/proxy', {
    method: init.method || 'POST',
    headers,
    body: init.body,
  })
}

export function extractUniversalImage(json: any): string | null {
  // 1. OpenAI / Doubao Seedream standard: data[0].b64_json or data[0].url
  if (json?.data?.[0]?.b64_json) return `data:image/png;base64,${json.data[0].b64_json}`
  if (json?.data?.[0]?.url) return json.data[0].url

  // 2. OpenAI Responses API output[].result
  if (Array.isArray(json?.output)) {
    for (const item of json.output) {
      if (item?.type === 'image_generation_call' && item?.result) {
        return `data:image/png;base64,${item.result}`
      }
    }
  }

  // 3. Alibaba DashScope Qwen-Image: output.choices[0].message.content[].image or output.results[0].url
  const dashContent = json?.output?.choices?.[0]?.message?.content
  if (Array.isArray(dashContent)) {
    for (const part of dashContent) {
      if (part?.image) return part.image
    }
  }
  if (json?.output?.results?.[0]?.url) return json.output.results[0].url

  // 4. Google Gemini generateContent: candidates[0].content.parts[].inlineData
  const parts = json?.candidates?.[0]?.content?.parts || []
  for (const p of parts) {
    if (p.inlineData?.data) return `data:${p.inlineData.mimeType || 'image/png'};base64,${p.inlineData.data}`
    if (p.inline_data?.data) return `data:${p.inline_data.mime_type || 'image/png'};base64,${p.inline_data.data}`
  }

  // 5. OpenAI Chat Completions multimodal / markdown image
  const msg = json?.choices?.[0]?.message
  if (Array.isArray(msg?.images) && msg.images[0]?.image_url?.url) return msg.images[0].image_url.url
  if (Array.isArray(msg?.content)) {
    for (const part of msg.content) {
      if (part.type === 'image_url' && part.image_url?.url) return part.image_url.url
      if (part.inlineData?.data) return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`
    }
  }
  const text = typeof msg?.content === 'string' ? msg.content : ''
  const mdMatch = text.match(/!\[.*?\]\((data:image\/[^)]+|https?:\/\/[^\s)]+)\)/)
  if (mdMatch) return mdMatch[1]
  const urlMatch = text.match(/(https?:\/\/[^\s"'<>]+\.(?:png|jpg|jpeg|webp)[^\s"'<>]*)/i)
  if (urlMatch) return urlMatch[1]

  return null
}

// ============================================================================
// 本地 ComfyUI API 工作流模板与节点解析工具
// ============================================================================

type ComfyNode = { class_type: string; inputs: Record<string, any>; _meta?: { title?: string; studio?: { imageRole?: string } } }
type ComfyWorkflow = Record<string, ComfyNode>

export type ComfyPresetId = 'qwen2509_3img' | 'qwen2509_2img' | 'qwen21_3img' | 'qwen21_2img'

export interface ComfyNodeMappings {
  promptNodeId: string
  portraitNodeId: string
  costumeNodeId: string
  poseNodeId: string
  stitchedNodeId: string
}

/** 本地开发 / 本地预览时使用的同源代理前缀（见 vite.config.ts），可绕开 ComfyUI 的 CORS 白名单限制 */
export const COMFY_DEV_PROXY = '/comfy'

export function isLocalDevHost(): boolean {
  return (
    typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
  )
}

/** ComfyUI Desktop 默认端口 8000；便携版 / 源码版默认 8188 */
// 注意：PROVIDER_META 在模块初始化时就会调用本函数，这里不能引用后面定义的 const
export function defaultComfyBaseUrl(): string {
  return isLocalDevHost() ? '/comfy' : 'http://127.0.0.1:8000'
}

export function comfyCandidateUrls(current = ''): string[] {
  const list = [
    current.trim(),
    isLocalDevHost() ? defaultComfyBaseUrl() : '',
    'http://127.0.0.1:8000',
    'http://127.0.0.1:8188',
  ]
    .map((x) => x.replace(/\/+$/, ''))
    .filter(Boolean)
  return Array.from(new Set(list))
}

function cloneWorkflow<T>(wf: T): T {
  return JSON.parse(JSON.stringify(wf))
}

// 双图版：图1 = 人物（含服装），图2 = 姿势（姿势图只送入视觉语言编码器，不作为像素参考）
function buildQwen2509TwoImage(): ComfyWorkflow {
  const wf = cloneWorkflow(qwen2509ThreeImageWorkflow) as ComfyWorkflow
  for (const id of ['2', '22', '23', '25', '27']) delete wf[id]
  wf['1']._meta = { title: '图1：人物/服装参考 (Person)' }
  wf['3']._meta = { title: '图2：姿势参考 (Pose)' }
  for (const id of ['12', '13']) {
    wf[id].inputs.image2 = ['3', 0]
    delete wf[id].inputs.image3
  }
  wf['14'].inputs.positive = ['24', 0]
  wf['14'].inputs.negative = ['26', 0]
  return wf
}

// 旧版 Qwen-Image 2.1 预设（需要另行安装 2.1 模型；默认已改用本机可用的 Edit 2509）
function buildQwen21Workflow(threeImages: boolean): ComfyWorkflow {
  const wf: ComfyWorkflow = {
    '1': {
      inputs: { image: 'portrait_ref.png' },
      class_type: 'LoadImage',
      _meta: { title: threeImages ? '图1：人像参考 (Portrait)' : '图2：人物/服装参考图 (Person)' },
    },
    '4': {
      inputs: { unet_name: 'image2image/qwen_image_2.1_bf16.safetensors', weight_dtype: 'default' },
      class_type: 'UNETLoader',
      _meta: { title: '加载 Qwen Image 2.1 基础模型' },
    },
    '5': {
      inputs: {
        model: ['4', 0],
        lora_name: 'qwen2.1/动作编辑VNCCS_QI2_PoseStudioV2_3294845.safetensors',
        strength_model: 1.0,
      },
      class_type: 'LoraLoaderModelOnly',
      _meta: { title: '加载姿态编辑 LoRA 适配器 (Qwen 2.1 专用)' },
    },
    '6': {
      inputs: { device: 'auto', dtype: 'default', model: ['5', 0] },
      class_type: 'QwenImage21Cache',
      _meta: { title: 'Qwen Image 2.1 条件缓存' },
    },
    '7': {
      inputs: { clip_name: 'text_encoders/qwen3vl_8b_bf16.safetensors', type: 'qwen_image', device: 'default' },
      class_type: 'CLIPLoader',
      _meta: { title: '加载 Qwen3-VL 8B 编码器' },
    },
    '8': {
      inputs: { vae_name: 'vae/qwen_image_2.1_vae_bf16.safetensors' },
      class_type: 'VAELoader',
      _meta: { title: '加载 Qwen Image 2.1 VAE' },
    },
    '9': {
      inputs: {
        prompt: '',
        negative_prompt: '',
        resolution: 1024,
        clip: ['7', 0],
        vae: ['8', 0],
      },
      class_type: 'TextEncodeQwenImage21',
      _meta: { title: '正向提示词与多图编码 (Qwen 2.1)' },
    },
    '10': {
      inputs: {
        seed: 20261031,
        steps: 25,
        cfg: 1.0,
        sampler_name: 'euler',
        scheduler: 'simple',
        denoise: 1.0,
        model: ['6', 0],
        positive: ['9', 0],
        negative: ['9', 1],
        latent_image: ['9', 2],
      },
      class_type: 'KSampler',
      _meta: { title: 'KSampler 采样器' },
    },
    '11': {
      inputs: { samples: ['10', 0], vae: ['8', 0] },
      class_type: 'VAEDecode',
      _meta: { title: 'VAE 解码' },
    },
    '12': {
      inputs: { filename_prefix: 'pose_studio/result', images: ['11', 0] },
      class_type: 'SaveImage',
      _meta: { title: '保存生成结果' },
    },
  }
  if (threeImages) {
    wf['2'] = { inputs: { image: 'costume_ref.png' }, class_type: 'LoadImage', _meta: { title: '图2：服装参考 (Costume)' } }
    wf['3'] = { inputs: { image: 'pose_ref.png' }, class_type: 'LoadImage', _meta: { title: '图3：姿势参考 (Pose)' } }
    Object.assign(wf['9'].inputs, { 'images.image_1': ['1', 0], 'images.image_2': ['2', 0], 'images.image_3': ['3', 0] })
  } else {
    wf['2'] = { inputs: { image: 'pose_reference.png' }, class_type: 'LoadImage', _meta: { title: '图1：姿势参考图 (Pose)' } }
    Object.assign(wf['9'].inputs, { 'images.image_1': ['2', 0], 'images.image_2': ['1', 0] })
  }
  return wf
}

export const DEFAULT_COMFY_PRESET: ComfyPresetId = 'qwen2509_3img'

export const COMFYUI_WORKFLOW_TEMPLATES: Record<
  ComfyPresetId,
  { label: string; workflow: ComfyWorkflow; defaults: ComfyNodeMappings }
> = {
  qwen2509_3img: {
    label: 'Qwen Image Edit 2509 三图合成（人像+服装+姿势）· 推荐',
    workflow: qwen2509ThreeImageWorkflow as ComfyWorkflow,
    defaults: { promptNodeId: '12', portraitNodeId: '1', costumeNodeId: '2', poseNodeId: '3', stitchedNodeId: 'none' },
  },
  qwen2509_2img: {
    label: 'Qwen Image Edit 2509 双图姿态迁移（人物+姿势）',
    workflow: buildQwen2509TwoImage(),
    defaults: { promptNodeId: '12', portraitNodeId: '1', costumeNodeId: 'none', poseNodeId: '3', stitchedNodeId: 'none' },
  },
  qwen21_3img: {
    label: 'Qwen-Image 2.1 三图合成（需另装 2.1 模型）',
    workflow: buildQwen21Workflow(true),
    defaults: { promptNodeId: '9', portraitNodeId: '1', costumeNodeId: '2', poseNodeId: '3', stitchedNodeId: 'none' },
  },
  qwen21_2img: {
    label: 'Qwen-Image 2.1 双图姿态迁移（需另装 2.1 模型）',
    workflow: buildQwen21Workflow(false),
    defaults: { promptNodeId: '9', portraitNodeId: '1', costumeNodeId: 'none', poseNodeId: '2', stitchedNodeId: 'none' },
  },
}

export interface ComfyParsedNodes {
  valid: boolean
  isUiFormat: boolean
  error?: string
  imageNodes: Array<{ id: string; title: string; classType: string; currentImage: string; emptyValue?: string; role?: 'character_sheet' }>
  promptNodes: Array<{ id: string; title: string; classType: string; field: string }>
}

export function parseComfyWorkflowNodes(workflowJson: string): ComfyParsedNodes {
  if (!workflowJson.trim()) {
    return { valid: false, isUiFormat: false, error: '工作流 JSON 为空', imageNodes: [], promptNodes: [] }
  }
  try {
    const parsed = JSON.parse(workflowJson)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { valid: false, isUiFormat: false, error: '无效的 JSON 对象', imageNodes: [], promptNodes: [] }
    }
    if (Array.isArray(parsed.nodes) && Array.isArray(parsed.links)) {
      return {
        valid: false,
        isUiFormat: true,
        error: '检测到普通画布格式 JSON，请在 ComfyUI 中使用「工作流 → 导出 (API)」得到 API 格式 JSON',
        imageNodes: [],
        promptNodes: [],
      }
    }

    const imageNodes: ComfyParsedNodes['imageNodes'] = []
    const promptNodes: ComfyParsedNodes['promptNodes'] = []

    for (const [id, node] of Object.entries<any>(parsed)) {
      if (!node || typeof node !== 'object' || !node.class_type) continue
      const classType = String(node.class_type)
      const title = String(node._meta?.title || classType)
      const inputs = node.inputs || {}

      if (classType === 'LoadImage' || typeof inputs.image === 'string') {
        imageNodes.push({ id, title, classType, currentImage: String(inputs.image || ''), ...(classType === 'LoadImageGoohai' ? { emptyValue: '无' } : {}), ...(node._meta?.studio?.imageRole === 'character_sheet' ? { role: 'character_sheet' as const } : {}) })
      }

      for (const field of ['prompt', 'text', 'string', 'positive']) {
        if (Array.isArray(node._meta?.studio?.hiddenInputs) && node._meta.studio.hiddenInputs.includes(field)) continue
        if (typeof inputs[field] === 'string') {
          promptNodes.push({ id, title, classType, field })
          break
        }
      }
    }

    if (imageNodes.length === 0 && promptNodes.length === 0) {
      return { valid: false, isUiFormat: false, error: '未在 JSON 中找到任何 ComfyUI 节点', imageNodes, promptNodes }
    }
    return { valid: true, isUiFormat: false, imageNodes, promptNodes }
  } catch (err: any) {
    return {
      valid: false,
      isUiFormat: false,
      error: `JSON 解析失败: ${err?.message || '语法错误'}`,
      imageNodes: [],
      promptNodes: [],
    }
  }
}

export function autoDetectComfyMappings(workflowJson: string): ComfyNodeMappings {
  const parsed = parseComfyWorkflowNodes(workflowJson)
  let promptNodeId = 'none'
  let portraitNodeId = 'none'
  let costumeNodeId = 'none'
  let poseNodeId = 'none'
  let stitchedNodeId = 'none'

  const posPrompt =
    parsed.promptNodes.find((n) => !/negative|反向|负面/i.test(n.title)) || parsed.promptNodes[0]
  if (posPrompt) promptNodeId = posPrompt.id

  const usedIds = new Set<string>()
  const slotImages = parsed.imageNodes.filter((node) => node.role !== 'character_sheet')
  for (const n of slotImages) {
    if (/人像|脸|人物|portrait|face|person/i.test(n.title) && portraitNodeId === 'none') {
      portraitNodeId = n.id
      usedIds.add(n.id)
    } else if (/服装|衣|穿搭|costume|cloth|outfit/i.test(n.title) && costumeNodeId === 'none') {
      costumeNodeId = n.id
      usedIds.add(n.id)
    } else if (/姿势|动作|骨架|pose/i.test(n.title) && poseNodeId === 'none') {
      poseNodeId = n.id
      usedIds.add(n.id)
    } else if (/拼图|合成|stitch/i.test(n.title) && stitchedNodeId === 'none') {
      stitchedNodeId = n.id
      usedIds.add(n.id)
    }
  }

  const remaining = slotImages.filter((n) => !usedIds.has(n.id))
  if (portraitNodeId === 'none' && remaining[0]) portraitNodeId = remaining.shift()!.id
  if (costumeNodeId === 'none' && remaining[0]) costumeNodeId = remaining.shift()!.id
  if (poseNodeId === 'none' && remaining[0]) poseNodeId = remaining.shift()!.id

  return { promptNodeId, portraitNodeId, costumeNodeId, poseNodeId, stitchedNodeId }
}

// ---------------------------------------------------------------------------
// 网络请求与中文错误
// ---------------------------------------------------------------------------

export function normalizeComfyBase(baseUrl: string): string {
  return (baseUrl.trim() || defaultComfyBaseUrl()).replace(/\/+$/, '')
}

function describeComfyNetworkError(baseUrl: string, timedOut: boolean): string {
  if (timedOut) {
    return `[ComfyUI] 请求 ${baseUrl} 超时：ComfyUI 可能正忙或无响应，请查看 ComfyUI 终端日志。`
  }
  if (baseUrl.startsWith('/')) {
    return `[ComfyUI] 本地代理 ${baseUrl} 无法连通 ComfyUI：请确认 ComfyUI 已启动，且端口与启动网页时的 COMFYUI_URL 一致（默认 http://127.0.0.1:8000）。`
  }
  const origin = typeof window !== 'undefined' ? window.location.origin : ''
  const reasons = [
    `① ComfyUI 未启动，或地址/端口不对（Desktop 版默认 8000，便携版默认 8188）`,
    `② 跨域 (CORS) 被拦截：ComfyUI 启动参数需包含 --enable-cors-header "${origin}"（该参数只能填一个来源）`,
  ]
  if (typeof window !== 'undefined' && window.location.protocol === 'https:') {
    reasons.push('③ 浏览器「本地网络访问」权限被拒绝：请点击地址栏左侧图标允许访问本地设备')
    if (/^http:/i.test(baseUrl) && !/\/\/(127\.0\.0\.1|localhost|\[::1\])/i.test(baseUrl)) {
      reasons.push('④ HTTPS 页面不能访问局域网 HTTP 地址（混合内容限制），请改用 127.0.0.1 或本地运行本站')
    }
  }
  return `[ComfyUI] 无法连接 ${baseUrl}。可能原因：\n${reasons.join('\n')}`
}

export async function comfyFetch(
  baseUrl: string,
  path: string,
  init: RequestInit = {},
  apiKey = '',
  timeoutMs = 30000
): Promise<Response> {
  const headers = new Headers(init.headers)
  if (apiKey.trim()) headers.set('Authorization', `Bearer ${apiKey.trim()}`)
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  let res: Response
  try {
    const signal = init.signal ? AbortSignal.any([ctrl.signal, init.signal]) : ctrl.signal
    res = await fetch(`${baseUrl}${path}`, { ...init, headers, signal })
  } catch (e: any) {
    throw new Error(describeComfyNetworkError(baseUrl, e?.name === 'AbortError'))
  } finally {
    clearTimeout(timer)
  }
  // 开发代理连不上后端时会返回非 JSON 的 5xx
  if (
    baseUrl.startsWith('/') &&
    res.status >= 500 &&
    !(res.headers.get('content-type') || '').includes('json')
  ) {
    throw new Error(describeComfyNetworkError(baseUrl, false))
  }
  return res
}

async function readJsonSafe(res: Response): Promise<any> {
  const text = await res.text()
  try {
    return JSON.parse(text)
  } catch {
    return { _raw: text.slice(0, 300) }
  }
}

export async function testComfyConnection(baseUrl: string, apiKey = ''): Promise<string> {
  const cleanUrl = normalizeComfyBase(baseUrl)
  const res = await comfyFetch(cleanUrl, '/system_stats', {}, apiKey, 8000)
  if (res.status === 401 || res.status === 403) {
    throw new Error(`[ComfyUI] ${cleanUrl} 拒绝访问 (HTTP ${res.status})，请检查 API Key / 鉴权设置`)
  }
  if (!res.ok) throw new Error(`[ComfyUI] ${cleanUrl}/system_stats 返回 HTTP ${res.status}，该地址可能不是 ComfyUI`)
  const data = await readJsonSafe(res)
  if (!data?.system) throw new Error(`[ComfyUI] ${cleanUrl} 的响应不是 ComfyUI 格式，请检查地址`)
  const ver = data.system.comfyui_version || '未知版本'
  const dev = data.devices?.[0]
  const gpu = dev?.name ? String(dev.name).replace(/^cuda:\d+\s*/, '').replace(/\s*:\s*\w+$/, '') : '本地设备'
  const vram = dev?.vram_total ? ` · 显存 ${(dev.vram_total / 1024 ** 3).toFixed(1)} GB` : ''
  return `ComfyUI ${ver} · ${gpu}${vram}`
}

/** 依次尝试候选地址，返回第一个可用的 ComfyUI 地址 */
export async function detectComfyUi(
  current = '',
  apiKey = ''
): Promise<{ baseUrl: string; info: string } | null> {
  for (const url of comfyCandidateUrls(current)) {
    try {
      const info = await testComfyConnection(url, apiKey)
      return { baseUrl: url, info }
    } catch {
      /* try next */
    }
  }
  return null
}

// ---------------------------------------------------------------------------
// 工作流与本机模型/节点匹配检测（基于 /object_info）
// ---------------------------------------------------------------------------

export interface ComfyCheckResult {
  ok: boolean
  errors: string[]
  warnings: string[]
  fixes: string[]
  /** 自动修正模型路径后的工作流 JSON（无修正时为 undefined） */
  fixedJson?: string
}

function comboOptions(spec: any): string[] | null {
  if (!Array.isArray(spec)) return null
  if (Array.isArray(spec[0])) return spec[0].map(String)
  if (spec[0] === 'COMBO' && Array.isArray(spec[1]?.options)) return spec[1].options.map(String)
  return null
}

const baseName = (s: string) => s.split(/[\\/]/).pop()!.toLowerCase()

export async function fetchComfyObjectInfo(baseUrl: string, apiKey: string, workflowJson: string): Promise<ComfyObjectInfo> {
  const parsed = parseComfyWorkflowNodes(workflowJson)
  if (!parsed.valid) throw new Error(parsed.error || '工作流 JSON 无效')
  const workflow: ComfyWorkflow = JSON.parse(workflowJson)
  const base = normalizeComfyBase(baseUrl)
  const classes = Array.from(new Set(Object.values(workflow).map((node) => node.class_type).filter(Boolean)))
  const entries = await Promise.all(classes.map(async (cls) => {
    const res = await comfyFetch(base, `/object_info/${encodeURIComponent(cls)}`, {}, apiKey, 15000)
    if (!res.ok) throw new Error(`[ComfyUI] 无法读取节点「${cls}」的定义（HTTP ${res.status}），请检查连接地址、访问令牌和网关接口权限。`)
    const json = await readJsonSafe(res)
    return [cls, json?.[cls]] as const
  }))
  return Object.fromEntries(entries.filter(([, definition]) => definition))
}

export async function checkComfyWorkflow(
  baseUrl: string,
  apiKey: string,
  workflowJson: string,
  mappedImageNodeIds: string[] = [],
  objectInfo?: ComfyObjectInfo
): Promise<ComfyCheckResult> {
  const parsedInfo = parseComfyWorkflowNodes(workflowJson)
  if (!parsedInfo.valid) {
    return { ok: false, errors: [parsedInfo.error || '工作流 JSON 无效'], warnings: [], fixes: [] }
  }
  const wf: ComfyWorkflow = JSON.parse(workflowJson)
  const info = objectInfo ?? await fetchComfyObjectInfo(baseUrl, apiKey, workflowJson)

  const errors: string[] = []
  const warnings: string[] = []
  const fixes: string[] = []
  const mapped = new Set(mappedImageNodeIds.filter((x) => x && x !== 'none'))
  const imageLoaders = new Set(getWorkflowImages(workflowJson, [], info).map((node) => node.nodeId))

  for (const [id, node] of Object.entries(wf)) {
    if (!node?.class_type) continue
    const title = node._meta?.title || node.class_type
    const def = info[node.class_type]
    if (!def) {
      errors.push(
        `缺少节点「${node.class_type}」（节点 ${id}：${title}）。请在 ComfyUI Manager 安装对应的自定义节点，或升级 ComfyUI。`
      )
      continue
    }
    const required = def.input?.required || {}
    const optional = def.input?.optional || {}
    const inputs = node.inputs || {}

    for (const [name, spec] of Object.entries<any>(required)) {
      // V3 自动扩展组使用 images.image_1 等扁平输入，组名本身不参与执行。
      if (spec?.[0] === 'COMFY_AUTOGROW_V3') {
        const template = spec[1]?.template
        if (template?.input?.required) {
          for (let i = 0; i < (template.min ?? 0); i++) {
            const child = template.names?.[i] ?? `${template.prefix}${i}`
            if (!(`${name}.${child}` in inputs)) {
              errors.push(`节点 ${id}「${title}」缺少必填输入 ${name}.${child}`)
            }
          }
        }
        continue
      }
      if (!(name in inputs)) errors.push(`节点 ${id}「${title}」缺少必填输入 ${name}`)
    }

    for (const [name, value] of Object.entries(inputs)) {
      if (Array.isArray(value)) continue // 节点连线
      const spec = required[name] ?? optional[name]
      const options = comboOptions(spec)
      if (!options || typeof value !== 'string') continue
      if (name === 'image' && mapped.has(id) && imageLoaders.has(id)) continue
      if (node.class_type === 'LoadImage' && name === 'image') {
        if (!mapped.has(id) && !options.includes(value)) {
          warnings.push(`节点 ${id}「${title}」引用的图片 ${value} 不在 ComfyUI input 目录中，且未映射到人像/服装/姿势槽位`)
        }
        continue
      }
      if (options.includes(value)) continue
      const sameFile = options.find((o) => baseName(o) === baseName(value))
      if (sameFile) {
        inputs[name] = sameFile
        fixes.push(`节点 ${id}「${title}」${name}：${value} → ${sameFile}（自动修正路径）`)
        continue
      }
      const sample = options.slice(0, 12).join('、')
      errors.push(
        `节点 ${id}「${title}」的 ${name} = ${value} 在本机不存在（通常是模型文件未安装或路径不同）。本机可选：${sample || '（空）'}${options.length > 12 ? ' …' : ''}`
      )
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    fixes,
    fixedJson: fixes.length ? JSON.stringify(wf, null, 2) : undefined,
  }
}

function translateNodeError(er: any): string {
  const detail = er?.details ? `（${er.details}）` : ''
  switch (er?.type) {
    case 'value_not_in_list':
      return `${er.extra_info?.input_name ?? '输入'} 的值不在本机可选列表中${detail}——通常是模型文件不存在或路径不同`
    case 'required_input_missing':
      return `缺少必填输入 ${er.extra_info?.input_name ?? ''}`
    case 'invalid_input_type':
    case 'return_type_mismatch':
      return `节点连线类型不匹配${detail}`
    case 'value_bigger_than_max':
    case 'value_smaller_than_min':
      return `参数超出范围${detail}`
    case 'image_not_found':
    case 'custom_validation_failed':
      return `${er.message || '校验失败'}${detail}`
    default:
      return `${er?.message || '校验失败'}${detail}`
  }
}

function formatComfyPromptError(json: any, wf: ComfyWorkflow, status: number): string {
  const parts: string[] = []
  const e = json?.error
  if (e) {
    if (e.type === 'missing_node_type' || /does not exist|not found/i.test(String(e.message))) {
      parts.push(`缺少节点类型：${e.details || e.message}。请在 ComfyUI Manager 安装缺失的自定义节点或升级 ComfyUI`)
    } else if (e.type === 'prompt_no_outputs') {
      parts.push('工作流没有输出节点（SaveImage / PreviewImage）')
    } else if (e.type !== 'prompt_outputs_failed_validation') {
      parts.push(`${e.message || e.type}${e.details ? `：${e.details}` : ''}`)
    }
  }
  for (const [id, ne] of Object.entries<any>(json?.node_errors || {})) {
    const title = wf[id]?._meta?.title || ne?.class_type || id
    for (const er of ne?.errors || []) {
      parts.push(`节点 ${id}「${title}」：${translateNodeError(er)}`)
    }
  }
  if (!parts.length) parts.push(json?._raw || `HTTP ${status}`)
  return `[ComfyUI] 提交工作流失败：\n${parts.join('\n')}`
}

function formatExecutionError(messages: any[], wf: ComfyWorkflow): { text: string; oom: boolean } {
  const errMsg = (messages || []).find((m) => m?.[0] === 'execution_error')?.[1]
  if (errMsg) {
    const title = wf[errMsg.node_id]?._meta?.title || errMsg.node_type || errMsg.node_id
    const raw = `${errMsg.exception_type || ''} ${errMsg.exception_message || ''}`
    if (/out of memory|OutOfMemory|CUDA error: out of memory|allocat/i.test(raw)) {
      return {
        oom: true,
        text:
          `[ComfyUI] 显存不足（节点 ${errMsg.node_id}「${title}」）。已请求 ComfyUI 释放显存。\n` +
          '建议：关闭其他占用显卡的程序；在工作流中把「按姿势图比例确定输出尺寸」节点的 megapixels 从 1.0 调低到 0.6；然后重试。',
      }
    }
    return {
      oom: false,
      text: `[ComfyUI] 执行出错（节点 ${errMsg.node_id}「${title}」）：${String(errMsg.exception_message || raw).trim().slice(0, 400)}`,
    }
  }
  if ((messages || []).some((m) => m?.[0] === 'execution_interrupted')) {
    return { oom: false, text: '[ComfyUI] 任务已被中断（可能在 ComfyUI 界面中点击了取消）' }
  }
  return { oom: false, text: `[ComfyUI] 工作流执行出错：${JSON.stringify(messages || '').slice(0, 300)}` }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取生成结果失败'))
    reader.onload = () => resolve(reader.result as string)
    reader.readAsDataURL(blob)
  })
}

async function uploadImageToComfy(
  baseUrl: string,
  src: string,
  filenamePrefix: string,
  apiKey: string
): Promise<string> {
  let dataUrl: string
  try {
    dataUrl = await srcToPngDataUrl(src)
  } catch {
    throw new Error(`读取参考图失败：${src.slice(0, 80)}`)
  }
  const form = new FormData()
  const blob = dataUrlToBlob(dataUrl)
  form.append('image', blob, `${filenamePrefix}_${Date.now()}.${blob.type.split('/')[1]}`)
  form.append('subfolder', 'pose_studio')
  form.append('overwrite', 'true')

  const res = await comfyFetch(baseUrl, '/upload/image', { method: 'POST', body: form }, apiKey, 60000)
  if (!res.ok) {
    throw new Error(`[ComfyUI] 上传参考图失败 (HTTP ${res.status})：${(await res.text()).slice(0, 200)}`)
  }
  const json = await res.json()
  return json.subfolder ? `${json.subfolder}/${json.name}` : json.name
}

export interface ComfyTaskHandle {
  provider?: 'comfyui'
  promptId: string
  clientId: string
  baseUrl: string
  submittedAt: number
}

export class ComfyTaskError extends Error {
  readonly task: ComfyTaskHandle
  readonly reason: 'auth' | 'failed' | 'timeout' | 'tracking' | 'storage'
  constructor(message: string, task: ComfyTaskHandle, reason: ComfyTaskError['reason'] = 'tracking') {
    super(message)
    this.task = task
    this.reason = reason
    this.name = 'ComfyTaskError'
  }
}

export class ComfySubmissionRejectedError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ComfySubmissionRejectedError'
    this.status = status
  }
}

export class ComfySubmissionUnknownError extends Error {
  constructor() {
    super('[ComfyUI] 提交结果未知：服务端可能已接受任务，请先检查队列与历史记录，勿直接重复提交。')
    this.name = 'ComfySubmissionUnknownError'
  }
}

export interface GenerationProgress {
  stage: 'check' | 'upload' | 'queue' | 'running' | 'download'
  message: string
  /** 当前节点 0-100，并非整个工作流百分比。 */
  percent?: number
  connection?: 'connecting' | 'connected' | 'reconnecting' | 'degraded'
}

type GenerationResult = { imageUrl: string; modelUsed: string; providerUsed: ImageProviderId }

function checkTrackingSignal(signal?: AbortSignal) {
  if (signal?.aborted) throw new DOMException('已停止跟踪，后台任务继续执行', 'AbortError')
}

interface ComfySocketSession {
  connection: NonNullable<GenerationProgress['connection']>
  onMessage: (msg: any) => void
  onConnection: (state: NonNullable<GenerationProgress['connection']>) => void
  close: () => void
}

function openComfySocket(
  task: Pick<ComfyTaskHandle, 'baseUrl' | 'clientId'>, apiKey: string,
): ComfySocketSession {
  let socket: WebSocket | undefined
  let stopped = false
  let failures = 0
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let handshakeTimer: ReturnType<typeof setTimeout> | undefined
  const session: ComfySocketSession = {
    connection: 'connecting', onMessage: () => {}, onConnection: () => {},
    close: () => { stopped = true; clearTimeout(reconnectTimer); disconnect() },
  }
  const connection = (state: ComfySocketSession['connection']) => {
    session.connection = state
    session.onConnection(state)
  }
  const disconnect = () => {
    clearTimeout(handshakeTimer)
    if (socket) {
      socket.onopen = socket.onclose = socket.onerror = socket.onmessage = null
      socket.close()
      socket = undefined
    }
  }
  const reconnect = () => {
    disconnect()
    if (stopped) return
    failures++
    connection(failures >= 3 ? 'degraded' : 'reconnecting')
    reconnectTimer = setTimeout(connect, Math.min(30000, 1000 * 2 ** Math.min(failures - 1, 5)))
  }
  const connect = () => {
    if (stopped) return
    connection(failures ? 'reconnecting' : 'connecting')
    try {
      const u = new URL(task.baseUrl, window.location.href)
      u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:'
      u.pathname = `${u.pathname.replace(/\/+$/, '')}/ws`
      u.search = new URLSearchParams({ clientId: task.clientId }).toString()
      u.hash = ''
      socket = apiKey.trim()
        ? new WebSocket(u.toString(), ['comfyui', `comfyui-auth.${apiKey.trim()}`])
        : new WebSocket(u.toString())
      handshakeTimer = setTimeout(reconnect, 8000)
      socket.onopen = () => { clearTimeout(handshakeTimer); failures = 0; connection('connected') }
      socket.onclose = reconnect
      socket.onerror = reconnect
      socket.onmessage = (e) => {
        if (typeof e.data !== 'string') return
        let msg: any
        try { msg = JSON.parse(e.data) } catch { return }
        session.onMessage(msg)
      }
    } catch { reconnect() }
  }
  connect()
  return session
}

export async function resumeComfyTask(params: {
  task: ComfyTaskHandle
  apiKey: string
  timeoutSec: number
  onProgress?: (p: GenerationProgress) => void
  signal?: AbortSignal
}): Promise<GenerationResult> {
  return trackComfyTask(params)
}

// WS drives updates; history confirms results and recovers missed events.
async function trackComfyTask(params: {
  task: ComfyTaskHandle
  apiKey: string
  timeoutSec: number
  onProgress?: (p: GenerationProgress) => void
  signal?: AbortSignal
}, workflow: Record<string, any> = {}, existingSocket?: ComfySocketSession): Promise<GenerationResult> {
  const { task, apiKey, signal } = params
  const ctrl = new AbortController()
  const abort = () => ctrl.abort()
  signal?.addEventListener('abort', abort, { once: true })
  if (signal?.aborted) abort()
  const deadline = setTimeout(abort, Math.max(1, params.timeoutSec || 600) * 1000)
  let progress: GenerationProgress = { stage: 'queue', message: '正在确认 ComfyUI 任务状态…', connection: 'connecting' }
  const report = (next: Partial<GenerationProgress>) => {
    progress = { ...progress, ...next }
    params.onProgress?.(progress)
  }
  let socket = existingSocket
  let nextHistoryAt = 0
  let nextQueueAt = 0
  let queueRequested = true
  let terminalRetries = 0
  let terminalFailure: any[] | undefined
  let wakePending = false
  let wakeWait: (() => void) | undefined
  const wake = () => { wakePending = true; wakeWait?.() }
  const reconcile = () => { nextHistoryAt = 0; queueRequested = true; wake() }
  const activate = () => { if (document.visibilityState === 'visible') reconcile() }
  const interval = () => socket?.connection === 'connected' ? 30000 : 3000
  const wait = (ms: number): Promise<void> => {
    if (wakePending) { wakePending = false; return Promise.resolve() }
    return new Promise((resolve, reject) => {
      const done = () => { clearTimeout(timer); ctrl.signal.removeEventListener('abort', stop); wakeWait = undefined }
      const finish = () => { done(); wakePending = false; resolve() }
      const stop = () => { done(); reject(new DOMException('已停止跟踪', 'AbortError')) }
      const timer = setTimeout(finish, Math.max(0, ms))
      wakeWait = finish
      ctrl.signal.addEventListener('abort', stop, { once: true })
      if (ctrl.signal.aborted) stop()
    })
  }
  // Both per-request and tracking deadlines cover body reads, not only response headers.
  async function read(path: string, image = false): Promise<any> {
    const request = new AbortController()
    const stop = () => request.abort()
    ctrl.signal.addEventListener('abort', stop, { once: true })
    if (ctrl.signal.aborted) stop()
    const timer = setTimeout(stop, image ? 60000 : 15000)
    try {
      const headers = new Headers()
      if (apiKey.trim()) headers.set('Authorization', `Bearer ${apiKey.trim()}`)
      const res = await fetch(`${task.baseUrl}${path}`, { headers, signal: request.signal })
      if (res.status === 401 || res.status === 403) throw new ComfyTaskError(`[ComfyUI] 访问被拒绝 (HTTP ${res.status})，请检查凭据和来源后恢复任务。`, task, 'auth')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return image ? await res.blob() : await res.json()
    } finally { clearTimeout(timer); ctrl.signal.removeEventListener('abort', stop) }
  }
  try {
    checkTrackingSignal(ctrl.signal)
    socket ??= openComfySocket(task, apiKey)
    socket.onMessage = (msg) => {
      const d = msg?.data
      if (msg?.type === 'status') {
        queueRequested = true
        wake()
        return
      }
      if (!d || d.prompt_id !== task.promptId) return
      if (msg.type === 'executing' && d.node) {
        const title = workflow[d.node]?._meta?.title || workflow[d.node]?.class_type || d.node
        report({ stage: 'running', message: `正在执行：${title}`, percent: undefined })
      } else if (msg.type === 'progress' && d.max > 0) {
        report({ stage: 'running', message: `当前节点（${d.value}/${d.max}）`, percent: Math.round(d.value / d.max * 100) })
      } else if (msg.type === 'execution_start' || msg.type === 'execution_cached' || msg.type === 'executed') {
        report({ stage: 'running', message: msg.type === 'execution_cached' ? '正在复用已缓存节点…' : msg.type === 'executed' ? '节点已完成，继续执行工作流…' : 'ComfyUI 开始执行任务…', percent: undefined })
      }
      if (['execution_success', 'execution_error', 'execution_interrupted'].includes(msg.type) || (msg.type === 'executing' && d.node === null)) {
        if (msg.type === 'execution_error' || msg.type === 'execution_interrupted') terminalFailure = [[msg.type, d]]
        // execution_success precedes the history write; retry briefly while it lands.
        terminalRetries = 6
        reconcile()
      }
    }
    socket.onConnection = (connection) => {
      const wasConnected = progress.connection === 'connected'
      report({ connection })
      if (connection === 'connected' || wasConnected) reconcile()
      else { nextHistoryAt = Math.min(nextHistoryAt, Date.now() + 3000); wake() }
    }
    report({ connection: socket.connection })
    window.addEventListener('online', reconcile)
    document.addEventListener('visibilitychange', activate)
    for (;;) {
      checkTrackingSignal(ctrl.signal)
      if (Date.now() >= nextHistoryAt) {
        nextHistoryAt = Date.now() + interval()
        let item: any
        try { item = (await read(`/history/${encodeURIComponent(task.promptId)}`))?.[task.promptId] } catch (error) {
          if (error instanceof ComfyTaskError) throw error
          checkTrackingSignal(ctrl.signal)
          report({ message: '任务状态查询暂时失败，正在重试…' })
          nextHistoryAt = Math.min(nextHistoryAt, Date.now() + 3000)
        }
        if (item?.status?.status_str === 'error') throw new ComfyTaskError(formatExecutionError(item.status.messages, workflow).text, task, 'failed')
        if (!item || (item.status && item.status.completed === false && item.status.status_str !== 'success')) {
          if (terminalRetries > 0) {
            terminalRetries--
            nextHistoryAt = Math.min(nextHistoryAt, Date.now() + 500)
          } else if (terminalFailure) {
            throw new ComfyTaskError(formatExecutionError(terminalFailure, workflow).text, task, 'failed')
          }
          queueRequested = true
        } else {
          let outImg: { filename: string; subfolder?: string; type?: string } | undefined
          for (const nodeOut of Object.values<any>(item.outputs || {})) {
            for (const im of nodeOut?.images || []) {
              if (im?.filename && (!outImg || (im.type === 'output' && outImg.type !== 'output'))) outImg = im
            }
          }
          if (!outImg) {
            if (item.status?.completed) throw new ComfyTaskError('[ComfyUI] 工作流完成但没有输出图片，请检查 SaveImage 节点。', task, 'failed')
            nextHistoryAt = Math.min(nextHistoryAt, Date.now() + 3000)
          } else {
            report({ stage: 'download', message: '正在获取生成结果…', percent: undefined })
            const qs = new URLSearchParams({ filename: outImg.filename, subfolder: outImg.subfolder || '', type: outImg.type || 'output' })
            let blob: Blob | undefined
            try { blob = await read(`/view?${qs.toString()}`, true) } catch (error) {
              if (error instanceof ComfyTaskError) throw error
              checkTrackingSignal(ctrl.signal)
              report({ message: '图片下载暂时失败，正在重试…' })
              nextHistoryAt = Math.min(nextHistoryAt, Date.now() + 3000)
            }
            if (blob) {
              if (!blob.size || !blob.type.startsWith('image/')) throw new ComfyTaskError('[ComfyUI] 生成结果不是有效图片，可恢复后重新下载。', task)
              const imageUrl = await blobToDataUrl(blob)
              checkTrackingSignal(ctrl.signal)
              return { imageUrl, modelUsed: 'ComfyUI 工作流', providerUsed: 'comfyui' }
            }
          }
        }
      }
      if (queueRequested && Date.now() >= nextQueueAt) {
        queueRequested = false
        nextQueueAt = Date.now() + 3000
        try {
          const q = await read('/queue')
          const pending = (q?.queue_pending || []).findIndex((x: any) => x?.[1] === task.promptId)
          if (pending >= 0) report({ stage: 'queue', message: `排队中，前方还有 ${pending + (q.queue_running?.length || 0)} 个任务`, percent: undefined })
          else if ((q?.queue_running || []).some((x: any) => x?.[1] === task.promptId)) {
            if (progress.stage !== 'running') report({ stage: 'running', message: 'ComfyUI 正在执行任务…', percent: undefined })
          } else report({ message: '暂未在队列或历史中找到任务，继续确认…', percent: undefined })
        } catch (error) {
          if (error instanceof ComfyTaskError) throw error
          checkTrackingSignal(ctrl.signal)
          report({ message: '队列查询暂时失败，正在等待任务状态…' })
        }
      }
      await wait(Math.min(nextHistoryAt, queueRequested ? nextQueueAt : Infinity) - Date.now())
    }
  } catch (error) {
    if (error instanceof ComfyTaskError) throw error
    const message = ctrl.signal.aborted
      ? signal?.aborted ? '[ComfyUI] 已停止跟踪，后台任务继续执行，可恢复查看。' : '[ComfyUI] 等待结果超时，后台任务继续执行，可恢复查看。'
      : error instanceof Error ? error.message : '[ComfyUI] 跟踪任务失败，可恢复查看。'
    throw new ComfyTaskError(message, task, ctrl.signal.aborted && !signal?.aborted ? 'timeout' : 'tracking')
  } finally {
    socket?.close()
    clearTimeout(deadline)
    signal?.removeEventListener('abort', abort)
    window.removeEventListener('online', reconcile)
    document.removeEventListener('visibilitychange', activate)
  }
}

async function generateWithComfyUi(params: {
  recipe: RecipeState
  prompt: string
  config: ApiConfig
  baseUrl: string
  apiKey: string
  onProgress?: (p: GenerationProgress) => void
  onSubmitting?: (prepared?: PreparedComfyGeneration) => Promise<void>
  onSubmitted?: (task: ComfyTaskHandle) => Promise<void>
  signal?: AbortSignal
}): Promise<{ imageUrl: string; modelUsed: string; providerUsed: ImageProviderId }> {
  const { recipe, prompt, config, baseUrl, apiKey } = params
  const report = params.onProgress ?? (() => {})
  const cp = config.comfyuiParams
  const timeoutSec = Math.max(60, cp.timeoutSec || 600)
  const parsedInfo = parseComfyWorkflowNodes(cp.workflowJson)
  if (!parsedInfo.valid) {
    throw new Error(`[ComfyUI] ${parsedInfo.error || '工作流 JSON 无效'}`)
  }
  const slotUploads: Array<{ nodeId: string; src: string | null; prefix: string; label: string }> = [
    {
      nodeId: cp.portraitNodeId,
      src: recipe.character?.原图 || recipe.character?.缩略图 || recipe.portrait?.原图 || recipe.portrait?.缩略图 || null,
      prefix: recipe.character ? 'studio_character' : 'studio_portrait',
      label: recipe.character ? '角色卡' : '人像',
    },
    {
      nodeId: cp.costumeNodeId,
      src: recipe.costume ? recipe.costume.预览图 || recipe.costume.原图 || recipe.costume.缩略图 : null,
      prefix: 'studio_costume',
      label: '服装',
    },
    {
      nodeId: cp.poseNodeId,
      src: recipe.pose ? poseImagePath(recipe.pose) : null,
      prefix: 'studio_pose',
      label: '姿势',
    },
  ]
  if (recipe.character) {
    const slots = [...slotUploads.map((slot) => slot.nodeId), cp.stitchedNodeId]
    const bound = slots.filter((id) => id && id !== 'none')
    if (new Set(bound).size !== bound.length) {
      throw new Error('[ComfyUI] 角色卡、服装、姿势和拼图不能共用同一个图像节点，请分别绑定。')
    }
    const costumeNode = parsedInfo.imageNodes.find((node) => node.id === cp.costumeNodeId)
    if (!recipe.costume && costumeNode && costumeNode.emptyValue === undefined) {
      throw new Error('[ComfyUI] 此工作流需要服装参考图。要保留角色卡原装，请切换到双图姿态迁移工作流。')
    }
    if (!parsedInfo.imageNodes.some((node) => node.id === cp.stitchedNodeId)) {
      const unbound = slotUploads.filter((slot) => slot.src && (!slot.nodeId || slot.nodeId === 'none'))
      if (unbound.length) {
        throw new Error(`[ComfyUI] 请为${unbound.map((slot) => slot.label).join('、')}选择图像节点，或绑定参考拼图节点。`)
      }
    }
  }

  // 0. 预检：服务在线 + 节点/模型与本机匹配
  report({ stage: 'check', message: '正在检查 ComfyUI 服务与模型…' })
  await testComfyConnection(baseUrl, apiKey)
  const schemas = await fetchComfyObjectInfo(baseUrl, apiKey, cp.workflowJson)
  const extraImageNodes = getWorkflowImages(cp.workflowJson, [cp.portraitNodeId, cp.costumeNodeId, cp.poseNodeId, cp.stitchedNodeId], schemas)
  const extraImages = recipe.workflowImagesIdentity === workflowIdentity(cp.workflowJson) ? recipe.workflowImages || {} : {}
  const selectedJson = applyWorkflowOverrides(cp.workflowJson, cp.parameterOverrides, schemas)
  const check = await checkComfyWorkflow(baseUrl, apiKey, selectedJson, [
    cp.portraitNodeId,
    cp.costumeNodeId,
    cp.poseNodeId,
    cp.stitchedNodeId,
    ...extraImageNodes.filter((node) => extraImages[node.nodeId]?.url || (node.optional && node.role === 'character_sheet')).map((node) => node.nodeId),
  ], schemas)
  if (!check.ok) {
    throw new Error(`[ComfyUI] 工作流与本机不匹配：\n${check.errors.join('\n')}`)
  }
  const workflow: ComfyWorkflow = JSON.parse(check.fixedJson ?? selectedJson)

  // 1. 按映射槽位上传参考图并注入节点
  const combinationError = validateReferenceCombinations(cp.workflowJson, [
    ...slotUploads.filter((slot) => slot.src && slot.nodeId && slot.nodeId !== 'none').map((slot) => slot.nodeId),
    ...(usesBackgroundSheet(recipe, config) ? [cp.stitchedNodeId] : []),
    ...extraImageNodes.filter((node) => extraImages[node.nodeId]?.url).map((node) => node.nodeId),
  ])
  if (combinationError) throw new Error(`[ComfyUI] ${combinationError}`)

  const invalidSlots = slotUploads.filter((slot) => slot.nodeId && slot.nodeId !== 'none' && !parsedInfo.imageNodes.some((node) => node.id === slot.nodeId))
  if (invalidSlots.length) {
    throw new Error(`[ComfyUI] ${invalidSlots.map((slot) => slot.label).join('、')}节点映射已失效，请重新识别或选择节点`)
  }
  const missingSlots = slotUploads.filter((slot) => slot.nodeId && slot.nodeId !== 'none' && !slot.src && parsedInfo.imageNodes.find((node) => node.id === slot.nodeId)?.emptyValue === undefined)
  if (missingSlots.length) {
    throw new Error(`[ComfyUI] 请先选择或上传：${missingSlots.map((slot) => slot.label).join('、')}`)
  }

  for (const slot of slotUploads) {
    if (!slot.nodeId || slot.nodeId === 'none' || !workflow[slot.nodeId]?.inputs) continue
    if (!slot.src) {
      const emptyValue = parsedInfo.imageNodes.find((node) => node.id === slot.nodeId)?.emptyValue
      if (emptyValue !== undefined) {
        workflow[slot.nodeId].inputs.image = emptyValue
        continue
      }
      throw new Error(`当前工作流需要「${slot.label}」参考图（节点 ${slot.nodeId}），请先在图库中选择`)
    }
    report({ stage: 'upload', message: `正在上传${slot.label}参考图…` })
    workflow[slot.nodeId].inputs.image = await uploadImageToComfy(baseUrl, slot.src, slot.prefix, apiKey)
  }

  for (const node of extraImageNodes) {
    const image = extraImages[node.nodeId]
    if (!image?.url) {
      if (node.optional && node.role === 'character_sheet') workflow[node.nodeId].inputs.image = '无'
      continue
    }
    report({ stage: 'upload', message: `正在上传${node.label}…` })
    workflow[node.nodeId].inputs.image = await uploadImageToComfy(baseUrl, image.url, 'studio_reference', apiKey)
  }

  if (cp.stitchedNodeId && cp.stitchedNodeId !== 'none' && workflow[cp.stitchedNodeId]?.inputs) {
    report({ stage: 'upload', message: '正在上传参考拼图…' })
    const stitchedDataUrl = await stitchRecipeCanvas(recipe, Object.values(extraImages))
    workflow[cp.stitchedNodeId].inputs.image = await uploadImageToComfy(baseUrl, stitchedDataUrl, 'studio_stitched', apiKey)
  }

  // 2. 注入提示词节点
  if (cp.promptNodeId && cp.promptNodeId !== 'none' && workflow[cp.promptNodeId]?.inputs) {
    const inputs = workflow[cp.promptNodeId].inputs
    for (const field of ['prompt', 'text', 'string', 'positive']) {
      if (typeof inputs[field] === 'string') {
        inputs[field] = prompt
        break
      }
    }
  }

  // 3. 随机化种子
  if (cp.randomizeSeed) {
    const nextSeed = Math.floor(Math.random() * 90000000000000) + 1000000
    for (const node of Object.values<any>(workflow)) {
      if (!node?.inputs) continue
      if (typeof node.inputs.seed === 'number') node.inputs.seed = nextSeed
      if (typeof node.inputs.noise_seed === 'number') node.inputs.noise_seed = nextSeed
    }
  }

  // /prompt is not idempotent: never retry an ambiguous submission.
  checkTrackingSignal(params.signal)
  await params.onSubmitting?.({ workflow: JSON.parse(JSON.stringify(workflow)) })
  checkTrackingSignal(params.signal)
  const clientId = `pose_studio_${crypto.randomUUID()}`
  const submittedAt = Date.now()
  report({ stage: 'queue', message: '正在提交工作流…' })
  // Subscribe before submission; HTTP reconciliation covers events received before prompt_id is known.
  const socket = openComfySocket({ baseUrl, clientId }, apiKey)
  try {
    let promptRes: Response
    let promptJson: any
    const submission = new AbortController()
    const abortSubmission = () => submission.abort()
    params.signal?.addEventListener('abort', abortSubmission, { once: true })
    if (params.signal?.aborted) abortSubmission()
    const submissionTimer = setTimeout(abortSubmission, 60000)
    try {
      const headers = new Headers({ 'Content-Type': 'application/json' })
      if (apiKey.trim()) headers.set('Authorization', `Bearer ${apiKey.trim()}`)
      promptRes = await fetch(`${baseUrl}/prompt`, {
        method: 'POST', headers,
        body: JSON.stringify({ prompt: workflow, client_id: clientId }),
        signal: submission.signal,
      })
      promptJson = await readJsonSafe(promptRes)
    } catch { throw new ComfySubmissionUnknownError() } finally {
      clearTimeout(submissionTimer)
      params.signal?.removeEventListener('abort', abortSubmission)
    }
    if (!promptRes.ok) {
      if (promptRes.status >= 500) throw new ComfySubmissionUnknownError()
      throw new ComfySubmissionRejectedError(formatComfyPromptError(promptJson, workflow, promptRes.status), promptRes.status)
    }
    if (typeof promptJson?.prompt_id !== 'string' || !promptJson.prompt_id) throw new ComfySubmissionUnknownError()
    const task: ComfyTaskHandle = { provider: 'comfyui', promptId: promptJson.prompt_id, clientId, baseUrl, submittedAt }
    try { await params.onSubmitted?.(task) } catch {
      throw new ComfyTaskError('[ComfyUI] 任务已提交，但保存恢复记录失败。请保留任务编号后恢复，勿重复提交。', task, 'storage')
    }
    return await trackComfyTask({ task, apiKey, timeoutSec, onProgress: params.onProgress, signal: params.signal }, workflow, socket)
  } finally { socket.close() }
}

export async function generateCharacterImage(params: {
  recipe: RecipeState
  prompt: string
  config: ApiConfig
  onProgress?: (p: GenerationProgress) => void
  onSubmitting?: (prepared?: PreparedComfyGeneration | PreparedPixAiGeneration) => Promise<void>
  onSubmitted?: (task: ComfyTaskHandle | PixAiTaskHandle) => Promise<void>
  signal?: AbortSignal
}): Promise<{ imageUrl: string; modelUsed: string; providerUsed: ImageProviderId }> {
  const { prompt, config, onProgress } = params
  const recipe = effectiveRecipe(params.recipe)
  if (recipe.mode === 'character' && !recipe.character) throw new Error('请先选择或上传角色卡。')
  const provider = config.activeProvider
  const pCfg = config.providers[provider]
  const apiKey = pCfg.apiKey.trim()

  const issue = backgroundReferenceIssue(recipe, config)
  if (issue) throw new Error(issue)
  if (provider !== 'comfyui' && !apiKey) {
    throw new Error(`请先配置 ${PROVIDER_META[provider].name} 的 API Key`)
  }

  if (provider === 'pixai') return generateWithPixAi({ ...params, recipe })

  const rawSources = [
    recipe.character && (recipe.character.原图 || recipe.character.缩略图),
    recipe.portrait && (recipe.portrait.原图 || recipe.portrait.缩略图),
    recipe.costume && (recipe.costume.预览图 || recipe.costume.原图 || recipe.costume.缩略图),
    recipe.pose && poseImagePath(recipe.pose),
    recipe.background?.image,
    ...(recipe.extraImages || []).map((x) => x.url),
    ...(provider === 'comfyui' && recipe.workflowImagesIdentity === workflowIdentity(config.comfyuiParams.workflowJson)
      ? Object.values(recipe.workflowImages || {}).map((image) => image.url) : []),
  ].filter(Boolean) as string[]

  if (!rawSources.length) {
    throw new Error('请先选择或上传至少 1 张参考图')
  }

  const model = pCfg.model === 'custom' ? pCfg.customModel.trim() : pCfg.model
  if (provider !== 'comfyui' && !model) {
    throw new Error('请选择或填写有效的模型名称')
  }

  const baseUrl = (pCfg.baseUrl.trim() || PROVIDER_META[provider].defaultBaseUrl).replace(/\/+$/, '')

  if (provider === 'comfyui') {
    return generateWithComfyUi({ recipe, prompt, config, baseUrl, apiKey, onProgress, onSubmitting: params.onSubmitting, onSubmitted: params.onSubmitted, signal: params.signal })
  }

  // 判断当前请求是否需要转换为本地 Base64：
  // 1) 用户显式选择了 base64 模式
  // 2) 或者勾选了「附带三合一 Canvas 合成图」（本地动态绘制无公网 URL）
  // 3) 或者使用 Gemini Native 原生接口 / OpenAI multipart/form-data 模式
  const needBase64 =
    config.imagePassMode === 'base64' ||
    config.sendStitchedSheet ||
    (provider === 'gemini' && config.geminiParams.endpointMode === 'native') ||
    (provider === 'gpt' && config.gptParams.endpointMode === 'images_edits')

  const sheetOnly = usesBackgroundSheet(recipe, config)
  const imageRefs: string[] = sheetOnly
    ? [await stitchRecipeCanvas(recipe)]
    : await Promise.all(rawSources.map((src) => {
        // Locally bundled backgrounds have no corresponding image on the upstream gallery CDN.
        if (needBase64 || src.startsWith('/img/other-materials/') || (src === recipe.background?.image && !/^https?:\/\//i.test(src))) return srcToPngDataUrl(src)
        return toPublicHttpsUrl(src)
      }))

  const allImageRefs: string[] = config.sendStitchedSheet && !sheetOnly
    ? [...imageRefs, await stitchRecipeCanvas(recipe)]
    : imageRefs

  let res: Response
  let json: any

  // =========================================================================
  // 协议 1: OpenAI GPT Image (gpt-image-2.5 / gpt-image-2 / gpt-image-1.5 / 1)
  // =========================================================================
  if (provider === 'gpt') {
    const g = config.gptParams
    const inputFidelity = getGptInputFidelity(model, g.inputFidelity)
    const v1 = baseUrl.endsWith('/v1') ? baseUrl : `${baseUrl}/v1`

    if (g.endpointMode === 'images_edits_json') {
      // OpenAI 最新 /v1/images/edits JSON 协议：直接传 images: [{ image_url: "https://..." }]，无需上传文件流！
      const payload: Record<string, any> = {
        model,
        prompt,
        images: allImageRefs.map((ref) => ({ image_url: ref })),
      }
      if (g.size !== 'auto') payload.size = g.size
      if (g.quality !== 'auto') payload.quality = g.quality
      if (inputFidelity) payload.input_fidelity = inputFidelity
      if (g.background !== 'auto') payload.background = g.background
      if (g.outputFormat) payload.output_format = g.outputFormat
      if (g.moderation !== 'auto') payload.moderation = g.moderation

      res = await smartFetch(
        `${v1}/images/edits`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(payload),
        },
        config.useProxy
      )
      json = await res.json()
    } else if (g.endpointMode === 'images_edits') {
      // 传统 /v1/images/edits (multipart/form-data 二进制文件上传)
      const fd = new FormData()
      fd.append('model', model)
      fd.append('prompt', prompt)
      allImageRefs.forEach((du, i) => {
        const blob = dataUrlToBlob(du)
        fd.append('image[]', blob, `ref_${i + 1}.${blob.type.split('/')[1]}`)
      })
      if (g.size !== 'auto') fd.append('size', g.size)
      if (g.quality !== 'auto') fd.append('quality', g.quality)
      if (inputFidelity) fd.append('input_fidelity', inputFidelity)
      if (g.background !== 'auto') fd.append('background', g.background)
      if (g.outputFormat) fd.append('output_format', g.outputFormat)
      if (g.moderation !== 'auto') fd.append('moderation', g.moderation)

      res = await smartFetch(
        `${v1}/images/edits`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${apiKey}` },
          body: fd,
        },
        config.useProxy
      )
      json = await res.json()
    } else if (g.endpointMode === 'responses') {
      // OpenAI Responses API (/v1/responses) 支持直接传 HTTPS image_url 或 Base64
      const inputContent = [
        ...allImageRefs.map((ref) => ({ type: 'input_image', image_url: ref })),
        { type: 'input_text', text: prompt },
      ]
      const toolCfg: Record<string, any> = { type: 'image_generation' }
      if (g.size !== 'auto') toolCfg.size = g.size
      if (g.quality !== 'auto') toolCfg.quality = g.quality
      if (g.background !== 'auto') toolCfg.background = g.background
      if (inputFidelity) toolCfg.input_fidelity = inputFidelity
      if (g.outputFormat) toolCfg.output_format = g.outputFormat

      res = await smartFetch(
        `${v1}/responses`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            input: [{ role: 'user', content: inputContent }],
            tools: [toolCfg],
          }),
        },
        config.useProxy
      )
      json = await res.json()
    } else {
      // 兼容中转站 Chat Completions，支持直接传 HTTPS URL
      const content = [
        { type: 'text', text: prompt },
        ...allImageRefs.map((ref) => ({ type: 'image_url', image_url: { url: ref } })),
      ]
      res = await smartFetch(
        `${v1}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content }],
            modalities: ['text', 'image'],
          }),
        },
        config.useProxy
      )
      json = await res.json()
    }
  }
  // =========================================================================
  // 协议 2: Google Gemini 原生 / Nano Banana
  // =========================================================================
  else if (provider === 'gemini') {
    const gm = config.geminiParams
    if (gm.endpointMode === 'native') {
      const root = baseUrl.replace(/\/v1(?:beta)?$/, '')
      const url = `${root}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
      const parts = [
        ...allImageRefs.map((du) => ({
          inlineData: { mimeType: du.slice(5, du.indexOf(';')), data: du.split(',')[1] },
        })),
        { text: prompt },
      ]
      const isGemini3 = model.includes('gemini-3')
      const imageConfig: Record<string, string> = {
        aspectRatio: gm.aspectRatio,
      }
      if (isGemini3 && gm.imageSize) {
        imageConfig.imageSize = gm.imageSize
      }

      res = await smartFetch(
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ role: 'user', parts }],
            generationConfig: {
              responseModalities: ['TEXT', 'IMAGE'],
              imageConfig,
            },
          }),
        },
        config.useProxy
      )
      json = await res.json()
    } else {
      const v1 = baseUrl.endsWith('/v1') ? baseUrl : `${baseUrl}/v1`
      const content = [
        { type: 'text', text: `${prompt}\n(Output aspect ratio: ${gm.aspectRatio}, resolution: ${gm.imageSize})` },
        ...allImageRefs.map((ref) => ({ type: 'image_url', image_url: { url: ref } })),
      ]
      res = await smartFetch(
        `${v1}/chat/completions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [{ role: 'user', content }],
            modalities: ['text', 'image'],
          }),
        },
        config.useProxy
      )
      json = await res.json()
    }
  }
  // =========================================================================
  // 协议 3: 阿里云百炼 Qwen-Image (DashScope multimodal-generation)
  // =========================================================================
  else if (provider === 'qwen') {
    const qw = config.qwenParams
    const endpoint = baseUrl.includes('/services/aigc/')
      ? baseUrl
      : `${baseUrl.replace(/\/api\/v1$/, '')}/api/v1/services/aigc/multimodal-generation/generation`

    // Qwen-Image 原生支持直接传入公网 HTTPS URL 或 Base64 Data URL: {"image": "https://..."}
    const content = [
      ...(recipe.background || recipe.character ? allImageRefs : imageRefs).map((ref) => ({ image: ref })),
      { text: prompt },
    ]

    res = await smartFetch(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          input: {
            messages: [
              {
                role: 'user',
                content,
              },
            ],
          },
          parameters: {
            size: qw.size,
            n: qw.n || 1,
            prompt_extend: qw.promptExtend,
            watermark: qw.watermark,
            ...(qw.negativePrompt.trim() ? { negative_prompt: qw.negativePrompt.trim() } : {}),
          },
        }),
      },
      config.useProxy
    )
    json = await res.json()
  }
  // =========================================================================
  // 协议 4: 字节火山方舟 Doubao Seedream (/api/v3/images/generations)
  // =========================================================================
  else {
    const db = config.doubaoParams
    let endpoint = baseUrl
    if (!endpoint.endsWith('/images/generations')) {
      if (endpoint.endsWith('/api/v3') || endpoint.endsWith('/v1')) {
        endpoint = `${endpoint}/images/generations`
      } else {
        endpoint = `${endpoint}/api/v3/images/generations`
      }
    }

    res = await smartFetch(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          prompt,
          image: (recipe.character || recipe.background || recipe.extraImages?.some((extra) => extra.materialType)) && model.includes('seededit-3') ? allImageRefs[0] : allImageRefs,
          size: db.size,
          sequential_image_generation: db.sequentialImageGeneration,
          watermark: db.watermark,
          response_format: db.responseFormat,
        }),
      },
      config.useProxy
    )
    json = await res.json()
  }

  if (!res.ok) {
    const errMsg =
      json?.error?.message ||
      json?.message ||
      json?.code ||
      `请求失败 (HTTP ${res.status})`
    throw new Error(`[${PROVIDER_META[provider].shortName}] ${errMsg}`)
  }

  const imageUrl = extractUniversalImage(json)
  if (!imageUrl) {
    const fallbackText =
      json?.choices?.[0]?.message?.content ||
      json?.output?.choices?.[0]?.message?.content?.[0]?.text ||
      JSON.stringify(json).slice(0, 260)
    throw new Error(`接口已响应但未解析到图片输出：${fallbackText}`)
  }

  return { imageUrl, modelUsed: model, providerUsed: provider }
}
