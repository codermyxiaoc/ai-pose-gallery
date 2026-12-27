import { useEffect } from 'react'
import type { Lang } from '@/i18n'

export const SITE_ORIGIN = 'https://role.wedstory.top'
export const SITE_NAME = 'Role'
export const OG_IMAGE_URL = `${SITE_ORIGIN}/og-cover.jpg`

interface LocalizedSeoMeta {
  title: string
  description: string
}

interface RouteSeoEntry {
  path: string
  zh: LocalizedSeoMeta
  en: LocalizedSeoMeta
  th: LocalizedSeoMeta
}

export const ROUTE_SEO: Record<string, RouteSeoEntry> = {
  '/': {
    path: '/',
    zh: {
      title: 'Role｜AI 角色三视图生成器与角色参考库（脸部·发型·姿势·服装）',
      description:
        'Role 是免费 AI 角色参考库与 AI 角色三视图生成器。自由设置角色图的脸、发型、服装与 5 视角姿势，上传角色图或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定，收录 5,898 项参考素材并自带默认提示词。',
    },
    en: {
      title: 'Role | AI Character Turnaround Sheet Generator & Reference Library',
      description:
        'Role is a free AI character reference library and turnaround sheet generator. Customize character faces and hairstyles, upload a character image or enter a description to create turnaround sheets, expression sheets, pose sheets, and complete character designs.',
    },
    th: {
      title: 'Role | เครื่องมือสร้างชีตตัวละคร AI 3 มุมมองและคลังภาพอ้างอิง',
      description:
        'Role คลังภาพอ้างอิงตัวละคร AI ฟรีและเครื่องมือสร้างภาพ 3 มุมมอง ตั้งค่าใบหน้าและทรงผม อัปโหลดภาพตัวละครหรือพิมพ์คำอธิบาย เพื่อสร้างชีต 3 มุมมอง ตารางสีหน้า ตารางท่าโพส และคอนเซปต์ตัวละครครบชุด',
    },
  },
  '/poses': {
    path: '/poses',
    zh: {
      title: '动作姿势库（98 组 5 视角姿势表参考 · 白模/深度图）｜Role',
      description:
        '收录 98 组共 490 张人体姿势表参考，提供正面、俯视、仰视、侧面、斜侧 5 视角切换与 3D 素体白模/深度图双模式，助你快速生成一致的角色姿势表与完整角色设定。',
    },
    en: {
      title: 'Pose Gallery (98 5-Angle Pose Sheet References) | Role',
      description:
        'Browse 490 human pose sheet references across 98 groups with instant 5-angle switching in 3D clay white model and Depth Map modes for character sheets.',
    },
    th: {
      title: 'คลังท่าโพส (ตารางท่าโพส 5 มุมมอง 98 ชุด) | Role',
      description:
        'รวมภาพอ้างอิงท่าโพส 490 ภาพ (98 ชุด) สลับได้ 5 มุมมอง รองรับทั้งโหมดโมเดลขาว 3D และ Depth Map สำหรับสร้างตารางท่าโพสตัวละคร',
    },
  },
  '/costumes': {
    path: '/costumes',
    zh: {
      title: '服装穿搭库（2,505 套角色设定服装 · 现实与二次元）｜Role',
      description:
        '收录 2,505 套服装穿搭参考（现实穿搭 1,125 套 + 二次元服饰 1,380 套），支持按来源、风格分类与中英文标签检索，方便打造人物三视图与完整角色设定服装方案。',
    },
    en: {
      title: 'Costume Gallery (2,505 Character Design Outfits) | Role',
      description:
        'Explore 2,505 curated realistic and anime character outfits with bilingual tags, multi-view previews, and one-click English prompt copying.',
    },
    th: {
      title: 'คลังชุดและแฟชั่น (2,505 ชุดออกแบบตัวละคร) | Role',
      description:
        'รวมชุดอ้างอิง 2,505 ชุด (สมจริง 1,125 ชุด + อนิเมะ 1,380 ชุด) พร้อมแท็กสองภาษาและคัดลอกพรอมต์ในคลิกเดียว',
    },
  },
  '/portraits': {
    path: '/portraits',
    zh: {
      title: '人像颜值库（设置角色图的脸与 51 款发型 · 1,499 张 CC0）｜Role',
      description:
        '收录 1,499 张 CC0 1.0 可商用人像与 51 款日系发型参考，帮你精准设置角色图的脸与发型特征，保持人物三视图、表情表与多场景出图的高度面部一致性。',
    },
    en: {
      title: 'Portrait Gallery (1,499 CC0 Faces & 51 Hairstyles) | Role',
      description:
        '1,499 CC0 1.0 public-domain portraits across 51 Japanese hairstyles to set consistent character faces and hair for turnaround sheets and expression sheets.',
    },
    th: {
      title: 'คลังภาพบุคคล CC0 (ตั้งค่าใบหน้าและ 51 ทรงผม) | Role',
      description:
        'ภาพอ้างอิงใบหน้าและทรงผม 1,499 ภาพภายใต้ CC0 1.0 ใช้กำหนดใบหน้าและทรงผมตัวละครให้คงที่ทุกมุมมอง',
    },
  },
  '/characters': {
    path: '/characters',
    zh: {
      title: '原创角色卡库（1,000 张角色设定图）｜Role',
      description: '按分类、画风和性别浏览 1,000 张原创角色卡。查看人物三视图、穿搭和配色，将角色带入合成台或用现有设定制作新卡。',
    },
    en: {
      title: 'Original Character Cards | Role',
      description: 'Search 1,000 original character sheets by category, style and gender. Preview outfits and palettes, then use a card in the studio.',
    },
    th: {
      title: 'คลังการ์ดตัวละครต้นฉบับ | Role',
      description: 'ค้นหาการ์ดตัวละครต้นฉบับ 1,000 ใบตามหมวดหมู่ สไตล์ และเพศ ดูชุดและจานสีแล้วส่งต่อไปยังสตูดิโอ',
    },
  },
  '/character-studio': {
    path: '/character-studio',
    zh: {
      title: '角色卡创作台（四种设定图版式）｜Role',
      description: '选择套装参考卡、白底六格、灰棚四格或经典设定表，用文字设定或参考图制作角色卡。支持中英文提示词、下载和本地历史。',
    },
    en: {
      title: 'Character Card Creator | Role',
      description: 'Design character sheets in four layouts using text or image references. Edit bilingual prompts, download sheets and reuse past designs.',
    },
    th: {
      title: 'สตูดิโอสร้างการ์ดตัวละคร | Role',
      description: 'สร้างการ์ดตัวละครจากข้อความหรือรูปอ้างอิง เลือกได้ 4 รูปแบบ แก้ไขพรอมต์สองภาษา ดาวน์โหลดและใช้ผลลัพธ์ซ้ำได้',
    },
  },
  '/backgrounds': {
    path: '/backgrounds',
    zh: {
      title: '其他素材图库（95 组表情表·122 组发型·场景光影道具）｜Role',
      description:
        '收录 404 组扩展参考素材，涵盖表情表参考 95 组、发型细节 122 组、场景 64 组、光影 50 组、道具 32 组与家具 41 组，选中加入配方后自动同步默认生图提示词。',
    },
    en: {
      title: 'Other Materials (95 Expressions, 122 Hairstyles & Scenes) | Role',
      description:
        '404 extra reference sets covering expression sheets (95), hairstyles (122), scenes (64), lighting (50), props (32), and furniture (41) with automatic prompt sync.',
    },
    th: {
      title: 'คลังวัสดุเสริม (สีหน้า 95 ทรงผม 122 ฉาก แสง อุปกรณ์) | Role',
      description:
        'วัสดุอ้างอิงเสริม 404 ชุด ครอบคลุมตารางสีหน้า ทรงผม ฉาก แสงเงา อุปกรณ์ และเฟอร์นิเจอร์ ซิงก์เข้าพรอมต์อัตโนมัติ',
    },
  },
  '/studio': {
    path: '/studio',
    zh: {
      title: 'AI 角色三视图生成器与合成台（人物三视图·表情表·姿势表）｜Role',
      description:
        'Role 三栏 AI 角色合成台与 AI 角色三视图生成器：支持设置角色图的脸和发型，上传角色图或输入描述，一键生成人物三视图、表情表、姿势表与完整角色设定，自带默认提示词与 12 种风格。',
    },
    en: {
      title: 'AI Character Sheet & Studio Generator (Turnaround, Expressions, Poses) | Role',
      description:
        'Role three-column AI character studio: set character faces and hairstyles, upload a reference image or prompt to generate turnaround sheets, expression sheets, pose sheets, and complete character sheets.',
    },
    th: {
      title: 'สตูดิโอและตัวสร้างชีตตัวละคร AI (3 มุมมอง · สีหน้า · ท่าโพส) | Role',
      description:
        'สตูดิโอสร้างตัวละคร Role แบบ 3 คอลัมน์ ตั้งค่าใบหน้าและทรงผม อัปโหลดภาพหรือพิมพ์คำอธิบาย เพื่อสร้างชีต 3 มุมมอง ตารางสีหน้า และตารางท่าโพส',
    },
  },
  '/guide': {
    path: '/guide',
    zh: {
      title: '使用说明与角色设定指南（人物三视图·表情表·姿势表教程）｜Role',
      description:
        '了解如何在 Role 中设置角色图的脸与发型、上传角色图或输入描述生成人物三视图、表情表、姿势表和完整角色设定，附 6 大 AI 生图引擎对比表与授权常见问题。',
    },
    en: {
      title: 'User Guide & FAQ (Character Turnaround, Expressions & 6 AI Engines) | Role',
      description:
        'Learn how to set character faces and hairstyles, upload references or descriptions to create turnaround sheets, expression sheets, pose sheets, and compare 6 AI engines in Role.',
    },
    th: {
      title: 'คู่มือการใช้งานและสร้างชีตตัวละคร (6 บริการ AI & FAQ) | Role',
      description:
        'เรียนรู้วิธีตั้งค่าใบหน้าและทรงผม สร้างชีต 3 มุมมอง ตารางสีหน้า ตารางท่าโพส พร้อมตารางเทียบ 6 บริการ AI และคำถามที่พบบ่อย',
    },
  },
  '/settings': {
    path: '/settings',
    zh: {
      title: 'API 接口配置（Gemini · GPT · Qwen · Doubao · ComfyUI）｜Role',
      description:
        '为 Role 配置 Google Gemini、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 或本地 ComfyUI 接口与代理设置；所有 API Key 仅保存在本地浏览器。',
    },
    en: {
      title: 'API Settings (Gemini, GPT Image, Qwen, Doubao, ComfyUI) | Role',
      description:
        'Configure Google Gemini, OpenAI GPT Image, Qwen, Doubao, PixAI, or local ComfyUI endpoints for Role. All API keys stay strictly in your browser.',
    },
    th: {
      title: 'ตั้งค่า API (Gemini · GPT · Qwen · Doubao · ComfyUI) | Role',
      description:
        'ตั้งค่าการเชื่อมต่อ Google Gemini, OpenAI GPT Image, Qwen, Doubao, PixAI หรือ ComfyUI สำหรับ Role โดยคีย์ทั้งหมดเก็บในเบราว์เซอร์ของคุณเท่านั้น',
    },
  },
}

const OG_LOCALE: Record<Lang, string> = {
  zh: 'zh_CN',
  en: 'en_US',
  th: 'th_TH',
}

function setMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!el) {
    el = document.createElement('link')
    el.setAttribute('rel', rel)
    document.head.appendChild(el)
  }
  el.setAttribute('href', href)
}

export function useRouteSeo(pathname: string, lang: Lang) {
  useEffect(() => {
    const cleanPath = pathname.replace(/\/$/, '') || '/'
    const entry = ROUTE_SEO[cleanPath] ?? ROUTE_SEO['/']
    const meta = entry[lang] ?? entry.zh
    const canonicalUrl = `${SITE_ORIGIN}${entry.path === '/' ? '/' : entry.path}`

    document.title = meta.title
    setMeta('meta[name="description"]', 'name', 'description', meta.description)
    setMeta('meta[property="og:title"]', 'property', 'og:title', meta.title)
    setMeta('meta[property="og:description"]', 'property', 'og:description', meta.description)
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl)
    setMeta('meta[property="og:locale"]', 'property', 'og:locale', OG_LOCALE[lang])
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title)
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description)
    setLink('canonical', canonicalUrl)

    // Sync hreflang links to the active route canonical URL
    const alternates = document.head.querySelectorAll<HTMLLinkElement>('link[rel="alternate"][hreflang]')
    alternates.forEach((link) => {
      link.setAttribute('href', canonicalUrl)
    })
  }, [pathname, lang])
}
