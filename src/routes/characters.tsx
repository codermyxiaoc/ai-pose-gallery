import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  DicesIcon,
  DownloadIcon,
  ExternalLinkIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ShuffleIcon,
  SparklesIcon,
  WandSparklesIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { charactersQuery } from '@/api/gallery'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { ZoomViewport } from '@/components/common/ZoomViewport'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  characterHair,
  characterName,
  characterSearchText,
  characterSummary,
  characterTitle,
  loadCharacterSearchLabels,
  t,
  term,
} from '@/i18n'
import { toast } from '@/lib/notifications'
import { cn } from '@/lib/utils'
import { useStudio } from '@/store/studioStore'
import type { CharacterCardItem } from '@/types/gallery'

export const Route = createFileRoute('/characters')({
  staticData: { title: '原创角色卡' },
  loader: ({ context }) => context.queryClient.ensureQueryData(charactersQuery),
  pendingComponent: () => <Skeleton className="h-[540px] rounded-[22px]" />,
  component: CharactersPage,
})

function CharactersPage() {
  const { data: characters } = useSuspenseQuery(charactersQuery)
  const { recipe, toggleCharacter, hydrated } = useStudio()
  const { data: translations } = useQuery({
    queryKey: ['gallery', 'character-search-labels'],
    queryFn: loadCharacterSearchLabels,
    staleTime: Infinity,
  })
  const searchIndex = useMemo(() => new Map(
    characters.map((item) => [item.id, characterSearchText(item, translations)])
  ), [characters, translations])

  const [category, setCategory] = useState('')
  const [styleFilter, setStyleFilter] = useState('all')
  const [genderFilter, setGenderFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [shuffleSeed, setShuffleSeed] = useState(0)
  const [shown, setShown] = useState(36)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)

  const categories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of characters) {
      counts.set(item.分类, (counts.get(item.分类) || 0) + 1)
    }
    return [...counts.entries()]
  }, [characters])

  const tokens = useMemo(() => query.trim().toLowerCase().split(/\s+/).filter(Boolean), [query])

  const filtered = useMemo(() => {
    const base = characters.filter((item) => {
      if (category && item.分类 !== category) return false
      if (styleFilter !== 'all' && item.画风 !== styleFilter) return false
      if (genderFilter !== 'all' && item.性别 !== genderFilter) return false
      if (tokens.length && !tokens.every((token) => searchIndex.get(item.id)?.includes(token))) return false
      return true
    })
    if (shuffleSeed === 0) return base
    const arr = [...base]
    let s = shuffleSeed * 2654435761 + 1013904223
    for (let i = arr.length - 1; i > 0; i--) {
      s = (Math.imul(s, 1664525) + 1013904223) | 0
      const j = ((s >>> 0) % (i + 1))
      const tmp = arr[i]
      arr[i] = arr[j]
      arr[j] = tmp
    }
    return arr
  }, [characters, category, styleFilter, genderFilter, searchIndex, tokens, shuffleSeed])

  const currentItem = viewerIndex !== null ? filtered[viewerIndex] : null

  useEffect(() => {
    if (viewerIndex === null || !filtered.length) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setViewerIndex((viewerIndex + 1) % filtered.length)
      } else if (e.key === 'ArrowLeft') {
        setViewerIndex((viewerIndex - 1 + filtered.length) % filtered.length)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [viewerIndex, filtered.length])

  const copyId = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id)
      toast.success(t('已复制角色卡 ID'))
    } catch {
      toast.error(t('复制失败，请检查剪贴板权限'))
    }
  }

  const isPicked = (item: CharacterCardItem) =>
    recipe.mode === 'character' && recipe.character?.id === item.id

  const resetFilters = () => {
    setCategory('')
    setStyleFilter('all')
    setGenderFilter('all')
    setQuery('')
    setShuffleSeed(0)
    setShown(36)
  }

  return (
    <>
      <PageHeader
        title={t('原创角色卡')}
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="secondary" className="gap-1 font-medium">
              <SparklesIcon className="size-3 text-primary" />
              {t('三视图 + 服装拆解 · {n} 张', { n: characters.length })}
            </Badge>
            <Button variant="default" size="sm" className="h-8 gap-1.5 text-xs" asChild>
              <Link to="/character-studio">
                <WandSparklesIcon className="size-3.5" />
                {t('制作角色卡')}
              </Link>
            </Button>
            <Button
              variant={shuffleSeed > 0 ? 'default' : 'outline'}
              size="sm"
              className="h-8 gap-1.5 text-xs"
              onClick={() => {
                setShuffleSeed((n) => n + 1)
                setShown(36)
              }}
            >
              <ShuffleIcon className="size-3.5" />
              {shuffleSeed > 0 ? t('再换一批') : t('随机乱序')}
            </Button>
            {filtered.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs"
                onClick={() => setViewerIndex(Math.floor(Math.random() * filtered.length))}
              >
                <DicesIcon className="size-3.5" />
                {t('手气不错')}
              </Button>
            )}
          </div>
        }
      />

      {/* 分类切换药丸 */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:pb-0">
        <button
          type="button"
          aria-pressed={!category}
          onClick={() => {
            setCategory('')
            setShown(36)
          }}
          className={cn(
            'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
            category === ''
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:text-foreground'
          )}
        >
          {t('全部角色')} ({characters.length})
        </button>
        {categories.map(([cat, count]) => (
          <button
            key={cat}
            type="button"
            aria-pressed={category === cat}
            onClick={() => {
              setCategory(category === cat ? '' : cat)
              setShown(36)
            }}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
              category === cat
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:text-foreground'
            )}
          >
            {term(cat)} ({count})
          </button>
        ))}
      </div>

      {/* 搜索与画风/性别筛选 */}
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 @3xl/main:grid-cols-[minmax(0,1fr)_160px_140px_auto] @3xl/main:gap-3">
        <div className="relative col-span-full @3xl/main:col-span-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={t('搜索角色姓名、穿搭风格、单品或标签（如：旗袍、小香风、鱼尾礼服、JK、芭蕾）…')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setShown(36)
            }}
            placeholder={t('搜索角色姓名、穿搭风格、单品或标签（如：旗袍、小香风、鱼尾礼服、JK、芭蕾）…')}
            className="h-10 rounded-full border-transparent bg-surface pl-9 shadow-none focus-visible:border-border focus-visible:bg-background"
          />
        </div>

        <Select
          value={styleFilter}
          onValueChange={(v) => {
            setStyleFilter(v)
            setShown(36)
          }}
        >
          <SelectTrigger aria-label={t('全部画风')} className="h-10 w-full rounded-full border-transparent bg-surface px-3 text-xs sm:px-4 shadow-none hover:bg-surface-hover">
            <SelectValue placeholder={t('全部画风')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('全部画风')}</SelectItem>
            <SelectItem value="写实">{t('写实摄影')}</SelectItem>
            <SelectItem value="二次元">{t('二次元立绘')}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={genderFilter}
          onValueChange={(v) => {
            setGenderFilter(v)
            setShown(36)
          }}
        >
          <SelectTrigger aria-label={t('全部性别')} className="h-10 w-full rounded-full border-transparent bg-surface px-3 text-xs sm:px-4 shadow-none hover:bg-surface-hover">
            <SelectValue placeholder={t('全部性别')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('全部性别')}</SelectItem>
            <SelectItem value="女">{t('女性')}</SelectItem>
            <SelectItem value="男">{t('男性')}</SelectItem>
          </SelectContent>
        </Select>

        <Button variant="ghost" size="sm" className="h-10 rounded-full" title={t('重置')} onClick={resetFilters}>
          <RotateCcwIcon className="size-3.5" />
          <span className="max-[380px]:sr-only">{t('重置')}</span>
        </Button>
      </div>

      {/* 角色卡 3:2 宽幅网格 */}
      {filtered.length === 0 ? (
        <EmptyState title={t('没有找到匹配的角色卡')} description={t('试试更换关键词或重置筛选条件')} />
      ) : (
        <div className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filtered.slice(0, shown).map((item, idx) => {
            const picked = isPicked(item)
            return (
              <article key={item.id} className="min-w-0">
                <button
                  type="button"
                  onClick={() => setViewerIndex(idx)}
                  aria-label={t('预览{label}', { label: characterName(item) })}
                  className={cn(
                    'block aspect-3/2 w-full cursor-zoom-in overflow-hidden rounded-2xl bg-surface transition-shadow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    picked ? 'ring-2 ring-brand ring-offset-2 ring-offset-background' : 'hover:ring-2 hover:ring-foreground/15'
                  )}
                >
                  <img
                    src={'/' + item.缩略图}
                    alt={characterName(item) + ' · ' + characterTitle(item)}
                    loading="lazy"
                    decoding="async"
                    width={600}
                    height={400}
                    className="h-full w-full object-contain"
                  />
                </button>
                <div className="flex items-center justify-between gap-2 pt-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="truncate text-sm font-semibold" title={characterName(item)}>
                      {characterName(item)}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">{item.身高} · {item.id}</span>
                    </h3>
                    <div className="truncate text-xs text-muted-foreground">
                      {term(item.分类)} · {term(item.画风)}
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    aria-pressed={picked}
                    disabled={!hydrated}
                    onClick={() => toggleCharacter(item)}
                    className={cn('rounded-full px-3 text-xs', picked && 'bg-brand text-brand-foreground hover:bg-brand-hover')}
                  >
                    {picked ? <CheckIcon /> : <PlusIcon />}
                    {picked ? t('已选角色卡') : t('加入角色配方')}
                  </Button>
                </div>
                <p className="mt-2 truncate text-sm" title={characterTitle(item)}>{characterTitle(item)}</p>
                <div className="mt-1.5 flex gap-1 overflow-hidden">
                  {item.标签.slice(0, 4).map((tag) => (
                    <span key={tag} className="truncate rounded-md bg-surface px-1.5 py-0.5 text-[11px] text-muted-foreground">
                      #{term(tag)}
                    </span>
                  ))}
                </div>
              </article>
            )
          })}
        </div>
      )}

      {shown < filtered.length && (
        <div className="flex justify-center pt-2">
          <Button variant="outline" onClick={() => setShown((s) => s + 60)}>
            {t('加载更多（剩余 {n} 张）', { n: filtered.length - shown })}
          </Button>
        </div>
      )}

      {/* 角色卡高清大图弹窗 */}
      <Dialog open={viewerIndex !== null} onOpenChange={(o) => !o && setViewerIndex(null)}>
        <DialogContent aria-describedby={undefined} className="max-h-[92dvh] w-[96vw] max-w-6xl overflow-y-auto p-0 sm:max-w-6xl">
          {currentItem && viewerIndex !== null && (() => {
            const picked = isPicked(currentItem)
            return (
              <div className="grid min-w-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
                <div className="flex min-w-0 flex-col items-center justify-center gap-2 bg-muted/60 p-3 sm:p-4">
                  <div className="flex items-center justify-center gap-3 lg:order-last">
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={t('上一张图片')}
                      className="min-h-11 min-w-11 rounded-full"
                      onClick={() => setViewerIndex((viewerIndex - 1 + filtered.length) % filtered.length)}
                    >
                      <ChevronLeftIcon className="size-4" />
                    </Button>
                    <span className="min-w-20 text-center text-xs tabular-nums text-muted-foreground">
                      {viewerIndex + 1} / {filtered.length}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={t('下一张图片')}
                      className="min-h-11 min-w-11 rounded-full"
                      onClick={() => setViewerIndex((viewerIndex + 1) % filtered.length)}
                    >
                      <ChevronRightIcon className="size-4" />
                    </Button>
                  </div>
                  <ZoomViewport
                    imageUrl={`/${currentItem.原图}`}
                    alt={`${characterName(currentItem)} · ${characterTitle(currentItem)}`}
                    contentWidth={currentItem.宽}
                    contentHeight={currentItem.高}
                    className="h-[max(20rem,42dvh)] min-h-0 lg:h-[64dvh]"
                  />
                </div>

                <div className="flex min-w-0 flex-col justify-between gap-4 border-t p-5 lg:border-t-0 lg:border-l">
                  <div className="space-y-4">
                    <DialogHeader>
                      <div className="flex flex-wrap items-center gap-1.5 pr-8">
                        <Badge>{term(currentItem.分类)}</Badge>
                        <Badge variant="outline">{term(currentItem.画风)}</Badge>
                        <Badge variant="secondary">
                          {term(currentItem.性别)} · {t('{age}岁', { age: currentItem.年龄 })} · {currentItem.身高}
                        </Badge>
                      </div>
                      <DialogTitle className="mt-2 text-lg leading-snug">
                        {characterName(currentItem)}
                      </DialogTitle>
                      <p className="text-xs text-muted-foreground">{characterTitle(currentItem)}</p>
                    </DialogHeader>

                    <div className="flex items-center justify-between rounded-lg bg-muted px-2.5 py-1.5 font-mono text-xs">
                      <span className="truncate">{currentItem.id}</span>
                      <button
                        type="button"
                        aria-label={t('复制角色卡 ID')}
                        onClick={() => void copyId(currentItem.id)}
                        className="ml-2 shrink-0 text-primary hover:underline"
                      >
                        <CopyIcon className="size-3.5" />
                      </button>
                    </div>

                    <dl className="grid grid-cols-[68px_minmax(0,1fr)] gap-y-2 text-xs wrap-anywhere">
                      <dt className="text-muted-foreground">{t('发型款式')}</dt>
                      <dd className="font-medium">{characterHair(currentItem)}</dd>
                      <dt className="text-muted-foreground">{t('穿搭组成')}</dt>
                      <dd className="leading-relaxed font-medium">{characterSummary(currentItem)}</dd>
                      <dt className="text-muted-foreground">{t('配色色系')}</dt>
                      <dd className="flex flex-wrap gap-1">
                        {currentItem.色卡.map((c) => (
                          <span key={c} className="rounded bg-muted px-1.5 py-0.5 text-[11px]">
                            {term(c)}
                          </span>
                        ))}
                      </dd>
                      <dt className="text-muted-foreground">{t('原图尺寸')}</dt>
                      <dd className="font-medium">
                        {currentItem.宽} × {currentItem.高}{t('（3:2 高清）')}
                      </dd>
                    </dl>

                    <div className="flex flex-wrap gap-1.5">
                      {currentItem.标签.map((tag) => (
                        <Badge key={tag} variant="secondary" className="text-[11px] font-normal">
                          #{term(tag)}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      className="h-auto min-h-9 py-2 whitespace-normal"
                      disabled={!hydrated}
                      aria-pressed={picked}
                      onClick={() => toggleCharacter(currentItem)}
                      variant={picked ? 'secondary' : 'default'}
                    >
                      {picked ? <CheckIcon className="size-4" /> : <PlusIcon className="size-4" />}
                      {picked ? t('已在角色配方中（点击移除）') : t('加入角色配方')}
                    </Button>
                    <Button variant="outline" asChild>
                      <Link to="/character-studio" search={{ base: currentItem.id }}>
                        <WandSparklesIcon className="size-4" />
                        {t('以此卡创作')}
                      </Link>
                    </Button>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" className="min-w-[135px] flex-1" asChild>
                        <a href={`/${currentItem.原图}`} download={`${currentItem.id}_${currentItem.姓名}.webp`}>
                          <DownloadIcon className="size-3.5 shrink-0" />
                          <span className="truncate">{t('下载高清原图')}</span>
                        </a>
                      </Button>
                      <Button variant="outline" size="sm" className="min-w-[135px] flex-1" asChild>
                        <a href={`/${currentItem.原图}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLinkIcon className="size-3.5 shrink-0" />
                          <span className="truncate">{t('新窗口原图')}</span>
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
