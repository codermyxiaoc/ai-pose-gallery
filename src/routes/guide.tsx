import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRightIcon, CheckCircle2Icon, SparklesIcon } from 'lucide-react'
import { Section } from '@/components/common/FormSection'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { t } from '@/i18n'

export const Route = createFileRoute('/guide')({
  staticData: { title: '使用说明' },
  component: GuidePage,
})

const ENGINE_MATRIX = [
  {
    name: 'Google Gemini',
    protocol: 'Gemini Native',
    models: 'gemini-3.1-flash-image-preview / gemini-2.5-flash-image',
    refs: '人像 + 服装 + 姿势 + 其他素材 + 拼图',
    proxy: '可选直连',
  },
  {
    name: 'OpenAI GPT Image',
    protocol: 'OpenAI /v1/images/edits',
    models: 'gpt-image-1 / gpt-image-1.5 / 兼容中转模型',
    refs: 'URL / Base64 多参考图与高保真模式',
    proxy: '可选直连',
  },
  {
    name: '阿里云百炼 (Qwen)',
    protocol: 'DashScope Multimodal',
    models: 'qwen-image-edit / wan2.6-image',
    refs: '多参考图与中文指令编辑',
    proxy: '自动启用同源代理',
  },
  {
    name: '火山方舟 (Doubao)',
    protocol: 'Volcengine Ark Seedream',
    models: 'doubao-seedream-4-5 / 自定义接入点',
    refs: '多参考图融合与风格控制',
    proxy: '自动启用同源代理',
  },
  {
    name: 'PixAI',
    protocol: 'PixAI Generation API',
    models: 'Tsubaki.3 / Tsubaki.3 Flash',
    refs: '人像、服装与姿势，或角色卡与姿势（可选换装）',
    proxy: '自动启用同源代理',
  },
  {
    name: '本地 ComfyUI',
    protocol: 'HTTP + WebSocket',
    models: '任意自定义 API 工作流 JSON',
    refs: '自动识别人像/服装/姿势/拼图节点',
    proxy: '本地 /comfy 或直连',
  },
] as const

const GUIDE_FAQS = [
  {
    q: 'Role 是什么？支持哪些角色设定与三视图生成能力？',
    a: 'Role (https://role.wedstory.top) 是免费开放的 AI 角色参考库与 AI 角色三视图生成器，收录 5,898 项本地高清参考素材：1,000 张原创角色卡、98 组共 490 张 5 视角人体姿势（3D 素体白模与深度图双模式）、2,505 套现实与二次元服装穿搭、1,499 张 CC0 1.0 可商用人像发型参考，以及 404 组表情/发型/场景/光影/道具/家具素材。支持设置角色图的脸和发型，上传角色图或输入描述，生成人物三视图、表情表、姿势表和完整角色设定。',
  },
  {
    q: '如何设置角色图的脸和发型，生成人物三视图、表情表与姿势表？',
    a: '在 Role 中可先从 1,499 张 CC0 人像与 51 款发型里锁定角色五官与发型，或在 AI 角色三视图生成器中上传角色图、输入描述并搭配服装、5 视角姿势与 95 组表情参考，一键切换「角色三视图」等风格即可生成人物三视图、表情表、姿势表和完整角色设定。',
  },
  {
    q: '不会写 AI 生图提示词可以直接用吗？',
    a: '可以。三栏 AI 角色合成台自带默认生图提示词引擎，选好人像、服装、姿势或场景素材后会自动生成完整提示词，切换 12 种视觉风格、画幅与镜头时实时同步，并支持一键复制。',
  },
  {
    q: '动作姿势库的 5 视角和深度图有什么区别？',
    a: '每组姿势均提供正面、斜侧、侧面、俯视、仰视 5 个标准视角。3D 素体白模适合 Gemini、GPT Image 等多模态大模型直接理解轮廓，Depth Map 深度图适合 ControlNet 与 ComfyUI 精准控图。',
  },
  {
    q: '支持哪些 AI 生图接口？API Key 安全吗？',
    a: '兼容 Google Gemini (Nano Banana)、OpenAI GPT Image、阿里云百炼 Qwen、火山方舟 Doubao、PixAI 与本地 ComfyUI 共六大协议。API Key 仅保存在当前浏览器本地，不上传服务端数据库。',
  },
  {
    q: '人像与服装参考素材可以商用吗？',
    a: '人像颜值库的 1,499 张人像（51 款日系发型）基于 CC0 1.0 公共领域协议发布，可合法用于商业与个人创作。服装穿搭库明确标注各来源许可条款，使用时请遵循对应原作者说明。',
  },
] as const

function GuidePage() {
  return (
    <>
      <PageHeader
        title={t('使用说明')}
        actions={
          <Link
            to="/studio"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-semibold text-brand-foreground shadow-xs transition hover:bg-brand-hover"
          >
            <SparklesIcon className="size-3.5" />
            <span>{t('进入 AI 合成台')}</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        }
      />

      <Section title={t('原创角色卡')} className="@lg/section:grid-cols-2">
        <div className="space-y-2 rounded-2xl border bg-surface/45 p-5">
          <Link to="/characters" className="inline-flex items-center gap-2 text-sm font-semibold hover:underline">
            {t('浏览角色卡库')}<ArrowRightIcon className="size-4" />
          </Link>
          <p className="text-sm leading-relaxed text-muted-foreground">{t('选中角色卡后，在合成台添加姿势和其他素材。默认保留卡片服装，也可以单独换装。切回自由组合可继续使用原有人像和服装。')}</p>
        </div>
        <div className="space-y-2 rounded-2xl border bg-surface/45 p-5">
          <Link to="/character-studio" className="inline-flex items-center gap-2 text-sm font-semibold hover:underline">
            {t('角色卡创作台')}<ArrowRightIcon className="size-4" />
          </Link>
          <p className="text-sm leading-relaxed text-muted-foreground">{t('选择版式，填写设定或上传参考图，即可生成角色卡。')}{' '}{t('生成记录保存在当前浏览器的「我的角色卡」中，重要图片请另行下载。')}</p>
        </div>
      </Section>

      {/* 四步角色合成工作流 */}
      <Section title={t('角色合成流程')} className="@lg/section:grid-cols-2">
        <div className="rounded-2xl border border-border/70 border-t-2 border-t-[#c49a82] bg-surface/45 p-5">
          <Badge>{t('1. 人像')}</Badge>
          <h3 className="mt-3 text-[15px] font-semibold">{t('人像颜值库')}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {t('挑选五官与发型参考，或在合成台直接上传自定义人像图，锁定角色面部特征。')}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 border-t-2 border-t-[#be929a] bg-surface/45 p-5">
          <Badge>{t('2. 服装')}</Badge>
          <h3 className="mt-3 text-[15px] font-semibold">{t('服装穿搭库')}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {t('可按来源、分类和标签筛选写实穿搭、历史服饰与二次元服装。')}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 border-t-2 border-t-[#849dbb] bg-surface/45 p-5">
          <Badge>{t('3. 姿势 + 附图')}</Badge>
          <h3 className="mt-3 text-[15px] font-semibold">{t('动作姿势库')}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {t('挑选 5 视角 3D 素体白模或深度图（Depth），结合云端 API 或本地 ComfyUI 一键生成角色立绘。')}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 border-t-2 border-t-[#88a48a] bg-surface/45 p-5">
          <Badge>{t('其他素材')}</Badge>
          <h3 className="mt-3 text-[15px] font-semibold">{t('其他素材图库')}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            {t('可从表情、发型、场景、光影、道具和家具中选择附加参考，提示词会自动加入对应描述。')}
          </p>
        </div>
      </Section>

      {/* 自带默认生图提示词与 12 种风格亮点 */}
      <Section title={t('自带默认生图提示词与 12 种视觉风格')} className="@lg/section:grid-cols-3">
        <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t('选图即生成默认提示词')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t('不会写提示词也能直接出图。系统会根据所选人像、服装、姿势和附加素材自动组装结构化生图提示词，支持一键复制或随时手动微调。')}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t('12 种视觉风格实时同步')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t('内置照片质感、影棚大片、城市街拍、电商白底、胶片氛围、动漫插画、游戏原画、角色三视图、黑白漫画、3D 手办与霓虹夜色等 12 种风格，切换即同步提示词。')}
          </p>
        </div>
        <div className="rounded-2xl border border-border/70 bg-surface/40 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
            <span>{t('画幅镜头与滑块对比')}</span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t('支持全身、七分身、半身、特写、仰拍、俯拍等镜头控制与多种常用画幅；出图后可用滑块直接对比生成图与参考图的一致性。')}
          </p>
        </div>
      </Section>

      {/* 六大 AI 生图引擎对比表（结构化表格利于搜索引擎与 LLM 精确提取） */}
      <Section title={t('支持的 6 大 AI 生图引擎对比')} className="@lg/section:grid-cols-1">
        <div className="overflow-x-auto rounded-2xl border border-border/75">
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-border/75 bg-surface/75 text-muted-foreground">
                <th className="px-4 py-3 font-semibold text-foreground">{t('生图引擎')}</th>
                <th className="px-4 py-3 font-semibold text-foreground">{t('接口协议')}</th>
                <th className="px-4 py-3 font-semibold text-foreground">{t('代表模型')}</th>
                <th className="px-4 py-3 font-semibold text-foreground">{t('参考图能力')}</th>
                <th className="px-4 py-3 font-semibold text-foreground">{t('代理与连接')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {ENGINE_MATRIX.map((row) => (
                <tr key={row.name} className="transition-colors hover:bg-surface/35">
                  <td className="px-4 py-3 font-semibold text-foreground">{t(row.name)}</td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-muted-foreground">{row.protocol}</td>
                  <td className="px-4 py-3 font-mono text-[11.5px] text-muted-foreground">{t(row.models)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t(row.refs)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{t(row.proxy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* 常见问题 FAQ（与页面 JSON-LD FAQPage 实体对齐） */}
      <Section title={t('常见问题解答 (FAQ)')} className="@lg/section:grid-cols-2">
        {GUIDE_FAQS.map((item) => (
          <article key={item.q} className="rounded-2xl border border-border/70 bg-surface/40 p-4">
            <h3 className="text-[14px] font-semibold text-foreground">{t(item.q)}</h3>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t(item.a)}</p>
          </article>
        ))}
      </Section>

      {/* 数据来源与授权透明说明（E-E-A-T 可信信号） */}
      <Section title={t('素材来源与授权说明')} className="@lg/section:grid-cols-1">
        <div className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>{t('• 人像颜值库（1,499 张，51 款日系发型）：基于 CC0 1.0 公共领域协议发布，可合法用于个人及商业 AI 角色创作参考。')}</p>
          <p>{t('• 动作姿势库（98 组 490 张，5 视角白模与深度图）：提供标准 3D 人体透视与 Depth Map 深度信息，适用于多模态生图与 ControlNet 工作流。')}</p>
          <p>{t('• 服装穿搭库（2,505 套）与其他素材图库（404 组）：整合 Shisei (CC0)、ギア、CharaDB 及场景光影参考目录，各来源许可条款均在对应图库与详情页中清晰标明。')}</p>
          <p>{t('• 隐私保护承诺：本站无账号体系，您填写的 API Key、生图配方与历史记录均仅保存在当前浏览器的本地存储与 IndexedDB 中。')}</p>
        </div>
      </Section>
    </>
  )
}
