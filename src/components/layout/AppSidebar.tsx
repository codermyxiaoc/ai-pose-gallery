import { Link, useLocation } from '@tanstack/react-router'
import { LayersIcon, SparklesIcon } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { useStudio } from '@/store/studioStore'
import { navGroups } from './nav'
import { t } from '@/i18n'

export function AppSidebar() {
  const pathname = useLocation({ select: (l) => l.pathname.replace(/\/$/, '') || '/' })
  const { isMobile, setOpenMobile } = useSidebar()

  function closeMobileMenu() {
    if (isMobile) setOpenMobile(false)
  }
  const { recipe } = useStudio()
  const count = [recipe.portrait, recipe.costume, recipe.pose, recipe.background].filter(Boolean).length + (recipe.extraImages?.length || 0)

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link to="/" onClick={closeMobileMenu}>
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <LayersIcon className="size-4" />
                </div>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-semibold">Role</span>
                  <span className="truncate text-xs text-muted-foreground">{t('AI 角色参考库')}</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent role="navigation">
        {navGroups.map((group) => (
          <SidebarGroup key={group.label} role="group" aria-label={t(group.label)}>
            <SidebarGroupLabel>{t(group.label)}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const active = pathname === item.to
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton asChild isActive={active} tooltip={t(item.title)}>
                      <Link to={item.to} activeOptions={{ exact: true }} aria-current={active ? 'page' : undefined} onClick={closeMobileMenu}>
                        <item.icon />
                        <span className="flex-1 truncate">{t(item.title)}</span>
                        {item.badge && (
                          <Badge variant="secondary" className="ml-auto h-5 px-1.5 text-[10px] font-medium">
                            {item.badge}
                          </Badge>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild tooltip={t('当前角色配方')}>
              <Link to="/studio" onClick={closeMobileMenu} className="bg-sidebar-accent/70 hover:bg-sidebar-accent">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <SparklesIcon className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-xs leading-tight">
                  <span className="truncate font-semibold">{t('当前配方（{count} 项）', { count })}</span>
                  <span className="truncate text-[11px] text-muted-foreground">
                    {recipe.background ? t('背景：{name}', { name: t(recipe.background.name) }) : count === 0 ? t('未选择 · 点击去捏人') : t('点击进入 AI 合成台')}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
