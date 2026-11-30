import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Outlet, useLocation } from '@tanstack/react-router'
import { AppFooter } from '@/components/layout/AppFooter'
import { AppHeader } from '@/components/layout/AppHeader'
import { RecipeDock } from '@/components/layout/RecipeDock'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { t, useLang } from '@/i18n'
import { useRouteSeo } from '@/lib/seo'

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
})

function RootLayout() {
  // 切换语言时以语言为 key 重新渲染界面，并同步更新路由 SEO 元信息
  const lang = useLang()
  const pathname = useLocation({ select: (l) => l.pathname })
  useRouteSeo(pathname, lang)

  return (
    <TooltipProvider key={lang}>
      <div className="flex min-h-svh flex-col bg-background text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-primary-foreground focus:shadow-lg"
        >
          {t('跳转到主内容')}
        </a>
        <AppHeader />
        <main
          id="main-content"
          className="@container/main flex min-w-0 flex-1 flex-col px-4 pt-5 pb-6 sm:px-6 lg:px-8"
        >
          <div className="mx-auto flex min-w-0 w-full max-w-[1680px] flex-1 flex-col gap-5 sm:gap-6">
            <Outlet />
          </div>
          <RecipeDock />
        </main>
        <AppFooter />
      </div>
      <Toaster />
    </TooltipProvider>
  )
}
