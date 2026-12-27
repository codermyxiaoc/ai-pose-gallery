import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import {
  ArrowRightIcon,
  CircleAlertIcon,
  CopyIcon,
  DicesIcon,
  DownloadIcon,
  ImagePlusIcon,
  KeyRoundIcon,
  LoaderCircleIcon,
  RotateCcwIcon,
  ShirtIcon,
  SparklesIcon,
  Trash2Icon,
  UserRoundIcon,
  WandSparklesIcon,
  XIcon,
} from 'lucide-react'
import { type ChangeEvent, type DragEvent, useEffect, useMemo, useRef, useState } from 'react'
import { charactersQuery } from '@/api/gallery'
import { Field, Section } from '@/components/common/FormSection'
import { ImageViewer } from '@/components/common/ImageViewer'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { characterName, characterTitle, costumeName, getLang, loadEnCharacterPromptData, portraitTitle, t } from '@/i18n'
import {
  BODY_TYPE_OPTIONS,
  buildCharacterSheetPrompt,
  CHARACTER_SHEET_PRESETS,
  CHARACTER_SHEET_TEMPLATES,
  type CharacterSheetDraft,
  type CharacterSheetPromptLang,
  type CharacterSheetSource,
  type CharacterSheetStyle,
  type CharacterSheetTemplateId,
  draftFromCharacterCard,
  getDefaultDraft,
  getPresetDraft,
  getTemplateMeta,
  switchCharacterSheetLanguage,
} from '@/lib/characterSheetPrompt'
import { idbRead, idbWrite } from '@/lib/idbStorage'
import { toast } from '@/lib/notifications'
import { durableImage } from '@/lib/persistentImages'
import { referenceImageUrl } from '@/lib/recipeImages'
import { fileToDataUrl, PROVIDER_META } from '@/services/aiGenerator'
import { type CharacterSheetProviderId, generateCharacterSheetImage } from '@/services/characterSheetGenerator'
import { useStudio } from '@/store/studioStore'
import type { CharacterCardItem } from '@/types/gallery'

export const Route = createFileRoute('/character-studio')({
  staticData: { title: '角色卡创作台' },
  validateSearch: (search: Record<string, unknown>): { base?: string } =>
    typeof search.base === 'string' && search.base ? { base: search.base } : {},
  loaderDeps: ({ search }) => ({ base: search.base }),
  loader: async ({ context, deps }) => {
    if (!deps.base) return null
    const cards = await context.queryClient.ensureQueryData(charactersQuery)
    const card = cards.find((entry) => entry.id === deps.base)
    if (!card) return null
    const enData = getLang() === 'en' ? await loadEnCharacterPromptData() : null
    return { card, enData }
  },
  component: CharacterStudioRoute,
})

const MY_SHEETS_IDB_KEY = 'pose_atlas_my_character_sheets_v1'
const SUPPORTED_PROVIDERS: CharacterSheetProviderId[] = ['gpt', 'gemini', 'qwen', 'doubao']

interface RefImageItem {
  id: string
  name: string
  url: string
}

interface SavedCharacterSheet {
  id: string
  createdAt: number
  imageUrl: string
  width: number
  height: number
  template: CharacterSheetTemplateId
  model: string
  provider: CharacterSheetProviderId
  prompt: string
  customPrompt?: string | null
  draft: CharacterSheetDraft
  source?: CharacterSheetSource
}

async function makeSheet(input: Omit<SavedCharacterSheet, 'width' | 'height' | 'createdAt' | 'id'>) {
  const image = new Image()
  image.src = input.imageUrl
  await image.decode()
  return {
    ...input,
    id: `my_char_${crypto.randomUUID()}`,
    createdAt: Date.now(),
    width: image.naturalWidth,
    height: image.naturalHeight,
  }
}

function downloadName(sheet: SavedCharacterSheet) {
  const format = sheet.imageUrl.match(/^data:image\/(webp|png|jpeg);/i)?.[1] || 'png'
  return `${sheet.draft.name || 'character_sheet'}.${format}`
}

interface EditorDraft {
  draft: CharacterSheetDraft
  refs: RefImageItem[]
  customPrompt: string | null
  source: CharacterSheetSource
}

const historyQuery = {
  queryKey: [MY_SHEETS_IDB_KEY],
  queryFn: async () => (await idbRead<SavedCharacterSheet[]>(MY_SHEETS_IDB_KEY)) ?? [],
  staleTime: 0,
}

async function updateHistory(change: (saved: SavedCharacterSheet[]) => SavedCharacterSheet[]) {
  const save = async () => {
    const next = change(await historyQuery.queryFn())
    await idbWrite(MY_SHEETS_IDB_KEY, next)
    return next
  }
  return navigator.locks ? navigator.locks.request(MY_SHEETS_IDB_KEY, save) : save()
}

async function copySheetPrompt(prompt: string) {
  try {
    await navigator.clipboard.writeText(prompt)
    toast.success(t('已复制角色卡提示词'))
  } catch {
    toast.error(t('复制失败，请手动复制'))
  }
}

function CharacterStudioRoute() {
  const { base } = Route.useSearch()
  const seed = Route.useLoaderData()
  return <CharacterStudioPage key={base} base={base} seed={seed} />
}

function TemplateMiniDiagram({ id }: { id: CharacterSheetTemplateId }) {
  if (id === 'outfit') {
    return (
      <div className="grid h-10 w-15 shrink-0 grid-cols-12 gap-0.5 rounded-md border border-border/70 bg-muted/60 p-1">
        <div className="col-span-7 grid grid-cols-3 gap-0.5">
          <div className="rounded-[2px] bg-foreground/20" />
          <div className="rounded-[2px] bg-foreground/20" />
          <div className="rounded-[2px] bg-foreground/20" />
        </div>
        <div className="col-span-5 grid grid-cols-2 grid-rows-3 gap-0.5">
          <div className="rounded-[2px] bg-primary/35" />
          <div className="rounded-[2px] bg-primary/35" />
          <div className="rounded-[2px] bg-primary/25" />
          <div className="rounded-[2px] bg-primary/25" />
          <div className="col-span-2 rounded-[2px] bg-primary/45" />
        </div>
      </div>
    )
  }
  if (id === 'lineup') {
    return (
      <div className="grid h-10 w-15 shrink-0 grid-cols-6 gap-0.5 rounded-md border border-border/70 bg-muted/60 p-1">
        <div className="rounded-[2px] bg-foreground/20" />
        <div className="rounded-[2px] bg-foreground/20" />
        <div className="rounded-[2px] bg-foreground/20" />
        <div className="rounded-[2px] bg-primary/35" />
        <div className="rounded-[2px] bg-primary/35" />
        <div className="rounded-[2px] bg-primary/35" />
      </div>
    )
  }
  if (id === 'studio') {
    return (
      <div className="grid h-10 w-15 shrink-0 grid-cols-12 gap-0.5 rounded-md border border-border/70 bg-muted/60 p-1">
        <div className="col-span-5 rounded-[2px] bg-primary/40" />
        <div className="col-span-7 grid grid-cols-3 gap-0.5">
          <div className="rounded-[2px] bg-foreground/20" />
          <div className="rounded-[2px] bg-foreground/20" />
          <div className="rounded-[2px] bg-foreground/20" />
        </div>
      </div>
    )
  }
  return (
    <div className="grid h-10 w-15 shrink-0 grid-cols-12 gap-0.5 rounded-md border border-border/70 bg-muted/60 p-1">
      <div className="col-span-3 rounded-[2px] bg-primary/35" />
      <div className="col-span-6 grid grid-cols-3 gap-0.5">
        <div className="rounded-[2px] bg-foreground/20" />
        <div className="rounded-[2px] bg-foreground/20" />
        <div className="rounded-[2px] bg-foreground/20" />
      </div>
      <div className="col-span-3 grid grid-rows-3 gap-0.5">
        <div className="rounded-[2px] bg-primary/25" />
        <div className="rounded-[2px] bg-primary/25" />
        <div className="rounded-[2px] bg-primary/25" />
      </div>
    </div>
  )
}

function CharacterStudioPage({ base, seed }: { base?: string; seed: ReturnType<typeof Route.useLoaderData> }) {
  const { apiConfig, recipe, setCharacter } = useStudio()
  const qc = useQueryClient()
  const navigate = useNavigate()
  const referenceCostume = recipe.mode === 'character' ? recipe.characterCostume ?? recipe.costume : recipe.costume

  const defaultProvider: CharacterSheetProviderId = SUPPORTED_PROVIDERS.includes(
    apiConfig.activeProvider as CharacterSheetProviderId
  )
    ? (apiConfig.activeProvider as CharacterSheetProviderId)
    : SUPPORTED_PROVIDERS.find((id) => apiConfig.providers[id].apiKey.trim()) ?? 'gpt'

  const [provider, setProvider] = useState<CharacterSheetProviderId>(defaultProvider)
  const draftKey = useMemo(() => ['character-studio-draft', base ?? ''], [base])
  const { data: initial } = useQuery<EditorDraft>({ queryKey: draftKey, queryFn: skipToken })
  const [draft, setDraft] = useState<CharacterSheetDraft>(() => {
    if (initial) return initial.draft
    const defaults = getDefaultDraft(getLang() === 'en' ? 'en' : 'zh')
    if (!seed) return defaults
    const { card, enData } = seed
    return draftFromCharacterCard(card, defaults, enData
      ? { character: enData.characters[card.id], terms: enData.terms } : undefined)
  })
  const [customPrompt, setCustomPrompt] = useState<string | null>(initial?.customPrompt ?? null)
  const [refs, setRefs] = useState<RefImageItem[]>(initial?.refs ?? [])
  const [isDragging, setIsDragging] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState('')
  const [selectedId, setSelectedId] = useState('')
  const [unsaved, setUnsaved] = useState<SavedCharacterSheet | null>(null)
  const { data: savedSheets = [], isError: historyError } = useQuery(historyQuery)
  const currentSheet = unsaved ?? savedSheets.find((s) => s.id === selectedId) ?? savedSheets[0]
  const [zoom, setZoom] = useState<{ url: string; title: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [source, setSource] = useState<CharacterSheetSource>(initial?.source ?? { card: seed?.card })
  const referenceCard = source.card ?? seed?.card ?? recipe.character
  const submitting = useRef(false)
  const previewRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<HTMLDivElement>(null)

  const revealOnMobile = (panel: HTMLDivElement | null) => {
    if (window.matchMedia('(max-width: 1023px)').matches) {
      panel?.scrollIntoView({ block: 'start' })
    }
  }

  useEffect(() => {
    // Keep a separate in-memory draft per source, including uploads, when navigating to settings.
    qc.setQueryData<EditorDraft>(draftKey, { draft, refs, customPrompt, source })
  }, [draft, refs, customPrompt, source, qc, draftKey])

  const persistSheets = async (change: (current: SavedCharacterSheet[]) => SavedCharacterSheet[]) => {
    const next = await updateHistory(change)
    await qc.cancelQueries({ queryKey: historyQuery.queryKey })
    qc.setQueryData(historyQuery.queryKey, next)
  }

  const templateMeta = getTemplateMeta(draft.template)
  const autoPrompt = useMemo(
    () => buildCharacterSheetPrompt(draft, refs.length),
    [draft, refs.length]
  )
  const prompt = customPrompt ?? autoPrompt

  const providerCfg = apiConfig.providers[provider]
  const providerMeta = PROVIDER_META[provider]
  const activeModel = providerCfg.model === 'custom' ? providerCfg.customModel.trim() : providerCfg.model
  const hasApiKey = Boolean(providerCfg.apiKey.trim())

  const updateDraft = <K extends keyof CharacterSheetDraft>(key: K, value: CharacterSheetDraft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setCustomPrompt(null)
  }

  const handlePromptLangChange = async (nextLang: CharacterSheetPromptLang) => {
    if (nextLang === draft.promptLang) return
    const card = source.card
    const enData = card ? await loadEnCharacterPromptData() : null
    setDraft((cur) => switchCharacterSheetLanguage(
      cur, nextLang, source,
      card && enData ? { character: enData.characters[card.id], terms: enData.terms } : undefined,
    ))
    setCustomPrompt(null)
  }

  const processFiles = async (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'))
    const imgFiles = images.slice(0, Math.max(0, 4 - refs.length))
    if (imgFiles.length < images.length) {
      toast.info(t('最多支持添加 4 张参考图'))
    }
    if (!imgFiles.length) return
    try {
      const added: RefImageItem[] = []
      for (const file of imgFiles) {
        const url = await fileToDataUrl(file)
        added.push({
          id: crypto.randomUUID(),
          name: file.name.replace(/\.[^.]+$/, '').slice(0, 18) || t('参考图'),
          url,
        })
      }
      setRefs((prev) => [...prev, ...added].slice(0, 4))
      setCustomPrompt(null)
      toast.success(t('已添加 {n} 张参考图', { n: added.length }))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t('图片读取失败'))
    }
  }

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return
      const files = Array.from(e.clipboardData?.items || [])
        .filter((it) => it.type.startsWith('image/'))
        .map((it) => it.getAsFile())
        .filter(Boolean) as File[]
      if (files.length > 0) {
        e.preventDefault()
        void processFiles(files)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    await processFiles(Array.from(e.target.files || []))
    e.target.value = ''
  }

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    setIsDragging(false)
    await processFiles(Array.from(e.dataTransfer.files || []))
  }

  const addRefFromUrl = (name: string, rawPath: string) => {
    const url = referenceImageUrl(rawPath)
    if (refs.some((r) => r.url === url)) {
      toast.info(t('该参考图已在列表中'))
      return
    }
    if (refs.length >= 4) {
      toast.error(t('最多支持添加 4 张参考图'))
      return
    }
    const added = { id: crypto.randomUUID(), name, url }
    setRefs((prev) => [...prev, added].slice(0, 4))
    setCustomPrompt(null)
    toast.success(t('已带入参考图：{name}', { name }))
  }

  const handleRandomInspiration = async () => {
    try {
      const isEnPrompt = draft.promptLang === 'en'
      const [list, enData] = await Promise.all([
        qc.ensureQueryData(charactersQuery),
        isEnPrompt ? loadEnCharacterPromptData() : Promise.resolve(null),
      ])
      const picked = list[Math.floor(Math.random() * list.length)]
      if (picked) {
        setSource({ card: picked })
        setDraft((cur) =>
          draftFromCharacterCard(
            picked,
            cur,
            enData ? { character: enData.characters[picked.id], terms: enData.terms } : undefined,
          ),
        )
        setCustomPrompt(null)
        toast.success(t('已填入随机角色灵感：{name}', { name: characterName(picked) }))
      }
    } catch {
      const fallback = CHARACTER_SHEET_PRESETS[Math.floor(Math.random() * CHARACTER_SHEET_PRESETS.length)]
      setSource({ presetId: fallback.id })
      setDraft((cur) => ({ ...cur, ...getPresetDraft(fallback, cur.promptLang) }))
      setCustomPrompt(null)
    }
  }

  const handleGenerate = async () => {
    if (submitting.current) return
    if (!prompt.trim()) {
      toast.error(t('请先填写角色卡提示词'))
      return
    }
    if (draft.age && (!Number.isInteger(Number(draft.age)) || Number(draft.age) < 18)) {
      toast.error(t('请填写 18 岁及以上的年龄'))
      return
    }
    if (!hasApiKey) {
      toast.error(t('请先前往 API 接口配置填写 {name} 的 API Key', { name: providerMeta.shortName }))
      return
    }
    submitting.current = true
    setIsGenerating(true)
    revealOnMobile(previewRef.current)
    setError('')
    try {
      const res = await generateCharacterSheetImage({
        provider,
        prompt,
        referenceUrls: refs.map((r) => r.url),
        aspectRatio: templateMeta.aspectRatio,
        gptSize: templateMeta.gptSize,
        config: apiConfig,
      })
      let imageUrl = res.imageUrl
      try {
        imageUrl = await durableImage(imageUrl)
      } catch {
        toast.warning(t('生成完成，图片链接可能会过期，请及时下载'))
      }
      const record = await makeSheet({
        imageUrl,
        template: draft.template,
        model: res.modelUsed,
        provider,
        prompt,
        customPrompt,
        draft,
        source,
      })
      try {
        await persistSheets((saved) => [record, ...saved].slice(0, 30))
        setSelectedId(record.id)
        setUnsaved(null)
        toast.success(t('角色卡生成完成，已保存到「我的角色卡」'))
      } catch {
        setUnsaved(record)
        toast.error(t('卡片已生成，保存失败，请先下载'))
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : t('生成失败')
      setError(msg)
      toast.error(msg)
    } finally {
      submitting.current = false
      setIsGenerating(false)
    }
  }

  const sendToStudio = (sheet: SavedCharacterSheet) => {
    const [width, height] = getTemplateMeta(sheet.template).gptSize.split('x').map(Number)
    const item: CharacterCardItem = {
      source: 'upload',
      id: sheet.id,
      姓名: sheet.draft.name || t('自创角色'),
      性别: sheet.draft.gender,
      年龄: sheet.draft.age || '23',
      身高: sheet.draft.height || '167 cm',
      画风: sheet.draft.style,
      分类: t('我的角色卡'),
      发型: sheet.draft.appearance.slice(0, 24),
      标题: sheet.draft.outfit.slice(0, 36) || t('原创角色设定卡'),
      标签: [],
      穿搭摘要: sheet.draft.outfit,
      色卡: sheet.draft.palette.split(/[、,，]/).map((c) => c.trim()).filter(Boolean),
      宽: sheet.width || width,
      高: sheet.height || height,
      字节数: 0,
      缩略图: sheet.imageUrl,
      原图: sheet.imageUrl,
      检索: `${sheet.draft.name} ${sheet.draft.outfit}`,
    }
    setCharacter(item)
    toast.success(t('已载入合成台「角色卡模式」，挑个姿势就能出图！'))
    void navigate({ to: '/studio' })
  }

  const removeSheet = async (id?: string) => {
    if (!window.confirm(id ? t('删除这张角色卡？') : t('清空我的角色卡？'))) return
    try {
      await persistSheets((saved) => id ? saved.filter((s) => s.id !== id) : [])
      if (!id || id === selectedId) setSelectedId('')
      if (!id) toast.success(t('已清空本地角色卡记录'))
    } catch {
      toast.error(t('角色卡保存失败'))
    }
  }

  return (
    <>
      <PageHeader
        title={t('角色卡创作台')}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to="/characters">
                <SparklesIcon className="size-3.5" />
                {t('浏览 1,000 张角色卡库')}
              </Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/settings">
                <KeyRoundIcon className="size-3.5" />
                {hasApiKey ? t('{name} 已配置', { name: providerMeta.shortName }) : t('配置 API Key')}
              </Link>
            </Button>
          </div>
        }
      />

      {base && !seed && <p role="status" className="mb-3 text-sm text-muted-foreground">{t('未找到此角色卡')}</p>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        {/* 左栏：模板、参考图、设定表单、Prompt 与吸底生成按钮 */}
        <div
          ref={editorRef}
          className="flex min-w-0 scroll-mt-20 flex-col gap-4 lg:col-span-7"
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          {/* 1. 版式模板 */}
          <Section title={t('1. 选择角色卡版式')} className="@lg/section:grid-cols-1">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CHARACTER_SHEET_TEMPLATES.map((tpl) => {
                const active = draft.template === tpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateDraft('template', tpl.id)}
                    className={`flex items-center gap-3 rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border/70 bg-background hover:border-foreground/30'
                    }`}
                  >
                    <TemplateMiniDiagram id={tpl.id} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold">{t(tpl.label)}</span>
                        <Badge variant="secondary" className="h-4 px-1.5 font-mono text-[10px]">
                          {tpl.aspectRatio}
                        </Badge>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                        {t(tpl.summary)}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </Section>

          {/* 2. 可选参考图（0张=纯原创，1~4张=参考图转三视图角色卡） */}
          <Section
            title={t('2. 参考图（可选 · 不传即纯文字原创）')}
            className="@lg/section:grid-cols-1"
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                {recipe.portrait && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    onClick={() =>
                      addRefFromUrl(
                        `${t('人像')} · ${portraitTitle(recipe.portrait!)}`,
                        recipe.portrait!.原图 || recipe.portrait!.缩略图
                      )
                    }
                  >
                    <UserRoundIcon className="size-3" />
                    {t('带入配方人像')}
                  </Button>
                )}
                {referenceCostume && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2 text-[11px]"
                    onClick={() =>
                      addRefFromUrl(
                        `${t('服装')} · ${costumeName(referenceCostume)}`,
                        referenceCostume.预览图 || referenceCostume.原图 || referenceCostume.缩略图
                      )
                    }
                  >
                    <ShirtIcon className="size-3" />
                    {t('带入配方服装')}
                  </Button>
                )}
              </div>
            }
          >
            {referenceCard && (
              <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl bg-muted/55 p-2.5">
                <button type="button" className="flex min-w-0 flex-1 basis-44 cursor-zoom-in items-center gap-3 text-left"
                  aria-label={t('放大角色卡')}
                  onClick={() => setZoom({ url: referenceImageUrl(referenceCard.原图), title: characterName(referenceCard) })}
                >
                  <img src={referenceImageUrl(referenceCard.缩略图)} className="aspect-3/2 w-24 shrink-0 rounded-lg bg-white object-contain" alt="" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{characterName(referenceCard)}</span>
                    <span className="mt-1 line-clamp-2 text-xs text-muted-foreground">{characterTitle(referenceCard)}</span>
                  </span>
                </button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full text-xs"
                  disabled={refs.length >= 4 || refs.some((ref) => ref.url === referenceImageUrl(referenceCard.原图))}
                  onClick={() => addRefFromUrl(characterName(referenceCard), referenceCard.原图)}
                >
                  <ImagePlusIcon className="size-3.5" />
                  {t('带入角色卡')}
                </Button>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
            />
            <div
              className={`rounded-xl border border-dashed p-3 transition ${
                isDragging ? 'border-primary bg-primary/5' : 'border-border/80 bg-background'
              }`}
            >
              {refs.length > 0 && (
                <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {refs.map((item) => (
                    <div key={item.id} className="group relative overflow-hidden rounded-lg border bg-muted/40">
                      <button
                        type="button"
                        className="block w-full cursor-zoom-in"
                        onClick={() => setZoom({ url: item.url, title: item.name })}
                      >
                        <img src={item.url} alt={item.name} className="aspect-3/4 w-full object-contain" />
                      </button>
                      <button
                        type="button"
                        aria-label={t('移除参考图')}
                        onClick={() => {
                          setRefs((prev) => prev.filter((x) => x.id !== item.id))
                          setCustomPrompt(null)
                        }}
                        className="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-destructive"
                      >
                        <XIcon className="size-3" />
                      </button>
                      <div className="truncate px-1.5 py-1 text-[10px] text-muted-foreground">{item.name}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  {refs.length === 0
                    ? t('当前为纯文生图原创模式；也可上传照片 / OC 图或直接 Ctrl+V / ⌘V 粘贴，将人物一键转为三视图设定卡（最多 4 张）。')
                    : t('已添加 {n} / 4 张参考图：生成时将优先锁定参考图人物五官、发型与可见穿搭。', { n: refs.length })}
                </p>
                {refs.length < 4 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlusIcon className="size-3.5" />
                    {t('上传参考图')}
                  </Button>
                )}
              </div>
            </div>
          </Section>

          {/* 3. 角色与穿搭设定 */}
          <Section
            title={t('3. 角色与穿搭设定')}
            className="@lg/section:grid-cols-1"
            actions={
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-8 text-xs" onClick={handleRandomInspiration}>
                  <DicesIcon className="size-3.5" />
                  {t('随机灵感')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => {
                    setSource({})
                    setDraft((cur) => ({ ...getDefaultDraft(cur.promptLang), template: cur.template }))
                    setCustomPrompt(null)
                  }}
                >
                  <RotateCcwIcon className="size-3.5" />
                  {t('重置')}
                </Button>
              </div>
            }
          >
            {/* 快捷风格预设药丸 */}
            <div className="flex flex-wrap gap-1.5">
              {CHARACTER_SHEET_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  aria-pressed={source.presetId === preset.id}
                  type="button"
                  onClick={() => {
                    setSource({ presetId: preset.id })
                    setDraft((cur) => ({ ...cur, ...getPresetDraft(preset, cur.promptLang) }))
                    setCustomPrompt(null)
                    toast.success(t('已套用「{name}」设定模板', { name: t(preset.label) }))
                  }}
                  className="rounded-full bg-background px-2.5 py-1 text-[11px] font-medium text-muted-foreground ring-1 ring-border/70 transition aria-pressed:bg-primary aria-pressed:text-primary-foreground hover:bg-primary hover:text-primary-foreground hover:ring-primary"
                >
                  {t(preset.label)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Field htmlFor="character-style" label={t('画面风格')}>
                <Select
                  value={draft.style}
                  onValueChange={(v) => updateDraft('style', v as CharacterSheetStyle)}
                >
                  <SelectTrigger id="character-style" className="w-full max-w-full bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="写实">{t('写实摄影')}</SelectItem>
                    <SelectItem value="二次元">{t('二次元立绘')}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field htmlFor="character-gender" label={t('性别')}>
                <Select
                  value={draft.gender}
                  onValueChange={(v) => updateDraft('gender', v as '女' | '男')}
                >
                  <SelectTrigger id="character-gender" className="w-full max-w-full bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="女">{t('女性')}</SelectItem>
                    <SelectItem value="男">{t('男性')}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field htmlFor="character-age" label={t('年龄（成年）')}>
                <Input id="character-age"
                  type="number"
                  min={18}
                  value={draft.age}
                  onChange={(e) => updateDraft('age', e.target.value)}
                  placeholder="23"
                  className="bg-background"
                />
              </Field>

              <Field htmlFor="character-height" label={t('身高')}>
                <Input
                  id="character-height"
                  value={draft.height}
                  onChange={(e) => updateDraft('height', e.target.value)}
                  placeholder="168 cm"
                  className="bg-background"
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field htmlFor="character-name" label={t('角色姓名')}>
                <Input
                  id="character-name"
                  value={draft.name}
                  onChange={(e) => updateDraft('name', e.target.value)}
                  placeholder={t('例如：苏晚星')}
                  className="bg-background"
                />
              </Field>

              <Field htmlFor="character-bodyType" label={t('身材比例')}>
                <Select value={draft.bodyType} onValueChange={(v) => updateDraft('bodyType', v)}>
                  <SelectTrigger id="character-bodyType" className="w-full max-w-full bg-background [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BODY_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {t(opt)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <Field htmlFor="character-appearance" label={t('外貌气质与妆发')}>
              <Textarea
                id="character-appearance"
                value={draft.appearance}
                onChange={(e) => updateDraft('appearance', e.target.value)}
                rows={2}
                placeholder={t('描述肤色、脸型、眼型、发型发色与妆容…')}
                className="bg-background text-xs leading-relaxed"
              />
            </Field>

            <Field htmlFor="character-outfit" label={t('完整套装穿搭（上装 / 下装 / 袜饰 / 鞋履 / 配饰）')}>
              <Textarea
                id="character-outfit"
                value={draft.outfit}
                onChange={(e) => updateDraft('outfit', e.target.value)}
                rows={3}
                placeholder={t('详细描述整套服装款式、材质、鞋袜与配饰…')}
                className="bg-background text-xs leading-relaxed"
              />
            </Field>

            {draft.template === 'outfit' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field htmlFor="character-modules" label={t('右侧拆解模块（顿号分隔）')}>
                  <Input
                    id="character-modules"
                    value={draft.modules}
                    onChange={(e) => updateDraft('modules', e.target.value)}
                    className="bg-background text-xs"
                  />
                </Field>
                <Field htmlFor="character-palette" label={t('5 色配色色卡参考')}>
                  <Input
                    id="character-palette"
                    value={draft.palette}
                    onChange={(e) => updateDraft('palette', e.target.value)}
                    className="bg-background text-xs"
                  />
                </Field>
              </div>
            )}

            {draft.template === 'classic' && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Field htmlFor="character-region" label={t('地区')}>
                  <Input id="character-region" value={draft.region} onChange={(e) => updateDraft('region', e.target.value)} className="bg-background text-xs" />
                </Field>
                <Field htmlFor="character-occupation" label={t('职业')}>
                  <Input id="character-occupation" value={draft.occupation} onChange={(e) => updateDraft('occupation', e.target.value)} className="bg-background text-xs" />
                </Field>
                <Field htmlFor="character-hobbies" label={t('爱好')}>
                  <Input id="character-hobbies" value={draft.hobbies} onChange={(e) => updateDraft('hobbies', e.target.value)} className="bg-background text-xs" />
                </Field>
                <Field htmlFor="character-personality" label={t('性格')}>
                  <Input id="character-personality" value={draft.personality} onChange={(e) => updateDraft('personality', e.target.value)} className="bg-background text-xs" />
                </Field>
              </div>
            )}

            <Field htmlFor="character-notes" label={t('补充要求（可选）')}>
              <Input
                id="character-notes"
                value={draft.notes}
                onChange={(e) => updateDraft('notes', e.target.value)}
                placeholder={t('例如：保持轻盈发丝、加强丝缎光泽、偏冷白棚拍光…')}
                className="bg-background text-xs"
              />
            </Field>
          </Section>

          {/* 4. 模型与实时 Prompt */}
          <Section
            title={t('4. 生图接口与提示词 (Prompt)')}
            className="@lg/section:grid-cols-1"
            actions={
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg border bg-background p-0.5 text-[11px]">
                  {(['zh', 'en'] as CharacterSheetPromptLang[]).map((l) => (
                    <button
                      key={l}
                      type="button"
                      aria-pressed={draft.promptLang === l}
                      onClick={() => void handlePromptLangChange(l)}
                      className={`rounded-md px-2 py-0.5 font-medium transition ${
                        draft.promptLang === l
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {l === 'zh' ? '中文' : 'EN'}
                    </button>
                  ))}
                </div>
                {customPrompt !== null && (
                  <Button type="button" variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setCustomPrompt(null)}>
                    <RotateCcwIcon className="size-3.5" />
                    {t('重置')}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={() => void copySheetPrompt(prompt)}
                >
                  <CopyIcon className="size-3.5" />
                  {t('复制')}
                </Button>
              </div>
            }
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field htmlFor="character-provider" label={t('生图协议（复用接口配置）')}>
                <Select value={provider} onValueChange={(v) => setProvider(v as CharacterSheetProviderId)}>
                  <SelectTrigger id="character-provider" className="w-full max-w-full bg-background [&_[data-slot=select-value]]:block [&_[data-slot=select-value]]:truncate">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUPPORTED_PROVIDERS.map((pid) => (
                      <SelectItem key={pid} value={pid}>
                        {t(PROVIDER_META[pid].name)}
                        {apiConfig.providers[pid].apiKey.trim() ? '' : ` (${t('未配 Key')})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label={t('当前模型 & 目标画幅')}>
                <div className="flex h-9 items-center justify-between gap-2 rounded-xl border bg-background px-3 text-xs">
                  <span className="truncate font-mono">{activeModel || t('未设置模型')}</span>
                  <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
                    {templateMeta.aspectRatio}
                  </Badge>
                </div>
              </Field>
            </div>

            <Textarea
              aria-label={t('角色卡提示词')}
              value={prompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              rows={7}
              className="field-sizing-fixed min-h-44 resize-y bg-background font-mono text-xs leading-relaxed"
            />
          </Section>

          {/* 吸底悬浮生成栏 */}
          <div className="sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 rounded-2xl border border-border/80 bg-card/95 p-3 shadow-lg backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="h-auto min-h-11 flex-1 basis-48 py-2 text-sm font-semibold whitespace-normal"
              >
                {isGenerating ? (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                ) : (
                  <WandSparklesIcon className="size-4" />
                )}
                {isGenerating
                  ? t('正在生成角色设定卡…')
                  : t('生成{tpl}（{ratio}）', { tpl: t(templateMeta.label), ratio: templateMeta.aspectRatio })}
              </Button>
              {!hasApiKey && (
                <Button variant="outline" className="h-11" asChild>
                  <Link to="/settings">
                    <KeyRoundIcon className="size-4" />
                    {t('去配 Key')}
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* 右栏：生成结果与「我的角色卡」本地历史库 */}
        <div ref={previewRef} className="min-w-0 scroll-mt-20 space-y-4 lg:sticky lg:top-22 lg:col-span-5 lg:self-start">
          <Section
            title={t('角色卡预览')}
            className="@lg/section:grid-cols-1"
            actions={
              currentSheet && !isGenerating && !error ? (
                <>
                  <Button variant="ghost" size="sm" onClick={() => void copySheetPrompt(currentSheet.prompt)}>
                    <CopyIcon className="size-3.5" />
                    {t('复制提示词')}
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href={currentSheet.imageUrl} download={downloadName(currentSheet)}>
                      <DownloadIcon className="size-3.5" />
                      {t('下载高清图')}
                    </a>
                  </Button>
                </>
              ) : null
            }
          >
            <div className="relative flex min-h-[280px] items-center justify-center overflow-hidden rounded-2xl bg-background p-3 sm:min-h-[340px]">
              {isGenerating ? (
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <LoaderCircleIcon className="size-6 animate-spin" />
                  </div>
                  <div className="space-y-1">
                    <div className="text-sm font-semibold">{t('正在绘制高清角色设定卡…')}</div>
                    <Badge variant="secondary" className="font-mono text-[11px]">
                      {activeModel} · {templateMeta.aspectRatio}
                    </Badge>
                  </div>
                </div>
              ) : error ? (
                <div className="flex max-w-sm flex-col items-center gap-2 text-center">
                  <CircleAlertIcon className="size-7 text-destructive" />
                  <div className="text-sm font-semibold text-destructive">{t('生成失败')}</div>
                  <p className="text-xs break-all text-muted-foreground">{error}</p>
                </div>
              ) : currentSheet ? (
                <button
                  type="button"
                  className="w-full cursor-zoom-in"
                  onClick={() => setZoom({ url: currentSheet.imageUrl, title: currentSheet.draft.name })}
                >
                  <img
                    src={currentSheet.imageUrl}
                    alt={currentSheet.draft.name || t('角色设定卡')}
                    className="max-h-[420px] w-full rounded-xl object-contain"
                  />
                </button>
              ) : (
                <div className="flex max-w-xs flex-col items-center gap-2 text-center text-muted-foreground">
                  <WandSparklesIcon className="size-8 opacity-40" />
                  <p className="text-xs leading-relaxed">
                    {t('选择版式，填写设定或上传参考图，即可生成角色卡。')}
                  </p>
                </div>
              )}
            </div>

            {currentSheet && !isGenerating && !error && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button className="h-auto min-h-10 flex-1 py-2 font-semibold whitespace-normal" onClick={() => sendToStudio(currentSheet)}>
                  <SparklesIcon className="size-4" />
                  {t('送去合成台摆姿势')}
                  <ArrowRightIcon className="size-4" />
                </Button>
                <Button
                  variant="outline"
                  className="h-10"
                  onClick={() => {
                    setSource(currentSheet.source ?? {})
                    setDraft(currentSheet.draft)
                    setCustomPrompt(currentSheet.customPrompt ?? null)
                    revealOnMobile(editorRef.current)
                    toast.success(t('已将该角色卡设定填回左侧表单'))
                  }}
                >
                  {t('复用设定')}
                </Button>
              </div>
            )}
          </Section>

          {/* 我的角色卡本地历史库 */}
          <Section
            title={t('我的角色卡 ({n})', { n: savedSheets.length })}
            className="@lg/section:grid-cols-1"
            actions={
              savedSheets.length > 0 ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                  onClick={() => void removeSheet()}
                >
                  <Trash2Icon className="size-3.5" />
                  {t('清空')}
                </Button>
              ) : null
            }
          >
            {historyError ? (
              <p role="alert" className="py-4 text-center text-xs text-destructive">{t('无法读取角色卡记录')}</p>
            ) : savedSheets.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                {t('生成的角色卡会自动保存在本地浏览器中，随时可一键送去合成台配姿势。')}
              </p>
            ) : (
              <div className="grid max-h-[340px] grid-cols-2 gap-2 overflow-y-auto p-0.5 pr-1">
                {savedSheets.map((item) => {
                  const active = currentSheet?.id === item.id
                  return (
                    <div
                      key={item.id}
                      className={`group relative cursor-pointer overflow-hidden rounded-xl border bg-background p-1.5 transition ${
                        active ? 'border-primary ring-1 ring-primary' : 'border-border/70 hover:border-foreground/30'
                      }`}
                    >
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          revealOnMobile(previewRef.current)
                          setSelectedId(item.id)
                          setUnsaved(null)
                          setError('')
                        }}
                        className="block w-full text-left"
                      >
                        <img
                          src={item.imageUrl}
                          alt=""
                          loading="lazy"
                          className="aspect-3/2 w-full rounded-lg object-contain"
                        />
                        <span className="mt-1.5 block truncate pr-5 text-[11px] font-semibold">
                          {item.draft.name || t('未命名角色')}
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label={t('删除角色卡')}
                        onClick={() => void removeSheet(item.id)}
                        className="absolute right-1 bottom-1 rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                      >
                        <Trash2Icon className="size-3" />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </Section>
        </div>
      </div>

      <ImageViewer
        open={Boolean(zoom)}
        onOpenChange={(o) => !o && setZoom(null)}
        imageUrl={zoom?.url || ''}
        title={zoom?.title || t('角色设定卡')}
      />
    </>
  )
}
