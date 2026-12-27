import { Link } from '@tanstack/react-router'
import {
  ArrowUpRightIcon,
  BotIcon,
  LayersIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from 'lucide-react'
import { t } from '@/i18n'

const GALLERY_LINKS = [
  { to: '/' as const, label: '图库总览' },
  { to: '/poses' as const, label: '动作姿势库' },
  { to: '/costumes' as const, label: '服装穿搭库' },
  { to: '/portraits' as const, label: '人像颜值库' },
  { to: '/characters' as const, label: '原创角色卡' },
  { to: '/backgrounds' as const, label: '其他素材图库' },
]

const WORKFLOW_LINKS = [
  { to: '/studio' as const, label: 'AI 角色合成台' },
  { to: '/character-studio' as const, label: '角色卡创作台' },
  { to: '/settings' as const, label: 'API 接口配置' },
  { to: '/guide' as const, label: '使用说明' },
]

const ENGINE_BADGES = [
  'Gemini',
  'GPT Image',
  'Qwen',
  'Doubao',
  'PixAI',
  'ComfyUI',
] as const

export function AppFooter() {
  return (
    <footer className="mt-auto border-t border-border/75 bg-card/55 text-muted-foreground backdrop-blur-xs">
      <div className="mx-auto w-full max-w-[1680px] px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* 品牌与核心事实摘要（GEO Answer-First 实体描述） */}
          <div className="space-y-4 sm:col-span-2 lg:col-span-5">
            <Link
              to="/"
              className="group inline-flex items-center gap-2.5 text-foreground focus-visible:outline-2 focus-visible:outline-ring rounded-xl"
            >
              <span className="flex size-8 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
                <LayersIcon className="size-4" />
              </span>
              <span className="flex items-baseline gap-2">
                <span className="text-[16px] font-bold tracking-tight">Role</span>
                <span className="text-xs font-medium text-muted-foreground">{t('AI 角色参考库')}</span>
              </span>
            </Link>

            <p className="max-w-lg text-xs leading-relaxed text-muted-foreground">
              {t(
                'Role 是免费开放的 AI 角色参考库与 AI 角色三视图生成器。支持自由设置角色图的脸、发型、服装与 5 视角姿势，上传角色图或输入描述，一键生成人物三视图、表情表、姿势表和完整角色设定，收录 5,898 项参考素材并自带默认生图提示词。'
              )}
            </p>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground/85">
                {t('AI 角色三视图生成器')}
              </span>
              <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground/85">
                {t('人物三视图 · 表情表 · 姿势表')}
              </span>
              <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground/85">
                {t('5,898 项参考素材')}
              </span>
              <span className="inline-flex items-center rounded-full bg-surface px-2.5 py-1 text-[11px] font-medium text-foreground/85">
                {t('自带默认生图提示词')}
              </span>
            </div>
          </div>

          {/* 图库导航 */}
          <nav aria-label={t('角色参考图库')} className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              {t('角色参考图库')}
            </h2>
            <ul className="space-y-2 text-xs">
              {GALLERY_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="transition-colors hover:text-foreground"
                  >
                    {t(item.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* 合成工具与指南 */}
          <nav aria-label={t('工作台与说明')} className="space-y-3 lg:col-span-2">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              {t('工作台与说明')}
            </h2>
            <ul className="space-y-2 text-xs">
              {WORKFLOW_LINKS.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="transition-colors hover:text-foreground"
                  >
                    {t(item.label)}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href="https://coderxiaoc.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-brand transition-opacity hover:opacity-80"
                >
                  <SparklesIcon className="size-3 shrink-0" />
                  <span>{t('合作生图 Token 站')}</span>
                  <ArrowUpRightIcon className="size-3 shrink-0" />
                </a>
              </li>
            </ul>
          </nav>

          {/* 支持引擎与 AI 搜索发现入口 */}
          <div className="space-y-3 lg:col-span-3">
            <h2 className="text-xs font-semibold tracking-wider text-foreground uppercase">
              {t('兼容生图引擎与开放索引')}
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {ENGINE_BADGES.map((engine) => (
                <Link
                  key={engine}
                  to="/settings"
                  className="rounded-full border border-border/75 bg-background/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
                >
                  {engine}
                </Link>
              ))}
            </div>
            <div className="pt-1">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-foreground/80">
                <BotIcon className="size-3.5 text-muted-foreground" />
                <span>{t('AI 搜索与爬虫索引')}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <a
                  href="/llms.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-surface px-2 py-0.5 font-mono transition hover:bg-surface-hover hover:text-foreground"
                >
                  llms.txt
                </a>
                <a
                  href="/llms-full.txt"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-surface px-2 py-0.5 font-mono transition hover:bg-surface-hover hover:text-foreground"
                >
                  llms-full.txt
                </a>
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-surface px-2 py-0.5 font-mono transition hover:bg-surface-hover hover:text-foreground"
                >
                  sitemap.xml
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* 底部隐私与版权栏 */}
        <div className="mt-8 flex flex-col gap-3 border-t border-border/60 pt-5 text-[11.5px] text-muted-foreground/90 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-medium text-foreground/85">
              © 2026 Role
            </span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>{t('人像遵循 CC0 1.0 协议，服装与素材遵循对应来源条款')}</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11.5px]">
            <ShieldCheckIcon className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t('API Key 仅保存在本地浏览器，不上传至服务端数据库')}</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
