import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '..')
const DIST = path.join(ROOT, 'dist')
const SITE_ORIGIN = 'https://role.wedstory.top'
const OG_IMAGE = `${SITE_ORIGIN}/og-cover.jpg`
const TODAY = '2026-11-30'

const ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: 'Role',
  alternateName: 'Role AI 角色参考库与 AI 角色三视图生成器',
  url: `${SITE_ORIGIN}/`,
  logo: {
    '@type': 'ImageObject',
    url: OG_IMAGE,
    width: 1200,
    height: 630,
  },
}

const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE_ORIGIN}/#website`,
  url: `${SITE_ORIGIN}/`,
  name: 'Role',
  alternateName: 'Role AI 角色三视图生成器与角色参考库',
  description:
    'Role 是免费 AI 角色参考库与 AI 角色三视图生成器，支持设置角色图的脸和发型，上传角色图或输入描述，生成人物三视图、表情表、姿势表和完整角色设定，收录 5,898 项参考素材并自带默认生图提示词。',
  inLanguage: ['zh-CN', 'en', 'th'],
  publisher: { '@id': `${SITE_ORIGIN}/#organization` },
}

const WEB_APP = {
  '@type': 'WebApplication',
  '@id': `${SITE_ORIGIN}/#webapp`,
  name: 'Role AI 角色三视图生成器与合成台',
  url: `${SITE_ORIGIN}/studio`,
  applicationCategory: 'DesignApplication',
  operatingSystem: 'Any (Web Browser)',
  browserRequirements: 'Requires JavaScript',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'CNY' },
  featureList: [
    '设置角色图的脸和发型（1,499 张 CC0 1.0 人像、51 款日系发型与 122 组发型细节）',
    'AI 角色三视图生成器：上传角色图或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定',
    '5,898 项本地高清 AI 绘画角色参考素材',
    '98 组 5 视角姿势表参考（490 张，支持 3D 素体白模与深度图 Depth Map 切换）',
    '2,505 套现实与二次元服装穿搭及中英文单品检索',
    '95 组表情表参考与 404 组表情/发型/场景/光影/道具/家具扩展素材',
    '三栏式 AI 角色合成台，内置角色三视图等 12 种视觉风格、画幅与镜头控制（含背面视角）',
    '自带默认生图提示词引擎，选好素材自动生成、实时同步并支持一键复制',
    '兼容 Google Gemini、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 与本地 ComfyUI',
  ],
  inLanguage: ['zh-CN', 'en', 'th'],
  publisher: { '@id': `${SITE_ORIGIN}/#organization` },
}

const CORE_FAQS = [
  {
    q: 'Role 是什么？支持哪些角色设定与三视图生成能力？',
    a: 'Role (https://role.wedstory.top) 是免费开放的 AI 角色参考库与 AI 角色三视图生成器，收录 5,898 项本地高清参考素材：1,000 张原创角色卡、98 组共 490 张 5 视角人体姿势（3D 素体白模与深度图双模式）、2,505 套现实与二次元服装穿搭、1,499 张 CC0 1.0 可商用人像发型参考及 404 组表情/发型/场景/光影/道具/家具素材。支持设置角色图的脸和发型，上传角色图或输入描述，生成人物三视图、表情表、姿势表和完整角色设定。',
  },
  {
    q: '如何设置角色图的脸和发型，生成人物三视图、表情表与姿势表？',
    a: '在 Role 中可先从 1,499 张 CC0 人像与 51 款发型里锁定角色五官与发型，或在 AI 角色三视图生成器中上传角色图、输入描述并搭配服装、5 视角姿势与 95 组表情参考，一键切换「角色三视图」等 12 种风格即可生成人物三视图、表情表、姿势表和完整角色设定。',
  },
  {
    q: '不会写 AI 生图提示词可以直接用吗？',
    a: '可以。Role 三栏 AI 角色合成台自带默认生图提示词引擎，选好人像、服装、姿势或场景素材后会自动生成完整提示词，切换 12 种视觉风格、画幅与镜头时实时同步，并支持一键复制。',
  },
  {
    q: '动作姿势库的 5 视角和深度图有什么区别？',
    a: '每组姿势均提供正面、俯视、仰视、侧面、斜侧 5 个标准视角。3D 素体白模适合 Gemini、GPT Image 等多模态大模型直接理解轮廓，Depth Map 深度图适合 ControlNet 与 ComfyUI 精准控图。',
  },
  {
    q: '支持哪些 AI 生图接口？API Key 安全吗？',
    a: '兼容 Google Gemini (Nano Banana)、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 与本地 ComfyUI 共六大协议。API Key 仅保存在当前浏览器本地，不上传服务端数据库。',
  },
  {
    q: '人像与服装参考素材可以商用吗？',
    a: '人像颜值库的 1,499 张人像（51 款日系发型）基于 CC0 1.0 公共领域协议发布，可合法用于商业与个人创作。服装穿搭库明确标注各来源许可条款，使用时请遵循对应原作者说明。',
  },
]

function breadcrumb(name, routePath) {
  const items = [
    { '@type': 'ListItem', position: 1, name: '图库总览', item: `${SITE_ORIGIN}/` },
  ]
  if (routePath !== '/') {
    items.push({ '@type': 'ListItem', position: 2, name, item: `${SITE_ORIGIN}${routePath}` })
  }
  return {
    '@type': 'BreadcrumbList',
    '@id': `${SITE_ORIGIN}${routePath === '/' ? '/' : routePath}#breadcrumb`,
    itemListElement: items,
  }
}

function faqEntity(idSuffix, items) {
  return {
    '@type': 'FAQPage',
    '@id': `${SITE_ORIGIN}${idSuffix}#faq`,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
}

const HOWTO = {
  '@type': 'HowTo',
  '@id': `${SITE_ORIGIN}/guide#howto`,
  name: '如何使用 Role 设置角色图的脸和发型并生成人物三视图、表情表与姿势表',
  description: '通过四步设置角色图的脸、发型、服装与姿势，上传角色图或输入描述，利用自动同步的默认提示词一键生成人物三视图、表情表、姿势表和完整角色设定。',
  totalTime: 'PT2M',
  step: [
    {
      '@type': 'HowToStep',
      position: 1,
      name: '设置角色图的脸和发型',
      text: '在人像颜值库（1,499 张 CC0 人像、51 款日系发型）中挑选参考，或在合成台直接上传角色图锁定五官与发型。',
      url: `${SITE_ORIGIN}/portraits`,
    },
    {
      '@type': 'HowToStep',
      position: 2,
      name: '筛选角色设定服装穿搭',
      text: '在服装穿搭库（2,505 套现实与二次元服饰）中按分类、标签或中英文关键词挑选服装。',
      url: `${SITE_ORIGIN}/costumes`,
    },
    {
      '@type': 'HowToStep',
      position: 3,
      name: '搭配 5 视角姿势表与表情表参考',
      text: '在动作姿势库选择 98 组 5 视角 3D 素体白模或深度图，并按需补充 95 组表情、122 组发型及场景光影素材。',
      url: `${SITE_ORIGIN}/poses`,
    },
    {
      '@type': 'HowToStep',
      position: 4,
      name: '选择角色三视图风格或输入描述一键生成',
      text: '在 Role AI 角色三视图生成器中切换「角色三视图」等 12 种视觉风格，使用自动同步的默认生图提示词或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定。',
      url: `${SITE_ORIGIN}/studio`,
    },
  ],
}

const PAGES = [
  {
    route: '/',
    breadcrumbName: '图库总览',
    title: 'Role｜AI 角色三视图生成器与角色参考库（脸部·发型·姿势·服装）',
    description:
      'Role 是免费 AI 角色参考库与 AI 角色三视图生成器。自由设置角色图的脸、发型、服装与 5 视角姿势，上传角色图或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定，收录 5,898 项参考素材并自带默认提示词。',
    h1: 'Role｜AI 角色三视图生成器与角色参考库',
    lead: 'Role (https://role.wedstory.top) 是免费开放的 AI 角色参考库与 AI 角色三视图生成器。支持自由设置角色图的脸、发型、服装与 5 视角姿势，上传角色图或输入描述，结合站内 5,898 项本地高清参考素材与自带默认生图提示词，一键生成人物三视图、表情表、姿势表和完整角色设定。',
    highlights: [
      'AI 角色三视图生成器：上传角色图或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定',
      '设置角色图的脸和发型：人像颜值库收录 1,499 张 CC0 1.0 可商用人像与 51 款日系发型，及 122 组发型细节',
      '动作姿势库：98 组 / 490 张，正面/俯视/仰视/侧面/斜侧 5 视角姿势表参考，支持 3D 素体白模与 Depth Map 深度图切换',
      '服装穿搭库：2,505 套角色设定服装（现实穿搭 1,125 套 + 二次元服饰 1,380 套），中英文标签检索与 Prompt 复制',
      '原创角色卡：1,000 张写实与二次元设定卡，支持四种版式创作与角色卡模式合成',
      '其他素材图库：404 组扩展参考（表情表 95 · 发型 122 · 场景 64 · 光影 50 · 道具 32 · 家具 41），自带默认提示词自动同步',
    ],
    faqs: CORE_FAQS.slice(0, 4),
    graph: [ORGANIZATION, WEBSITE, WEB_APP, faqEntity('/', CORE_FAQS.slice(0, 4)), breadcrumb('图库总览', '/')],
  },
  {
    route: '/poses',
    breadcrumbName: '动作姿势库',
    title: '动作姿势库（98 组 5 视角姿势表参考 · 白模/深度图）｜Role',
    description:
      '收录 98 组共 490 张人体姿势表参考，提供正面、俯视、仰视、侧面、斜侧 5 视角切换与 3D 素体白模/深度图双模式，助你快速生成一致的角色姿势表与完整角色设定。',
    h1: '动作姿势库（98 组 5 视角姿势表参考 · 3D 素体白模与深度图）',
    lead: '共收录 98 组动作姿势（合计 490 张高清参考图），每组提供正面、俯视、仰视、侧面、斜侧 5 个标准机位视角，一键切换 3D 素体白模与 Depth Map 深度图，助力 AI 角色姿势表、人物三视图与完整角色设定创作。',
    highlights: [
      '覆盖站立、坐姿、跪姿、动态动作、双臂姿态等多种人体透视姿势表分类',
      '支持在图库卡片与合成台内直接一键切换正面、俯视、仰视、侧面、斜侧 5 视角',
      '素体白模模式适合 Gemini / GPT Image 等多模态大模型，深度图模式适合 ControlNet Depth 与 ComfyUI',
    ],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_ORIGIN}/poses#webpage`,
        url: `${SITE_ORIGIN}/poses`,
        name: '动作姿势库（98 组 5 视角姿势表参考 · 白模/深度图）',
        description: '98 组共 490 张 5 视角人体姿势表参考图库，支持 3D 素体白模与 Depth Map 深度图双模式。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        mainEntity: { '@id': `${SITE_ORIGIN}/poses#dataset` },
      },
      {
        '@type': 'Dataset',
        '@id': `${SITE_ORIGIN}/poses#dataset`,
        name: 'Role 5 视角人体姿势表参考数据集',
        description: '包含 98 组共 490 张 5 视角（正面、俯视、仰视、侧面、斜侧）3D 素体白模与深度图参考素材。',
        url: `${SITE_ORIGIN}/poses`,
        isAccessibleForFree: true,
        creator: { '@id': `${SITE_ORIGIN}/#organization` },
        keywords: ['姿势表', '人体姿势参考', '3D 素体白模', 'Depth Map 深度图', '5 视角姿势', '完整角色设定'],
      },
      breadcrumb('动作姿势库', '/poses'),
    ],
  },
  {
    route: '/costumes',
    breadcrumbName: '服装穿搭库',
    title: '服装穿搭库（2,505 套角色设定服装 · 现实与二次元）｜Role',
    description:
      '收录 2,505 套服装穿搭参考（现实穿搭 1,125 套 + 二次元服饰 1,380 套），支持按来源、风格分类与中英文标签检索，方便打造人物三视图与完整角色设定服装方案。',
    h1: '服装穿搭库（2,505 套角色设定服装 · 现实穿搭与二次元服饰）',
    lead: '汇总 2,505 套高质量角色穿搭参考，其中现实日常与历史穿搭 1,125 套、二次元与动漫风格服饰 1,380 套。支持按来源、分类、单品与颜色标签中英文检索，并提供英文 Prompt 一键复制。',
    highlights: [
      '现实服装 1,125 套（含日常时尚穿搭与 Shisei CC0 历史服饰）',
      '二次元服饰 1,380 套（含动漫校服、幻想礼服、战斗服、机能与日系角色设定装束）',
      '每套穿搭附带中英文单品与颜色标签，一键加入 Role 合成台生成人物三视图与完整角色设定',
    ],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_ORIGIN}/costumes#webpage`,
        url: `${SITE_ORIGIN}/costumes`,
        name: '服装穿搭库（2,505 套角色设定服装 · 现实与二次元）',
        description: '2,505 套现实与二次元服装穿搭参考图库，支持双语检索与英文 Prompt 复制。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        mainEntity: { '@id': `${SITE_ORIGIN}/costumes#dataset` },
      },
      {
        '@type': 'Dataset',
        '@id': `${SITE_ORIGIN}/costumes#dataset`,
        name: 'Role 角色设定服装参考数据集',
        description: '收录 2,505 套服装穿搭参考（现实穿搭 1,125 套、二次元服饰 1,380 套），附带双语单品标签与英文提示词。',
        url: `${SITE_ORIGIN}/costumes`,
        isAccessibleForFree: true,
        creator: { '@id': `${SITE_ORIGIN}/#organization` },
        keywords: ['完整角色设定', 'AI 服装参考', '二次元服装', '现实穿搭图库', '人物三视图服装'],
      },
      breadcrumb('服装穿搭库', '/costumes'),
    ],
  },
  {
    route: '/portraits',
    breadcrumbName: '人像颜值库',
    title: '人像颜值库（设置角色图的脸与 51 款发型 · 1,499 张 CC0）｜Role',
    description:
      '收录 1,499 张 CC0 1.0 可商用人像与 51 款日系发型参考，帮你精准设置角色图的脸与发型特征，保持人物三视图、表情表与多场景出图的高度面部一致性。',
    h1: '人像颜值库（设置角色图的脸与 51 款发型 · 1,499 张 CC0 人像）',
    lead: '收录 1,499 张基于 CC0 1.0 公共领域协议（可商用）的高清人像与 51 款日系发型参考。自由挑选并设置角色图的脸和发型特征，保持人物三视图、表情表、姿势表与完整角色设定的高度五官一致性。',
    highlights: [
      '全部 1,499 张人像基于 CC0 1.0 公共领域协议，支持合法个人与商业项目参考',
      '支持按正脸参考、造型氛围、发长（短发/中发/中长发/长发）与 51 款发型精准设置角色图的脸与发型',
      '锁定角色面部与发型特征，解决多视角三视图与表情表脸部跑偏难题',
    ],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_ORIGIN}/portraits#webpage`,
        url: `${SITE_ORIGIN}/portraits`,
        name: '人像颜值库（设置角色图的脸与 51 款发型 · 1,499 张 CC0）',
        description: '1,499 张 CC0 1.0 公共领域人像与 51 款日系发型参考图库，精准设置角色图的脸和发型。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        mainEntity: { '@id': `${SITE_ORIGIN}/portraits#dataset` },
      },
      {
        '@type': 'Dataset',
        '@id': `${SITE_ORIGIN}/portraits#dataset`,
        name: 'Role CC0 角色脸部与发型参考数据集',
        description: '1,499 张 CC0 1.0 公共领域人像参考，覆盖 51 款日系发型与 4 类发长，用于设置角色图的脸和发型。',
        url: `${SITE_ORIGIN}/portraits`,
        license: 'https://creativecommons.org/publicdomain/zero/1.0/',
        isAccessibleForFree: true,
        creator: { '@id': `${SITE_ORIGIN}/#organization` },
        keywords: ['设置角色图的脸', '角色发型', 'CC0 人像参考', '日系发型图库', '人物一致性参考'],
      },
      breadcrumb('人像颜值库', '/portraits'),
    ],
  },
  {
    route: '/characters',
    breadcrumbName: '原创角色卡',
    title: '原创角色卡库（1,000 张角色设定图）｜Role',
    description: '按分类、画风和性别浏览 1,000 张原创角色卡。查看人物三视图、穿搭和配色，将角色带入合成台或用现有设定制作新卡。',
    h1: '原创角色卡库（1,000 张角色设定图）',
    lead: '按分类、画风和性别浏览 1,000 张原创角色卡。查看人物三视图、穿搭和配色，将角色带入合成台或用现有设定制作新卡。',
    highlights: ['13 个分类，919 张写实卡和 81 张二次元卡', '选卡后搭配姿势和场景，按需更换服装'],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_ORIGIN}/characters#webpage`,
        url: `${SITE_ORIGIN}/characters`,
        name: '原创角色卡库（1,000 张角色设定图）',
        description: '按分类、画风和性别浏览 1,000 张原创角色卡。查看人物三视图、穿搭和配色，将角色带入合成台或用现有设定制作新卡。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      },
      breadcrumb('原创角色卡', '/characters'),
    ],
  },
  {
    route: '/character-studio',
    breadcrumbName: '角色卡创作台',
    title: '角色卡创作台（四种设定图版式）｜Role',
    description: '选择套装参考卡、白底六格、灰棚四格或经典设定表，用文字设定或参考图制作角色卡。支持中英文提示词、下载和本地历史。',
    h1: '角色卡创作台（四种设定图版式）',
    lead: '选择套装参考卡、白底六格、灰棚四格或经典设定表，用文字设定或参考图制作角色卡。支持中英文提示词、下载和本地历史。',
    highlights: ['自定义外观、发型、服装与配色', '支持输入文字或添加最多四张参考图，生成后可送入合成台'],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}/character-studio#webpage`,
        url: `${SITE_ORIGIN}/character-studio`,
        name: '角色卡创作台（四种设定图版式）',
        description: '选择套装参考卡、白底六格、灰棚四格或经典设定表，用文字设定或参考图制作角色卡。支持中英文提示词、下载和本地历史。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      },
      breadcrumb('角色卡创作台', '/character-studio'),
    ],
  },
  {
    route: '/backgrounds',
    breadcrumbName: '其他素材图库',
    title: '其他素材图库（95 组表情表·122 组发型·场景光影道具）｜Role',
    description:
      '收录 404 组扩展参考素材，涵盖表情表参考 95 组、发型细节 122 组、场景 64 组、光影 50 组、道具 32 组与家具 41 组，选中加入配方后自动同步默认生图提示词。',
    h1: '其他素材图库（95 组表情表、122 组发型及场景光影道具参考）',
    lead: '共收录 404 组多视角扩展参考素材，细分为表情表参考（95 组）、发型细节（122 组）、场景（64 组）、光影（50 组）、道具（32 组）与家具（41 组）六大类别。加入配方后自动同步至默认生图提示词，完善人物表情表与完整角色设定。',
    highlights: [
      '表情表参考 95 组：覆盖开心、大笑、严肃、害羞、惊讶、困惑、搞怪等 14 种细分情绪',
      '发型细节 122 组：精细设置发色、刘海、瞳色、瞳型与发饰',
      '场景 64 组 + 光影 50 组 + 道具 32 组 + 家具 41 组：快速丰富完整角色设定氛围',
    ],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'CollectionPage',
        '@id': `${SITE_ORIGIN}/backgrounds#webpage`,
        url: `${SITE_ORIGIN}/backgrounds`,
        name: '其他素材图库（95 组表情表·122 组发型·场景光影道具）',
        description: '404 组 AI 绘画扩展素材参考库，涵盖表情表、发型、场景、光影、道具与家具。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        mainEntity: { '@id': `${SITE_ORIGIN}/backgrounds#dataset` },
      },
      {
        '@type': 'Dataset',
        '@id': `${SITE_ORIGIN}/backgrounds#dataset`,
        name: 'Role 表情表、发型与场景元素参考数据集',
        description: '包含表情 95、发型 122、场景 64、光影 50、道具 32、家具 41 共 404 组扩展参考素材。',
        url: `${SITE_ORIGIN}/backgrounds`,
        isAccessibleForFree: true,
        creator: { '@id': `${SITE_ORIGIN}/#organization` },
        keywords: ['表情表', '角色发型设置', '场景背景参考', '人像光影参考', '完整角色设定'],
      },
      breadcrumb('其他素材图库', '/backgrounds'),
    ],
  },
  {
    route: '/studio',
    breadcrumbName: 'AI 角色合成台',
    title: 'AI 角色三视图生成器与合成台（人物三视图·表情表·姿势表）｜Role',
    description:
      'Role 三栏 AI 角色合成台与 AI 角色三视图生成器：支持设置角色图的脸和发型，上传角色图或输入描述，一键生成人物三视图、表情表、姿势表与完整角色设定，自带默认提示词与 12 种风格。',
    h1: 'Role AI 角色三视图生成器与合成台（人物三视图 · 表情表 · 姿势表）',
    lead: '三栏式 AI 角色合成工作台与 AI 角色三视图生成器：自由设置角色图的脸、发型、服装与 5 视角姿势，支持上传角色图或输入描述，内置「角色三视图」等 12 种视觉风格与自带默认生图提示词自动同步，一键生成人物三视图、表情表、姿势表和完整角色设定。',
    highlights: [
      '上传角色图或输入描述，自由设置角色图的脸与发型，一键生成人物三视图、表情表、姿势表和完整角色设定',
      '内置 12 种视觉风格（含角色三视图、游戏原画、动漫插画、照片质感、3D 手办等）与背面/全身/特写等镜头控制',
      '姿势槽位支持原地一键切换 5 视角，自带默认生图提示词自动同步、一键复制及滑块对比参考',
    ],
    graph: [ORGANIZATION, WEBSITE, WEB_APP, HOWTO, breadcrumb('AI 角色合成台', '/studio')],
  },
  {
    route: '/guide',
    breadcrumbName: '使用说明',
    title: '使用说明与角色设定指南（人物三视图·表情表·姿势表教程）｜Role',
    description:
      '了解如何在 Role 中设置角色图的脸与发型、上传角色图或输入描述生成人物三视图、表情表、姿势表和完整角色设定，附 6 大 AI 生图引擎对比表与授权常见问题。',
    h1: 'Role 使用说明与角色设定指南（人物三视图 · 表情表 · 姿势表）',
    lead: '系统介绍如何在 Role 中设置角色图的脸和发型，通过上传角色图或输入描述结合 5,898 项参考素材生成人物三视图、表情表、姿势表和完整角色设定，并提供六大 AI 生图引擎对比表与常见问题解答。',
    highlights: [
      '四步角色设定流程：设置角色图的脸和发型 → 筛选服装 → 搭配 5 视角姿势表与表情表 → 生成人物三视图与完整角色设定',
      '兼容 Google Gemini、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 与本地 ComfyUI 六大引擎',
      '全站无账号体系，API Key 与生成记录仅存储于用户本地浏览器',
    ],
    faqs: CORE_FAQS,
    includeEngineTable: true,
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'TechArticle',
        '@id': `${SITE_ORIGIN}/guide#article`,
        headline: 'Role 使用说明：如何设置角色图的脸与发型并生成人物三视图、表情表与姿势表',
        description: '完整介绍 Role AI 角色三视图生成器四步流程、默认生图提示词机制、六大生图引擎对比与授权条款。',
        url: `${SITE_ORIGIN}/guide`,
        datePublished: '2026-10-27',
        dateModified: TODAY,
        inLanguage: 'zh-CN',
        author: { '@id': `${SITE_ORIGIN}/#organization` },
        publisher: { '@id': `${SITE_ORIGIN}/#organization` },
      },
      HOWTO,
      faqEntity('/guide', CORE_FAQS),
      breadcrumb('使用说明', '/guide'),
    ],
  },
  {
    route: '/settings',
    breadcrumbName: 'API 接口配置',
    title: 'API 接口配置（Gemini · GPT · Qwen · Doubao · ComfyUI）｜Role',
    description:
      '为 Role 配置 Google Gemini、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 或本地 ComfyUI 接口与代理设置；所有 API Key 仅保存在本地浏览器。',
    h1: 'API 接口配置（Role 兼容 6 大云端与本地生图引擎）',
    lead: '为 Role 自由配置 Google Gemini (Nano Banana)、OpenAI GPT Image、阿里云百炼 (Qwen)、火山方舟 (Doubao)、PixAI 及本地 ComfyUI 连接地址、模型 ID、URL/Base64 传参方式与同源 CORS 代理。所有 API Key 仅保存在当前浏览器本地。',
    highlights: [
      '支持 6 大生图协议一键切换，支持自定义 Base URL 与中转兼容接口',
      '内置同源 /api/proxy 代理选项，自动解决 Qwen、Doubao 与 PixAI 浏览器跨域限制',
      '本地 ComfyUI 支持自动端口识别（8000 / 8188）与 /comfy 代理连接',
    ],
    graph: [
      ORGANIZATION,
      WEBSITE,
      {
        '@type': 'WebPage',
        '@id': `${SITE_ORIGIN}/settings#webpage`,
        url: `${SITE_ORIGIN}/settings`,
        name: 'API 接口配置',
        description: '为 Role 配置 Gemini、GPT Image、Qwen、Doubao、PixAI 与本地 ComfyUI 接口，密钥仅存于本地浏览器。',
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
      },
      breadcrumb('API 接口配置', '/settings'),
    ],
  },
]

function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function buildPrerenderedShell(page) {
  const navLinks = [
    ['/', '图库总览'],
    ['/poses', '动作姿势库'],
    ['/costumes', '服装穿搭库'],
    ['/portraits', '人像颜值库'],
    ['/characters', '原创角色卡'],
    ['/character-studio', '角色卡创作台'],
    ['/backgrounds', '其他素材图库'],
    ['/studio', 'AI 角色合成台'],
    ['/guide', '使用说明'],
    ['/settings', 'API 接口配置'],
  ]
    .map(([href, label]) => `<a href="${href}" style="color:inherit;text-decoration:none">${escHtml(label)}</a>`)
    .join(' · ')

  const highlightsHtml = page.highlights
    .map((line) => `<li>${escHtml(line)}</li>`)
    .join('')

  const engineTableHtml = page.includeEngineTable
    ? `
      <section style="margin-top:24px">
        <h2>支持的 6 大 AI 生图引擎对比</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px">
          <thead>
            <tr>
              <th style="text-align:left;padding:8px;border-bottom:1px solid #e5e7eb">生图引擎</th>
              <th style="text-align:left;padding:8px;border-bottom:1px solid #e5e7eb">接口协议</th>
              <th style="text-align:left;padding:8px;border-bottom:1px solid #e5e7eb">代表模型</th>
              <th style="text-align:left;padding:8px;border-bottom:1px solid #e5e7eb">参考图能力</th>
            </tr>
          </thead>
          <tbody>
            <tr><td style="padding:8px">Google Gemini</td><td style="padding:8px">Gemini Native</td><td style="padding:8px">gemini-3.1-flash-image-preview</td><td style="padding:8px">人像+服装+姿势+场景+拼图</td></tr>
            <tr><td style="padding:8px">OpenAI GPT Image</td><td style="padding:8px">OpenAI /v1/images/edits</td><td style="padding:8px">gpt-image-1 / gpt-image-1.5</td><td style="padding:8px">URL/Base64 高保真多参考图</td></tr>
            <tr><td style="padding:8px">阿里云百炼 (Qwen)</td><td style="padding:8px">DashScope Multimodal</td><td style="padding:8px">qwen-image-edit / wan2.6-image</td><td style="padding:8px">多参考图与中文编辑</td></tr>
            <tr><td style="padding:8px">火山方舟 (Doubao)</td><td style="padding:8px">Volcengine Ark Seedream</td><td style="padding:8px">doubao-seedream-4-5</td><td style="padding:8px">多参考图融合</td></tr>
            <tr><td style="padding:8px">PixAI</td><td style="padding:8px">PixAI Generation API</td><td style="padding:8px">Tsubaki.3 / Tsubaki.3 Flash</td><td style="padding:8px">人像+服装+姿势三图上传</td></tr>
            <tr><td style="padding:8px">本地 ComfyUI</td><td style="padding:8px">HTTP + WebSocket</td><td style="padding:8px">自定义 API 工作流 JSON</td><td style="padding:8px">自动节点绑定</td></tr>
          </tbody>
        </table>
      </section>`
    : ''

  const faqHtml = page.faqs
    ? `
      <section style="margin-top:24px">
        <h2>常见问题解答 (FAQ)</h2>
        ${page.faqs
          .map(
            (item) =>
              `<article style="margin:12px 0"><h3>${escHtml(item.q)}</h3><p>${escHtml(item.a)}</p></article>`
          )
          .join('')}
      </section>`
    : ''

  return `<div data-prerendered="true" style="min-height:100svh;display:flex;flex-direction:column;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;line-height:1.65;color:#18181b;background:#ffffff">
  <header style="border-bottom:1px solid #ececee;padding:16px 24px">
    <nav aria-label="站内导航" style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;font-size:14px">
      <strong><a href="/" style="color:inherit;text-decoration:none">Role</a></strong>
      <span>${navLinks}</span>
    </nav>
  </header>
  <main id="main-content" style="max-width:1200px;width:100%;margin:0 auto;padding:32px 24px;flex:1">
    <h1 style="font-size:28px;line-height:1.3;margin:0 0 12px">${escHtml(page.h1)}</h1>
    <p style="font-size:15px;color:#52525b;max-width:860px;margin:0 0 20px">${escHtml(page.lead)}</p>
    <section>
      <h2 style="font-size:18px;margin:0 0 10px">核心亮点与数据</h2>
      <ul style="padding-left:20px;margin:0;color:#3f3f46;font-size:14px">${highlightsHtml}</ul>
    </section>
    ${engineTableHtml}
    ${faqHtml}
  </main>
  <footer style="border-top:1px solid #ececee;padding:24px;font-size:13px;color:#71717a">
    <div style="max-width:1200px;margin:0 auto;display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between">
      <span>© 2026 Role · role.wedstory.top · AI 角色三视图生成器与 5,898 项参考素材（人像遵循 CC0 1.0，API Key 仅保存在本地浏览器）</span>
      <span><a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a> · <a href="/sitemap.xml">sitemap.xml</a></span>
    </div>
  </footer>
</div>`
}

function renderHtml(template, page) {
  const canonical = `${SITE_ORIGIN}${page.route === '/' ? '/' : page.route}`
  const jsonLd = JSON.stringify({ '@context': 'https://schema.org', '@graph': page.graph }, null, 2)

  let html = template
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escHtml(page.title)}</title>`)
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${escHtml(page.description)}">`
  )
  html = html.replace(
    /<link rel="canonical" href="[^"]*">/,
    `<link rel="canonical" href="${canonical}">`
  )
  html = html.replace(
    /(<link rel="alternate" hreflang="[^"]*" href=")[^"]*(">)/g,
    `$1${canonical}$2`
  )
  html = html.replace(
    /<meta property="og:title" content="[^"]*">/,
    `<meta property="og:title" content="${escHtml(page.title)}">`
  )
  html = html.replace(
    /<meta property="og:description" content="[^"]*">/,
    `<meta property="og:description" content="${escHtml(page.description)}">`
  )
  html = html.replace(
    /<meta property="og:url" content="[^"]*">/,
    `<meta property="og:url" content="${canonical}">`
  )
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*">/,
    `<meta name="twitter:title" content="${escHtml(page.title)}">`
  )
  html = html.replace(
    /<meta name="twitter:description" content="[^"]*">/,
    `<meta name="twitter:description" content="${escHtml(page.description)}">`
  )
  html = html.replace(
    /<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/,
    `<script type="application/ld+json" data-seo-jsonld="true">\n${jsonLd}\n</script>`
  )
  html = html.replace(
    /<div id="root"><\/div>/,
    `<div id="root">${buildPrerenderedShell(page)}</div>`
  )
  return html
}

function main() {
  const indexPath = path.join(DIST, 'index.html')
  if (!fs.existsSync(indexPath)) {
    throw new Error(`Missing ${indexPath}. Run vite build first.`)
  }
  const template = fs.readFileSync(indexPath, 'utf8')

  for (const page of PAGES) {
    const rendered = renderHtml(template, page)
    if (page.route === '/') {
      fs.writeFileSync(indexPath, rendered, 'utf8')
    } else {
      const dir = path.join(DIST, page.route.replace(/^\//, ''))
      fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(path.join(dir, 'index.html'), rendered, 'utf8')
    }
  }

  // Copy root SEO & GEO discovery assets into dist/ so dist/ is deploy-ready
  for (const file of ['robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'site.webmanifest', 'og-cover.jpg']) {
    const src = path.join(ROOT, file)
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(DIST, file))
    }
  }

  console.log(`[seo-prerender] Generated ${PAGES.length} prerendered route HTML pages and copied GEO/SEO assets into dist/`)
}

main()
