import { CheckIcon, SearchIcon, ZoomInIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { otherMaterialsQuery } from '@/api/otherMaterials'
import { EmptyState } from '@/components/common/EmptyState'
import { ImageViewer } from '@/components/common/ImageViewer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { t } from '@/i18n'
import { OTHER_MATERIAL_CATEGORIES, type OtherMaterial, type OtherMaterialType } from '@/lib/posewearExtras'
import { cn } from '@/lib/utils'
import { useStudio } from '@/store/studioStore'

export function AssetGallery({ initialType = 'expr', inDialog = false }: { initialType?: OtherMaterialType; inDialog?: boolean }) {
  const { data, isPending, isError, refetch } = useQuery(otherMaterialsQuery)
  const { recipe, hydrated, toggleMaterial } = useStudio()
  const [type, setType] = useState(initialType)
  const [subcategory, setSubcategory] = useState('')
  const [query, setQuery] = useState('')
  const [viewChoices, setViewChoices] = useState<Record<string, string>>({})
  const [preview, setPreview] = useState<OtherMaterial | null>(null)
  const thumbnailFrame =
    type === 'expr'
      ? 'aspect-[4/5] bg-media-pose'
      : type === 'hair'
        ? 'aspect-square bg-media-pose'
        : 'aspect-[3/4] bg-media'

  const items = useMemo(() => data?.filter((item) => item.type === type) ?? [], [data, type])
  const subcategories = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of items) counts.set(item.subcategory, (counts.get(item.subcategory) ?? 0) + 1)
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [items])
  const selected = useMemo(() => new Map(recipe.extraImages?.map((img) => [img.id, img.url])), [recipe.extraImages])
  const matches = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return items.filter((item) => {
      if (subcategory && item.subcategory !== subcategory) return false
      if (!words.length) return true
      const text = [
        item.id,
        item.name,
        item.category,
        item.subcategory,
        item.englishName,
        item.prompt,
        t(item.subcategory),
        ...item.angles.map((view) => view.label + ' ' + view.englishLabel),
      ]
        .join(' ')
        .toLowerCase()
      return words.every((word) => text.includes(word))
    })
  }, [items, query, subcategory])

  function chosenView(item: OtherMaterial) {
    const choice = viewChoices[item.id] ?? selected.get(item.id)
    return item.angles.find((view) => view.image === choice) ?? item.angles[0]
  }

  function toggle(item: OtherMaterial) {
    const view = chosenView(item)
    toggleMaterial({
      id: item.id,
      name: item.name,
      url: view.image,
      materialType: item.type,
      materialSubcategory: item.subcategory,
      prompt: [item.prompt, view.label].filter(Boolean).join('，'),
    })
  }

  function selectLabel(item: OtherMaterial) {
    if (selected.get(item.id) === chosenView(item).image) return t('移除参考')
    return selected.has(item.id) ? t('选用此视图') : t('加入参考')
  }

  return (
    <div className={cn('@container/gallery flex min-w-0 flex-col gap-3.5', inDialog && 'min-h-0 flex-1')}>
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1 shrink-0 lg:max-w-md">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={t('搜索名称、分类或关键词')}
            placeholder={t('搜索名称、分类或关键词')}
            className="h-10 rounded-full border-transparent bg-surface pl-10 text-sm shadow-none focus-visible:border-border focus-visible:bg-background"
          />
        </div>
        <div role="group" aria-label={t('素材类别')} className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
          {OTHER_MATERIAL_CATEGORIES.map(({ id, label }) => (
            <button
              type="button"
              key={id}
              aria-pressed={type === id}
              className={cn(
                'shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium transition-colors',
                type === id
                  ? 'bg-primary text-primary-foreground font-semibold'
                  : 'bg-surface text-muted-foreground hover:bg-surface-hover hover:text-foreground'
              )}
              onClick={() => {
                setType(id)
                setSubcategory('')
              }}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label={t('素材子分类')} className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:pb-0">
        {[['', items.length] as const, ...subcategories].map(([key, count]) => (
          <button
            type="button"
            key={key}
            aria-pressed={subcategory === key}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition-colors',
              subcategory === key
                ? 'bg-primary text-primary-foreground font-semibold'
                : 'bg-surface/80 text-muted-foreground hover:bg-surface-hover hover:text-foreground'
            )}
            onClick={() => setSubcategory(key)}
          >
            {key ? t(key) : t('全部')} <span className="ml-0.5 tabular-nums opacity-70">{count}</span>
          </button>
        ))}
      </div>

      <div className={cn(inDialog && 'min-h-0 overflow-y-auto overscroll-contain px-0.5 pb-2')}>
        {isPending ? (
          <p role="status" className="py-6 text-sm text-muted-foreground">
            {t('加载中')}
          </p>
        ) : isError ? (
          <div role="alert" className="space-y-2 py-6 text-sm">
            <p>{t('素材目录加载失败')}</p>
            <Button type="button" variant="outline" className="rounded-full" onClick={() => void refetch()}>
              {t('重新加载')}
            </Button>
          </div>
        ) : !matches.length ? (
          <EmptyState title={t('未找到匹配的素材')} description={t('试试更换搜索词或切换分类')} />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 @min-[34rem]/gallery:grid-cols-3 @min-[46rem]/gallery:grid-cols-4 @min-[56rem]/gallery:grid-cols-5 @min-[68rem]/gallery:grid-cols-6">
            {matches.map((item) => {
              const view = chosenView(item)
              const picked = selected.get(item.id) === view.image
              return (
                <article key={item.id} className="group relative min-w-0">
                  <button
                    type="button"
                    aria-pressed={picked}
                    aria-label={selectLabel(item) + ' · ' + item.name}
                    disabled={!hydrated}
                    onClick={() => toggle(item)}
                    className="block w-full rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-ring"
                  >
                    <div
                      className={cn(
                        'relative overflow-hidden rounded-2xl transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-[0_12px_28px_rgba(0,0,0,0.12)]',
                        thumbnailFrame,
                        picked && 'ring-2 ring-brand ring-offset-2 ring-offset-background'
                      )}
                    >
                      <img
                        src={view.thumbnail}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain transition duration-300 group-hover:scale-[1.03]"
                      />
                      {picked && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm"
                        >
                          <CheckIcon className="size-3.5" />
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2.5 truncate px-1 text-[14px] leading-snug font-semibold" title={item.name}>
                      {item.name}
                    </h3>
                    <div className="mt-0.5 truncate px-1 text-[12px] text-muted-foreground">
                      {t(item.subcategory)}
                    </div>
                  </button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    aria-label={t('预览{label}', { label: item.name })}
                    className="absolute top-2 right-2 h-8 gap-1 rounded-full bg-background/90 px-2.5 shadow-sm backdrop-blur-xs hover:bg-background"
                    onClick={() => setPreview(item)}
                  >
                    <ZoomInIcon className="size-3.5" />
                    {item.angles.length > 1 && <span className="text-[11px] font-semibold tabular-nums">{item.angles.length}</span>}
                  </Button>
                </article>
              )
            })}
          </div>
        )}
      </div>

      {preview && (
        <ImageViewer
          open
          onOpenChange={(open) => {
            if (!open) setPreview(null)
          }}
          title={preview.name}
          alt={preview.name + ' · ' + chosenView(preview).label}
          imageUrl={chosenView(preview).image}
          actions={
            <>
              {preview.angles.length > 1 && (
                <label className="flex items-center gap-1.5 text-sm">
                  {t('参考视图')}
                  <select
                    className="h-9 max-w-40 rounded-full border bg-background px-3 text-xs"
                    value={chosenView(preview).image}
                    onChange={(event) => {
                      const url = event.target.value
                      setViewChoices((choices) => ({ ...choices, [preview.id]: url }))
                    }}
                  >
                    {preview.angles.map((view) => (
                      <option key={view.image} value={view.image}>
                        {t(view.label)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Button
                type="button"
                className="rounded-full bg-brand text-brand-foreground hover:bg-brand-hover"
                disabled={!hydrated}
                onClick={() => toggle(preview)}
              >
                {selectLabel(preview)}
              </Button>
            </>
          }
        />
      )}
    </div>
  )
}
