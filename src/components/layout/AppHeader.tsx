import { Link, useLocation } from '@tanstack/react-router'
import { useRandomRecipe } from '@/hooks/useRandomRecipe'
import {
  BookOpenIcon,
  DicesIcon,
  IdCardIcon,
  PencilRulerIcon,
  KeyRoundIcon,
  LayersIcon,
  LayoutDashboardIcon,
  MenuIcon,
  PanelsTopLeftIcon,
  PersonStandingIcon,
  ShirtIcon,
  SparklesIcon,
  UserRoundIcon,
} from 'lucide-react'
import { useState } from 'react'
import { LanguageMenu } from '@/components/common/LanguageSwitch'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { t, useLang } from '@/i18n'
import { cn } from '@/lib/utils'
import { recipeSummary } from '@/lib/recipeSummary'
import { useStudio } from '@/store/studioStore'
import { navGroups } from './nav'

const PRIMARY_TABS = [
  { title: '图库总览', to: '/' as const, icon: LayoutDashboardIcon },
  { title: '动作姿势库', to: '/poses' as const, icon: PersonStandingIcon },
  { title: '服装穿搭库', to: '/costumes' as const, icon: ShirtIcon },
  { title: '人像颜值库', to: '/portraits' as const, icon: UserRoundIcon },
  { title: '原创角色卡', to: '/characters' as const, icon: IdCardIcon },
  { title: '其他素材图库', to: '/backgrounds' as const, icon: PanelsTopLeftIcon },
]

export function AppHeader() {
  const pathname = useLocation({ select: (l) => l.pathname.replace(/\/$/, '') || '/' })
  const { recipe, apiConfig } = useStudio()
  const handleRandom = useRandomRecipe()
  const compactActions = useLang() !== 'zh'
  const { count: selectedCount } = recipeSummary(recipe, apiConfig)
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <header className="@container/header sticky top-0 z-40 h-16 shrink-0 border-b border-border/70 bg-background/85 backdrop-blur-xl transition-colors sm:h-[70px]">
      <div className="mx-auto flex h-full w-full max-w-[1680px] items-center gap-3 px-4 sm:px-6 lg:px-8">
        {/* Mobile Menu Trigger */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="-ml-1.5 rounded-full xl:hidden"
              aria-label={t('图库总览')}
            >
              <MenuIcon className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="flex w-[288px] flex-col bg-sidebar p-0 text-sidebar-foreground">
            <SheetHeader className="border-b border-border/70 px-5 py-4 text-left">
              <SheetTitle className="flex items-center gap-2.5 text-base font-bold tracking-tight">
                <span className="flex size-8 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-xs">
                  <LayersIcon className="size-4" />
                </span>
                <span>Role</span>
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground">
                {t('AI 角色参考库')}
              </SheetDescription>
            </SheetHeader>

            <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {navGroups.map((group) => (
                <div key={group.label} className="space-y-1">
                  <div className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {t(group.label)}
                  </div>
                  {group.items.map((item) => {
                    const active = pathname === item.to
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        activeOptions={{ exact: true }}
                        aria-current={active ? 'page' : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                          active
                            ? 'bg-primary text-primary-foreground font-semibold'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        )}
                      >
                        <item.icon className="size-4 shrink-0" />
                        <span className="flex-1 truncate">{t(item.title)}</span>
                        {item.to === '/studio' && selectedCount > 0 && (
                          <span
                            className={cn(
                              'rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
                              active
                                ? 'bg-primary-foreground/20 text-primary-foreground'
                                : 'bg-brand text-brand-foreground'
                            )}
                          >
                            {selectedCount}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              ))}
            </nav>

            <div className="border-t border-border/70 p-3">
              <Link
                to="/studio"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-3 rounded-xl bg-muted/80 p-3 transition hover:bg-muted"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand/12 text-brand">
                  <SparklesIcon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold">{t('当前配方（{count} 项）', { count: selectedCount })}</div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {selectedCount === 0 ? t('未选择 · 点击去捏人') : t('点击进入 AI 合成台')}
                  </div>
                </div>
              </Link>
            </div>
          </SheetContent>
        </Sheet>

        {/* Brand Wordmark */}
        <Link to="/" className="group flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-ring rounded-xl">
          <span className="flex size-8 items-center justify-center rounded-xl bg-brand text-brand-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
            <LayersIcon className="size-4" />
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-[16px] font-bold tracking-tight sm:text-[18px]">Role</span>
            <span className="hidden text-xs font-medium text-muted-foreground min-[1750px]:inline">{t('AI 角色参考库')}</span>
          </span>
        </Link>

        {/* Primary Horizontal Navigation (Desktop) */}
        <nav aria-label={t('角色参考图库')} className="no-scrollbar ml-1 hidden min-w-0 flex-1 items-center gap-0.5 overflow-x-auto xl:flex xl:ml-2 xl:gap-1">
          {PRIMARY_TABS.map((item) => {
            const active = pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: true }}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium transition-all 2xl:px-3.5 2xl:text-[13.5px]',
                  active
                    ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <item.icon className={cn('size-3.5 shrink-0', compactActions && 'max-[1380px]:hidden')} />
                <span className="whitespace-nowrap">{t(item.title)}</span>
              </Link>
            )
          })}
        </nav>

        {/* Right Utility Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <Link
            to="/character-studio"
            aria-label={t('角色卡创作台')}
            title={t('角色卡创作台')}
            aria-current={pathname === '/character-studio' ? 'page' : undefined}
            className="hidden h-9 items-center gap-1.5 rounded-full border border-border px-2.5 text-xs font-semibold transition min-[375px]:inline-flex hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:text-primary-foreground"
          >
            <PencilRulerIcon className="size-3.5" />
            <span className={compactActions ? 'hidden min-[1750px]:inline' : 'hidden min-[1380px]:inline'}>{t('制作角色卡')}</span>
          </Link>
          <Link
            to="/studio"
            aria-label={t('AI 合成台，已选 {n} 项参考图', { n: selectedCount })}
            aria-current={pathname === '/studio' ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 items-center gap-1.5 rounded-full bg-[#111113] px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#27272a] active:scale-[0.98] dark:border dark:border-white/20 dark:bg-[#111113] dark:text-white dark:hover:bg-[#1f1f24]',
              pathname === '/studio' && 'ring-2 ring-foreground/20 ring-offset-2 ring-offset-background'
            )}
          >
            <SparklesIcon className="size-3.5 shrink-0" />
            <span className="hidden xs:inline sm:inline">{t('AI 合成台')}</span>
            {selectedCount > 0 && (
              <span className="inline-flex min-w-4.5 items-center justify-center rounded-full bg-brand px-1.5 py-0.5 text-[10.5px] leading-none font-bold text-brand-foreground tabular-nums">
                {selectedCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={handleRandom}
            aria-label={t('随机捏人')}
            title={t('随机捏人')}
            className="hidden h-9 items-center gap-1.5 rounded-full bg-brand px-3.5 text-xs font-semibold text-brand-foreground shadow-xs transition hover:bg-brand-hover active:scale-[0.98] sm:inline-flex"
          >
            <DicesIcon className="size-3.5" />
            <span className={compactActions ? 'xl:hidden min-[1750px]:inline' : undefined}>{t('随机捏人')}</span>
          </button>

          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/settings"
                aria-label={t('API 接口配置')}
                aria-current={pathname === '/settings' ? 'page' : undefined}
                className={cn(
                  'hidden size-9 items-center justify-center rounded-full transition sm:inline-flex',
                  pathname === '/settings'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <KeyRoundIcon className="size-4" />
              </Link>
            </TooltipTrigger>
            <TooltipContent>{t('API 接口配置')}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/guide"
                aria-label={t('使用说明')}
                aria-current={pathname === '/guide' ? 'page' : undefined}
                className={cn(
                  'hidden size-9 items-center justify-center rounded-full transition sm:inline-flex',
                  pathname === '/guide'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                <BookOpenIcon className="size-4" />
              </Link>
            </TooltipTrigger>
            <TooltipContent>{t('使用说明')}</TooltipContent>
          </Tooltip>

          <LanguageMenu />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
