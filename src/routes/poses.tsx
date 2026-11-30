import { ZoomViewport } from '@/components/common/ZoomViewport'
import { useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from '@/lib/notifications'
import { ANGLES, posesQuery } from '@/api/gallery'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { poseImagePath, poseThumbPath } from '@/lib/recipeImages'
import { cn } from '@/lib/utils'
import { useStudio } from '@/store/studioStore'
import type { PoseGroup, PoseItem } from '@/types/gallery'
import { localSearchText, poseName, t, term } from '@/i18n'

export const Route = createFileRoute('/poses')({
  staticData: { title: '动作姿势库' },
  loader: ({ context }) => context.queryClient.ensureQueryData(posesQuery),
  pendingComponent: () => <Skeleton className="h-[540px] rounded-2xl" />,
  component: PosesPage,
})

function PosesPage() {
  const { data } = useSuspenseQuery(posesQuery)
  const { recipe, togglePose, poseDepthMode, setPoseDepthMode } = useStudio()

  const [line, setLine] = useState('')
  const [category, setCategory] = useState('all')
  const [angle, setAngle] = useState('')
  const [viewMode, setViewMode] = useState<'group' | 'single'>('group')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(60)
  const [hoverAngles, setHoverAngles] = useState<Record<string, string>>({})
  const [viewer, setViewer] = useState<{ groupIndex: number; item: PoseItem } | null>(null)

  const categories = useMemo(() => {
    const filtered = data.items.filter((x) => !line || x.体系 === line)
    return [...new Set(filtered.map((x) => x.分类).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'zh-CN'))
  }, [data.items, line])

  const q = query.trim().toLowerCase()

  const filteredGroups = useMemo(() => {
    return data.groups.filter((g) => {
      if (line && g.system !== line) return false
      if (category !== 'all' && g.category !== category) return false
      return g.items.some((it) => {
        if (angle && it.角度 !== angle) return false
        if (q && !`${it.姿势名称} ${it.id} ${it.分类} ${it.姿势编号} ${it.体系} ${localSearchText([poseName(it), it.分类, it.体系])}`.toLowerCase().includes(q)) return false
        return true
      })
    })
  }, [data.groups, line, category, angle, q])

  const filteredSingles = useMemo(() => {
    return data.items.filter((it) => {
      if (line && it.体系 !== line) return false
      if (category !== 'all' && it.分类 !== category) return false
      if (angle && it.角度 !== angle) return false
      if (q && !`${it.姿势名称} ${it.id} ${it.分类} ${it.姿势编号} ${it.体系} ${localSearchText([poseName(it), it.分类, it.体系])}`.toLowerCase().includes(q)) return false
      return true
    })
  }, [data.items, line, category, angle, q])

  const resetFilters = () => {
    setLine('')
    setCategory('all')
    setAngle('')
    setQuery('')
    setShown(60)
  }

  // Keyboard navigation in dialog
  useEffect(() => {
    if (!viewer) return
    const onKey = (e: KeyboardEvent) => {
      const grp = filteredGroups[viewer.groupIndex]
      if (!grp) return
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const dir = e.key === 'ArrowRight' ? 1 : -1
        const idx = grp.order.findIndex((x) => x.id === viewer.item.id)
        const nextItem = grp.order[(idx + dir + grp.order.length) % grp.order.length]
        if (nextItem) setViewer({ groupIndex: viewer.groupIndex, item: nextItem })
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        const dir = e.key === 'ArrowDown' ? 1 : -1
        const nextIdx = viewer.groupIndex + dir
        if (nextIdx >= 0 && nextIdx < filteredGroups.length) {
          const nextGrp = filteredGroups[nextIdx]
          const nextItem = nextGrp.angles[viewer.item.角度] || nextGrp.order[0]
          setViewer({ groupIndex: nextIdx, item: nextItem })
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewer, filteredGroups])

  const getActiveGroupItem = (group: PoseGroup): PoseItem => {
    const overrideAngle = hoverAngles[group.key]
    if (overrideAngle && group.angles[overrideAngle]) return group.angles[overrideAngle]
    if (angle && group.angles[angle]) return group.angles[angle]
    return group.order[0]
  }

  const totalCount = viewMode === 'group' ? filteredGroups.length : filteredSingles.length

  return (
    <>
      <PageHeader
        title={t('动作姿势库')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* 素体白模 / 深度图 切换 */}
            <div className="inline-flex items-center rounded-full bg-surface p-1">
              <button
                type="button"
                onClick={() => setPoseDepthMode(false)}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium transition-all',
                  !poseDepthMode
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t('素体白模')}
              </button>
              <button
                type="button"
                onClick={() => setPoseDepthMode(true)}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium transition-all',
                  poseDepthMode
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t('深度图 (Depth)')}
              </button>
            </div>

            <div className="inline-flex items-center rounded-full bg-surface p-1">
              <button
                type="button"
                onClick={() => {
                  setViewMode('group')
                  setShown(60)
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-all',
                  viewMode === 'group'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t('分组')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewMode('single')
                  setShown(96)
                }}
                className={cn(
                  'rounded-full px-3 py-1 text-xs font-medium transition-all',
                  viewMode === 'single'
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t('单张')}
              </button>
            </div>
          </div>
        }
      />

      {/* 极简轻盈筛选工具栏 */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1 lg:max-w-md">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setShown(60)
              }}
              placeholder={t('搜索姿势名称、编号 (如 P001)、分类或 ID…')}
              className="h-10 rounded-full border-transparent bg-surface pl-10 text-sm shadow-none focus-visible:border-border focus-visible:bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={category}
              onValueChange={(v) => {
                setCategory(v)
                setShown(60)
              }}
            >
              <SelectTrigger className="h-10 w-[160px] rounded-full border-transparent bg-surface px-4 text-xs font-medium shadow-none hover:bg-surface-hover">
                <SelectValue placeholder={t('动作分类')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('全部动作分类')}</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c} value={c}>
                    {term(c)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="no-scrollbar flex max-w-full items-center gap-0.5 overflow-x-auto rounded-full bg-surface p-1">
              {['', ...ANGLES].map((a) => (
                <button
                  key={a || 'all'}
                  type="button"
                  onClick={() => {
                    setAngle(a)
                    setShown(60)
                  }}
                  className={cn(
                    'shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-all',
                    angle === a
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {a ? term(a) : t('全部视角')}
                </button>
              ))}
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-9 rounded-full px-3 text-xs text-muted-foreground hover:bg-surface hover:text-foreground"
            >
              <RotateCcwIcon className="size-3.5" />
              {t('重置')}
            </Button>
          </div>
        </div>

        {/* 体系切换药丸 */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
          <button
            type="button"
            onClick={() => {
              setLine('')
              setCategory('all')
              setShown(60)
            }}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
              line === ''
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground'
            )}
          >
            {t('全部')} <span className="ml-0.5 tabular-nums opacity-70">{data.items.length}</span>
          </button>
          {data.lines.map((l) => {
            const cnt = data.items.filter((x) => x.体系 === l).length
            return (
              <button
                key={l}
                type="button"
                onClick={() => {
                  setLine(l)
                  setCategory('all')
                  setShown(60)
                }}
                className={cn(
                  'shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
                  line === l
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                )}
              >
                {term(l)} <span className="ml-0.5 tabular-nums opacity-70">{cnt}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* 列表区（无外框画廊卡片风格） */}
      {totalCount === 0 ? (
        <EmptyState title={t('没有找到匹配的姿势')} description={t('试试更换搜索词或重置筛选条件')} />
      ) : viewMode === 'group' ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {filteredGroups.slice(0, shown).map((group, gIdx) => {
            const item = getActiveGroupItem(group)
            const picked = recipe.pose?.id === item.id
            return (
              <article key={group.key} className="group flex min-w-0 flex-col">
                <div
                  onClick={() => setViewer({ groupIndex: gIdx, item })}
                  className={cn(
                    'relative aspect-3/4 cursor-zoom-in overflow-hidden rounded-2xl transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]',
                    poseDepthMode ? 'bg-media-depth' : 'bg-media-pose',
                    picked && 'ring-2 ring-brand ring-offset-2 ring-offset-background'
                  )}
                >
                  <img
                    src={`/${poseThumbPath(item, poseDepthMode)}`}
                    alt={`${poseName(group)} · ${term(item.角度)}`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />

                  {/* 左上编号 & 右上快捷加入 */}
                  <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1.5">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight backdrop-blur-xs',
                        poseDepthMode
                          ? 'bg-black/65 text-white'
                          : 'bg-white/92 text-[#111] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                      )}
                    >
                      {group.number}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        togglePose(item)
                      }}
                      className={cn(
                        'inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-white shadow-sm transition',
                        picked
                          ? 'bg-emerald-600'
                          : 'bg-black/72 backdrop-blur-xs hover:bg-brand'
                      )}
                    >
                      {picked ? <CheckIcon className="size-3" /> : <PlusIcon className="size-3" />}
                      <span>{picked ? t('已选') : t('加入配方')}</span>
                    </button>
                  </div>

                  {/* 底部悬浮 5 角度切换胶囊条（复刻 PoseWear 经典体验） */}
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute inset-x-2 bottom-2.5 flex flex-wrap items-center justify-center gap-1"
                  >
                    {ANGLES.map((ang) => {
                      const angItem = group.angles[ang]
                      if (!angItem) return null
                      const isCurrent = angItem.id === item.id
                      return (
                        <button
                          key={ang}
                          type="button"
                          onMouseEnter={() => setHoverAngles((prev) => ({ ...prev, [group.key]: ang }))}
                          onClick={() => setHoverAngles((prev) => ({ ...prev, [group.key]: ang }))}
                          className={cn(
                            'rounded-full px-2 py-0.5 text-[10.5px] leading-snug font-medium transition-all',
                            isCurrent
                              ? 'bg-[#111] text-white shadow-xs'
                              : poseDepthMode
                                ? 'bg-black/65 text-white/80 backdrop-blur-xs hover:bg-black/85 hover:text-white'
                                : 'bg-white/90 text-[#444] shadow-[0_1px_2px_rgba(0,0,0,0.06)] backdrop-blur-xs hover:bg-white hover:text-[#111]'
                          )}
                        >
                          {term(ang)}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* 图片下方极简开放排版 */}
                <div className="px-1 pt-2.5">
                  <h3 className="truncate text-[14px] leading-snug font-semibold" title={poseName(group)}>
                    {poseName(group)}
                  </h3>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[12px] text-muted-foreground">
                    <span className="truncate">{term(group.category)}</span>
                    <span className="shrink-0 opacity-80">{term(group.system)}</span>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {filteredSingles.slice(0, shown).map((item) => {
            const picked = recipe.pose?.id === item.id
            const gIdx = filteredGroups.findIndex((g) => g.items.some((x) => x.id === item.id))
            return (
              <article key={item.id} className="group flex min-w-0 flex-col">
                <div
                  onClick={() => setViewer({ groupIndex: Math.max(0, gIdx), item })}
                  className={cn(
                    'relative aspect-3/4 cursor-zoom-in overflow-hidden rounded-2xl transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]',
                    poseDepthMode ? 'bg-media-depth' : 'bg-media-pose',
                    picked && 'ring-2 ring-brand ring-offset-2 ring-offset-background'
                  )}
                >
                  <img
                    src={`/${poseThumbPath(item, poseDepthMode)}`}
                    alt={poseName(item)}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-xs',
                        poseDepthMode
                          ? 'bg-black/65 text-white'
                          : 'bg-white/92 text-[#111] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
                      )}
                    >
                      {item.姿势编号}
                    </span>
                    <span className="rounded-full bg-[#111]/80 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-xs">
                      {term(item.角度)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      togglePose(item)
                    }}
                    className={cn(
                      'absolute bottom-2.5 left-2.5 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-white shadow-sm transition',
                      picked ? 'bg-emerald-600' : 'bg-black/72 backdrop-blur-xs hover:bg-brand'
                    )}
                  >
                    {picked ? <CheckIcon className="size-3" /> : <PlusIcon className="size-3" />}
                    {picked ? t('已选') : t('加入配方')}
                  </button>
                </div>
                <div className="px-1 pt-2.5">
                  <h3 className="truncate text-[14px] leading-snug font-semibold" title={poseName(item)}>
                    {poseName(item)}
                  </h3>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">{item.id}</div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {shown < totalCount && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            className="h-10 rounded-full px-6"
            onClick={() => setShown((s) => s + 60)}
          >
            {t('加载更多（剩余 {n} {unit}）', { n: totalCount - shown, unit: viewMode === 'group' ? t('组') : t('张') })}
          </Button>
        </div>
      )}

      {/* 高清大图预览弹窗 */}
      <Dialog open={Boolean(viewer)} onOpenChange={(o) => !o && setViewer(null)}>
        <DialogContent className="max-h-[90dvh] w-[95vw] max-w-4xl overflow-y-auto rounded-2xl border-border/80 bg-card p-0 sm:max-w-4xl">
          {viewer && (() => {
            const grp = filteredGroups[viewer.groupIndex]
            const it = viewer.item
            const picked = recipe.pose?.id === it.id && Boolean(recipe.pose?.useDepth) === poseDepthMode
            const activeImgPath = poseImagePath(it, poseDepthMode)
            return (
              <div className="grid md:grid-cols-[1fr_310px]">
                <div
                  className={cn(
                    'relative flex max-h-[78dvh] min-h-[min(360px,65dvh)] items-center justify-center p-4',
                    poseDepthMode ? 'bg-media-depth' : 'bg-media-pose'
                  )}
                >
                  <ZoomViewport imageUrl={`/${activeImgPath}`} alt={poseName(it)} className="min-h-0 h-[58dvh]" />
                  {grp && grp.order.length > 1 && (
                    <>
                      <Button
                        variant="secondary"
                        size="icon"
                        aria-label={t('上一张图片')}
                        className="absolute top-1/2 left-3 min-h-11 min-w-11 -translate-y-1/2 rounded-full shadow-md"
                        onClick={() => {
                          const idx = grp.order.findIndex((x) => x.id === it.id)
                          const next = grp.order[(idx - 1 + grp.order.length) % grp.order.length]
                          setViewer({ groupIndex: viewer.groupIndex, item: next })
                        }}
                      >
                        <ChevronLeftIcon className="size-4" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon"
                        aria-label={t('下一张图片')}
                        className="absolute top-1/2 right-3 min-h-11 min-w-11 -translate-y-1/2 rounded-full shadow-md"
                        onClick={() => {
                          const idx = grp.order.findIndex((x) => x.id === it.id)
                          const next = grp.order[(idx + 1) % grp.order.length]
                          setViewer({ groupIndex: viewer.groupIndex, item: next })
                        }}
                      >
                        <ChevronRightIcon className="size-4" />
                      </Button>
                    </>
                  )}
                </div>

                <div className="flex flex-col justify-between gap-4 border-t p-5 md:border-t-0 md:border-l">
                  <div className="space-y-4">
                    <DialogHeader>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge>{it.姿势编号}</Badge>
                        <Badge variant="outline">{term(it.角度)}</Badge>
                        <div className="ml-auto inline-flex items-center rounded-full bg-surface p-0.5">
                          <button
                            type="button"
                            onClick={() => setPoseDepthMode(false)}
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition',
                              !poseDepthMode ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground'
                            )}
                          >
                            {t('白模')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPoseDepthMode(true)}
                            className={cn(
                              'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition',
                              poseDepthMode ? 'bg-primary text-primary-foreground shadow-2xs' : 'text-muted-foreground'
                            )}
                          >
                            {t('深度图')}
                          </button>
                        </div>
                      </div>
                      <DialogTitle className="mt-2 text-lg leading-snug">{poseName(it)}</DialogTitle>
                    </DialogHeader>

                    <div className="flex items-center justify-between rounded-xl bg-surface px-3 py-2 font-mono text-xs">
                      <span className="truncate">{it.id}</span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(it.id)
                          toast.success(t('已复制姿势 ID'))
                        }}
                        className="ml-2 shrink-0 text-muted-foreground hover:text-foreground"
                      >
                        <CopyIcon className="size-3.5" />
                      </button>
                    </div>

                    {grp && (
                      <div>
                        <div className="mb-1.5 text-xs font-medium text-muted-foreground">{t('切换视角（← / →）')}</div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {ANGLES.map((ang) => {
                            const angItem = grp.angles[ang]
                            if (!angItem) return null
                            return (
                              <button
                                key={ang}
                                type="button"
                                onClick={() => setViewer({ groupIndex: viewer.groupIndex, item: angItem })}
                                className={cn(
                                  'overflow-hidden rounded-xl border p-0.5 transition',
                                  angItem.id === it.id ? 'border-foreground bg-surface' : 'border-transparent opacity-70 hover:opacity-100'
                                )}
                              >
                                <img
                                  src={`/${poseThumbPath(angItem, poseDepthMode)}`}
                                  alt={term(ang)}
                                  className="aspect-square w-full rounded-lg bg-media-pose object-cover"
                                />
                                <span className="mt-0.5 block text-center text-[10px]">{term(ang)}</span>
                              </button>
                            )
                          })}
                        </div>
                      </div>
                    )}

                    <dl className="grid grid-cols-[68px_1fr] gap-y-1.5 text-xs">
                      <dt className="text-muted-foreground">{t('所属体系')}</dt>
                      <dd className="font-medium">{term(it.体系)}</dd>
                      <dt className="text-muted-foreground">{t('动作分类')}</dt>
                      <dd className="font-medium">{term(it.分类)}</dd>
                      <dt className="text-muted-foreground">{t('当前模式')}</dt>
                      <dd className="font-medium">{poseDepthMode ? t('深度图 (Depth Map)') : t('3D 素体白模')}</dd>
                      <dt className="text-muted-foreground">{t('原图尺寸')}</dt>
                      <dd className="font-medium">900 × 1200 {poseDepthMode ? 'WebP' : 'PNG'}</dd>
                    </dl>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => togglePose(it)}
                      className={cn(
                        'h-10 rounded-xl font-semibold',
                        !picked && 'bg-brand text-brand-foreground hover:bg-brand-hover'
                      )}
                      variant={picked ? 'secondary' : 'default'}
                    >
                      {picked ? <CheckIcon className="size-4" /> : <PlusIcon className="size-4" />}
                      {picked ? t('已在角色配方中（点击移除）') : t('加入角色配方（{mode}）', { mode: poseDepthMode ? t('深度图') : t('白模') })}
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" className="rounded-xl" asChild>
                        <a href={`/${activeImgPath}`} download={`${it.id}${poseDepthMode ? '_depth.webp' : '.png'}`}>
                          <DownloadIcon className="size-3.5" />
                          {poseDepthMode ? t('下载深度图') : t('下载 PNG')}
                        </a>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-xl" asChild>
                        <a href={`/${activeImgPath}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLinkIcon className="size-3.5" />
                          {t('新窗口原图')}
                        </a>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
        </DialogContent>
      </Dialog>
    </>
  )
}
