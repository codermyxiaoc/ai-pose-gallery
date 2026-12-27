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
import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from '@/lib/notifications'
import { costumesQuery } from '@/api/gallery'
import { EmptyState } from '@/components/common/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { referenceImageUrl } from '@/lib/recipeImages'
import { COSTUME_SOURCES, SHISEI_SOURCE_URLS, costumeSourceId, selectCostumeView } from '@/lib/costumeSources'
import { CHARADB_NOTICE_URL } from '@/lib/charadb'
import { useStudio } from '@/store/studioStore'
import type { CostumeItem } from '@/types/gallery'
import { costumeName, localSearchText, t, term } from '@/i18n'

export const Route = createFileRoute('/costumes')({
  staticData: { title: '服装穿搭库' },
  loader: ({ context }) => context.queryClient.ensureQueryData(costumesQuery),
  pendingComponent: () => <Skeleton className="h-[540px] rounded-2xl" />,
  component: CostumesPage,
})

function CostumeThumbnail({
  item,
  onOpen,
  picked,
  onToggle,
}: {
  item: CostumeItem
  onOpen: () => void
  picked: boolean
  onToggle: () => void
}) {
  const [failed, setFailed] = useState(false)
  const openButton = useRef<HTMLButtonElement>(null)
  return (
    <div
      className={cn(
        'relative aspect-2/3 w-full shrink-0 overflow-hidden rounded-2xl bg-media transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]',
        picked && 'ring-2 ring-brand ring-offset-2 ring-offset-background'
      )}
    >
      <button
        ref={openButton}
        type="button"
        aria-label={t('查看 {id} 大图', { id: item.id })}
        onClick={onOpen}
        className="relative block h-full w-full cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {!failed && (
          <img
            src={referenceImageUrl(item.缩略图)}
            alt={costumeName(item)}
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
          />
        )}
        <span className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1">
          <span
            className="max-w-[52%] truncate rounded-full bg-black/65 px-2 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur-xs"
            title={item.id}
          >
            {item.id}
          </span>
          <span className="truncate rounded-full bg-background/90 px-2 py-0.5 text-[10.5px] font-medium text-foreground shadow-xs backdrop-blur-xs">
            {term(item.分类)}
          </span>
        </span>
      </button>
      <button
        type="button"
        onClick={onToggle}
        className={cn(
          'absolute bottom-2.5 left-2.5 inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-white shadow-sm transition',
          picked ? 'bg-emerald-600' : 'bg-black/72 backdrop-blur-xs hover:bg-brand'
        )}
      >
        {picked ? <CheckIcon className="size-3" /> : <PlusIcon className="size-3" />}
        {picked ? t('已选') : t('加入配方')}
      </button>
      {failed && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/90 p-2 text-center">
          <p role="status" className="text-xs text-muted-foreground">
            {t('图片加载失败')}
          </p>
          <Button
            type="button"
            variant="outline"
            className="pointer-events-auto min-h-11 rounded-full"
            aria-label={t('重新加载 {id} 缩略图', { id: item.id })}
            onClick={() => {
              setFailed(false)
              openButton.current?.focus()
            }}
          >
            {t('重新加载')}
          </Button>
        </div>
      )}
    </div>
  )
}

function CostumesPage() {
  const { data: costumes } = useSuspenseQuery(costumesQuery)
  const { recipe, toggleCostume } = useStudio()
  const selectedCostume = recipe.mode === 'character' ? recipe.characterCostume : recipe.costume

  const [source, setSource] = useState('all')
  const [view, setView] = useState({ itemId: '', id: 'front' })
  const [category, setCategory] = useState('')
  const [kind, setKind] = useState('全部')
  const [tag, setTag] = useState('all')
  const [query, setQuery] = useState('')
  const [shown, setShown] = useState(60)
  const [viewerIndex, setViewerIndex] = useState<number | null>(null)

  const baseCostumes = useMemo(
    () =>
      costumes.filter(
        (x) =>
          (source === 'all' || costumeSourceId(x) === source) &&
          (kind === '全部' || (x.一级分类 || '现实') === kind)
      ),
    [costumes, kind, source]
  )
  const activeTag =
    tag === 'all' || baseCostumes.some((x) => (!category || x.分类 === category) && x.标签.includes(tag))
      ? tag
      : 'all'

  const categories = useMemo(() => [...new Set(baseCostumes.map((x) => x.分类))], [baseCostumes])

  const allTags = useMemo(() => {
    const subset = baseCostumes.filter((x) => !category || x.分类 === category)
    return [...new Set(subset.flatMap((x) => x.标签 || []))]
  }, [baseCostumes, category])

  const q = query.trim().toLowerCase()

  const filtered = useMemo(() => {
    return baseCostumes.filter((item) => {
      if (category && item.分类 !== category) return false
      if (activeTag !== 'all' && !(item.标签 || []).includes(activeTag)) return false
      if (
        q &&
        !`${item.检索} ${localSearchText([costumeName(item), item.分类, ...(item.标签 || [])])}`
          .toLowerCase()
          .includes(q)
      )
        return false
      return true
    })
  }, [baseCostumes, category, activeTag, q])

  const viewedItem = viewerIndex !== null ? filtered[viewerIndex] : null
  const currentItem = viewedItem
    ? selectCostumeView(viewedItem, view.itemId === viewedItem.id ? view.id : 'front')
    : null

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

  return (
    <>
      <PageHeader
        title={t('服装穿搭库')}
        actions={
          <div className="inline-flex items-center rounded-full bg-surface p-1" aria-label={t('服装一级分类')}>
            {['全部', '现实', '二次元'].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={kind === value}
                onClick={() => {
                  setKind(value)
                  setCategory('')
                  setTag('all')
                  setShown(60)
                  setViewerIndex(null)
                }}
                className={cn(
                  'rounded-full px-3.5 py-1 text-xs font-medium transition-all',
                  kind === value
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {value === '全部' ? t('全部') : term(value)}
              </button>
            ))}
          </div>
        }
      />

      {/* 极简搜索与筛选栏 */}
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
              placeholder={t('搜索服装款式、颜色、材质、英文词条 (如 denim, lace, 针织, 迷你裙)…')}
              className="h-10 rounded-full border-transparent bg-surface pl-10 text-sm shadow-none focus-visible:border-border focus-visible:bg-background"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={source}
              onValueChange={(value) => {
                setSource(value)
                setCategory('')
                setTag('all')
                setShown(60)
                setViewerIndex(null)
              }}
            >
              <SelectTrigger
                aria-label={t('服装来源')}
                className="h-10 w-[190px] rounded-full border-transparent bg-surface px-4 text-xs font-medium shadow-none hover:bg-surface-hover"
              >
                <SelectValue placeholder={t('全部来源')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('全部来源')}</SelectItem>
                {COSTUME_SOURCES.map((entry) => (
                  <SelectItem key={entry.id} value={entry.id}>
                    {t(entry.label)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={activeTag}
              onValueChange={(v) => {
                setTag(v)
                setShown(60)
              }}
            >
              <SelectTrigger className="h-10 w-[180px] rounded-full border-transparent bg-surface px-4 text-xs font-medium shadow-none hover:bg-surface-hover">
                <SelectValue placeholder={t('单品/颜色标签')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('全部单品与颜色标签')}</SelectItem>
                {allTags.map((itemTag) => (
                  <SelectItem key={itemTag} value={itemTag}>
                    {term(itemTag)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              variant="ghost"
              size="sm"
              className="h-9 rounded-full px-3 text-xs text-muted-foreground hover:bg-surface hover:text-foreground"
              onClick={() => {
                setCategory('')
                setTag('all')
                setQuery('')
                setKind('全部')
                setSource('all')
                setShown(60)
              }}
            >
              <RotateCcwIcon className="size-3.5" />
              {t('重置')}
            </Button>
          </div>
        </div>

        {/* 分类筛选药丸 */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
          <button
            type="button"
            onClick={() => {
              setCategory('')
              setTag('all')
              setShown(60)
            }}
            className={cn(
              'shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
              category === ''
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground'
            )}
          >
            {t('全部穿搭')} <span className="ml-0.5 tabular-nums opacity-70">{baseCostumes.length}</span>
          </button>
          {categories.map((c) => {
            const cnt = baseCostumes.filter((x) => x.分类 === c).length
            return (
              <button
                key={c}
                type="button"
                onClick={() => {
                  setCategory(c)
                  setTag('all')
                  setShown(60)
                }}
                className={cn(
                  'shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
                  category === c
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground'
                )}
              >
                {term(c)} <span className="ml-0.5 tabular-nums opacity-70">{cnt}</span>
              </button>
            )
          })}
        </div>

        {/* 来源许可简注 */}
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-muted-foreground/85">
          {COSTUME_SOURCES.filter(
            (entry) =>
              (source === 'all' || source === entry.id) &&
              (kind === '全部' || (['gia-anime', 'charadb'].includes(entry.id) ? '二次元' : '现实') === kind)
          ).map((entry) => (
            <p key={entry.id}>
              <a href={entry.url} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                {t(entry.label)}
              </a>
              {t('：')}
              {t(entry.notice)}
            </p>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={t('没有找到匹配的服装穿搭')} description={t('试试更换搜索词或切换分类')} />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
          {filtered.slice(0, shown).map((item, idx) => {
            const picked = selectedCostume?.id === item.id
            return (
              <article key={item.id} className="group flex min-w-0 flex-col">
                <CostumeThumbnail
                  key={item.缩略图}
                  item={item}
                  onOpen={() => setViewerIndex(idx)}
                  picked={picked}
                  onToggle={() => toggleCostume(item)}
                />

                <div className="flex flex-1 flex-col justify-between px-1 pt-2.5">
                  <div>
                    <h3 className="line-clamp-2 text-[14px] leading-snug font-semibold" title={costumeName(item)}>
                      {costumeName(item)}
                    </h3>
                    <div className="mt-0.5 truncate text-[12px] text-muted-foreground">
                      {t(item.来源 || 'ギア · 现实服装')}
                    </div>
                    {(item.标签 || []).length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {(item.标签 || []).slice(0, 4).map((itemTag) => (
                          <span
                            key={itemTag}
                            className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] text-muted-foreground"
                          >
                            {term(itemTag)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {shown < filtered.length && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            className="h-10 rounded-full px-6"
            onClick={() => setShown((s) => s + 60)}
          >
            {t('加载更多（剩余 {n} 套）', { n: filtered.length - shown })}
          </Button>
        </div>
      )}

      {/* 服装详情弹窗 */}
      <Dialog open={viewerIndex !== null} onOpenChange={(o) => !o && setViewerIndex(null)}>
        <DialogContent className="max-h-[90dvh] w-[95vw] max-w-4xl overflow-y-auto rounded-2xl border-border/80 bg-card p-0 sm:max-w-4xl">
          {currentItem && viewerIndex !== null && (() => {
            const picked =
              selectedCostume?.id === currentItem.id &&
              (selectedCostume.selectedView || 'front') === (currentItem.selectedView || 'front')
            return (
              <div className="grid md:grid-cols-[1fr_320px]">
                <div className="relative flex max-h-[78dvh] min-h-[min(380px,65dvh)] items-center justify-center bg-media p-4">
                  <ZoomViewport
                    imageUrl={referenceImageUrl(currentItem.预览图 || currentItem.原图)}
                    alt={costumeName(currentItem)}
                    className="min-h-0 h-[58dvh]"
                  />
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={t('上一张图片')}
                    className="absolute top-1/2 left-3 min-h-11 min-w-11 -translate-y-1/2 rounded-full shadow-md"
                    onClick={() => setViewerIndex((viewerIndex - 1 + filtered.length) % filtered.length)}
                  >
                    <ChevronLeftIcon className="size-4" />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label={t('下一张图片')}
                    className="absolute top-1/2 right-3 min-h-11 min-w-11 -translate-y-1/2 rounded-full shadow-md"
                    onClick={() => setViewerIndex((viewerIndex + 1) % filtered.length)}
                  >
                    <ChevronRightIcon className="size-4" />
                  </Button>
                </div>

                <div className="flex flex-col justify-between gap-4 border-t p-5 md:border-t-0 md:border-l">
                  <div className="space-y-4">
                    <DialogHeader>
                      <div className="flex items-center gap-2">
                        <Badge>{term(currentItem.分类)}</Badge>
                        <Badge variant="outline" title={currentItem.id}>
                          {currentItem.id}
                        </Badge>
                      </div>
                      <DialogTitle className="mt-2 text-base leading-snug">{costumeName(currentItem)}</DialogTitle>
                      <p className="text-xs text-muted-foreground">
                        {t('来源：')}
                        {t(currentItem.来源 || 'ギア（@giaaibusi）')}
                      </p>
                      {currentItem.source === 'shisei' && (
                        <div className="space-y-2 text-xs text-muted-foreground">
                          <p>{t('Shisei / wquguru · CC0 · AI 生成服装参考，并非专业复原。')}</p>
                          <div className="flex flex-wrap gap-x-3 gap-y-2" aria-label={t('Shisei 来源与许可')}>
                            <a className="underline" href={SHISEI_SOURCE_URLS.repository} target="_blank" rel="noopener noreferrer">
                              {t('原仓库')}
                            </a>
                            <a className="underline" href={SHISEI_SOURCE_URLS.catalog} target="_blank" rel="noopener noreferrer">
                              {t('条目目录（{id}，固定版本）', { id: currentItem.id.replace('shisei-', '') })}
                            </a>
                            <a className="underline" href={SHISEI_SOURCE_URLS.license} target="_blank" rel="noopener noreferrer">
                              {t('图片许可证（CC0）')}
                            </a>
                          </div>
                        </div>
                      )}
                      {currentItem.source === 'charadb' && (
                        <a className="text-xs underline" href={CHARADB_NOTICE_URL} target="_blank" rel="noopener noreferrer">
                          {t('图片仅作参考，禁止真人、未成年人及再分发；查看原作者条件')}
                        </a>
                      )}
                    </DialogHeader>

                    {currentItem.views && (
                      <div className="flex flex-wrap gap-1.5" aria-label={t('服装视角')}>
                        {currentItem.views.map((entry) => (
                          <Button
                            key={entry.id}
                            size="sm"
                            className="rounded-full"
                            variant={currentItem.selectedView === entry.id ? 'default' : 'outline'}
                            aria-pressed={currentItem.selectedView === entry.id}
                            onClick={() => setView({ itemId: currentItem.id, id: entry.id })}
                          >
                            {term(entry.label)}
                          </Button>
                        ))}
                      </div>
                    )}

                    <div>
                      <div className="mb-1.5 text-xs font-medium text-muted-foreground">{t('中文单品与色彩标签')}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {(currentItem.标签 || []).map((itemTag) => (
                          <Badge key={itemTag} variant="secondary" className="text-xs">
                            {term(itemTag)}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-muted-foreground">
                        <span>{t('英文 Prompt 词条')}</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(currentItem.关键词)
                            toast.success(t('已复制英文服装 Prompt'))
                          }}
                          className="flex items-center gap-1 text-foreground hover:underline"
                        >
                          <CopyIcon className="size-3" />
                          {t('复制')}
                        </button>
                      </div>
                      <div className="rounded-xl bg-surface p-3 font-mono text-xs leading-relaxed">
                        {currentItem.关键词}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <Button
                      onClick={() => toggleCostume(currentItem)}
                      className={cn(
                        'h-10 rounded-xl font-semibold',
                        !picked && 'bg-brand text-brand-foreground hover:bg-brand-hover'
                      )}
                      variant={picked ? 'secondary' : 'default'}
                    >
                      {picked ? <CheckIcon className="size-4" /> : <PlusIcon className="size-4" />}
                      {picked ? t('已在角色配方中（点击移除）') : t('加入角色配方')}
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <Button variant="outline" size="sm" className="rounded-xl" asChild>
                        <a
                          href={referenceImageUrl(currentItem.原图)}
                          download={['charadb', 'gia-anime'].includes(currentItem.source || '') ? undefined : `${currentItem.id}.webp`}
                          target={['charadb', 'gia-anime'].includes(currentItem.source || '') ? '_blank' : undefined}
                          rel="noopener noreferrer"
                        >
                          <DownloadIcon className="size-3.5" />
                          {['charadb', 'gia-anime'].includes(currentItem.source || '') ? t('前往来源原图') : t('下载高清原图')}
                        </a>
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-xl" asChild>
                        <a
                          href={
                            currentItem.source === 'shisei'
                              ? referenceImageUrl(currentItem.原图)
                              : currentItem.来源地址 || referenceImageUrl(currentItem.原图)
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLinkIcon className="size-3.5" />
                          {['charadb', 'gia-anime'].includes(currentItem.source || '') ? t('原作者站点') : t('新窗口原图')}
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
