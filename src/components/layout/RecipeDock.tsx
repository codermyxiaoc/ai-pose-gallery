import { useQueryClient } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import {
  CopyIcon,
  DicesIcon,
  LoaderCircleIcon,
  PersonStandingIcon,
  ShirtIcon,
  SparklesIcon,
  Trash2Icon,
  UserRoundIcon,
  XIcon,
} from 'lucide-react'
import { costumesQuery, portraitsQuery, posesQuery } from '@/api/gallery'
import { toast } from '@/lib/notifications'
import { poseThumbPath, referenceImageUrl } from '@/lib/recipeImages'
import { workflowIdentity } from '@/lib/comfyWorkflowParameters'
import { buildRecipePrompt } from '@/services/aiGenerator'
import { useStudio } from '@/store/studioStore'
import { costumeName, portraitStyle, portraitTitle, poseName, t } from '@/i18n'

export function RecipeDock() {
  const { pathname } = useLocation()
  const {
    recipe,
    apiConfig,
    customPrompt,
    isGenerating,
    setPortrait,
    setCostume,
    setPose,
    toggleRecipePoseDepth,
    clearRecipe,
    randomizeRecipe,
  } = useStudio()
  const qc = useQueryClient()
  const extraCount = (recipe.extraImages || []).length
  const workflowImages =
    apiConfig.activeProvider === 'comfyui' &&
    recipe.workflowImagesIdentity === workflowIdentity(apiConfig.comfyuiParams.workflowJson)
      ? Object.values(recipe.workflowImages || {})
      : []
  const count =
    [recipe.portrait, recipe.costume, recipe.pose].filter(Boolean).length +
    extraCount +
    workflowImages.length

  // 在合成台、设置页、指南页隐藏底部悬浮栏，避免与页面内组件重复
  if (['/studio', '/settings', '/guide'].includes(pathname)) {
    return null
  }

  const handleRandom = async () => {
    const [posesRes, costumes, portraits] = await Promise.all([
      qc.ensureQueryData(posesQuery),
      qc.ensureQueryData(costumesQuery),
      qc.ensureQueryData(portraitsQuery),
    ])
    randomizeRecipe({
      poses: posesRes.items,
      costumes,
      portraits,
    })
  }

  const handleCopyPrompt = async () => {
    const text =
      customPrompt ?? buildRecipePrompt(recipe, apiConfig.stylePreset, workflowImages, apiConfig)
    await navigator.clipboard.writeText(text)
    toast.success(t('已复制提示词'))
  }

  return (
    <div className="sticky bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-30 mx-auto mt-6 w-full max-w-4xl [@media(max-height:30rem)]:static">
      <div className="flex flex-col gap-2 rounded-2xl border border-white/14 bg-[#1c1c21]/95 p-2 text-white shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between sm:rounded-full sm:px-3 sm:py-2">
        <div className="grid min-w-0 max-w-full flex-1 grid-cols-3 gap-1.5 sm:gap-2">
          {/* Slot 1: Portrait */}
          <div className="relative flex min-w-0 items-center gap-2 rounded-xl bg-white/8 px-2 py-1.5 transition hover:bg-white/12 sm:rounded-full sm:px-2.5">
            {recipe.portrait ? (
              <>
                <img
                  src={referenceImageUrl(recipe.portrait.缩略图)}
                  alt={portraitTitle(recipe.portrait)}
                  className="size-8 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-white">
                    {portraitStyle(recipe.portrait)}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t('清除人像参考图')}
                  onClick={() => setPortrait(null)}
                  className="shrink-0 rounded-full p-1 text-white/60 transition hover:bg-white/15 hover:text-white"
                >
                  <XIcon className="size-3" />
                </button>
              </>
            ) : (
              <Link
                to="/portraits"
                className="flex min-w-0 flex-1 items-center gap-2 text-white/65 transition hover:text-white"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <UserRoundIcon className="size-3.5" />
                </div>
                <span className="truncate text-xs">{t('人像')}</span>
              </Link>
            )}
          </div>

          {/* Slot 2: Costume */}
          <div className="relative flex min-w-0 items-center gap-2 rounded-xl bg-white/8 px-2 py-1.5 transition hover:bg-white/12 sm:rounded-full sm:px-2.5">
            {recipe.costume ? (
              <>
                <img
                  src={referenceImageUrl(recipe.costume.缩略图)}
                  alt={costumeName(recipe.costume)}
                  className="size-8 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-white">
                    {costumeName(recipe.costume)}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label={t('清除服装参考图')}
                  onClick={() => setCostume(null)}
                  className="shrink-0 rounded-full p-1 text-white/60 transition hover:bg-white/15 hover:text-white"
                >
                  <XIcon className="size-3" />
                </button>
              </>
            ) : (
              <Link
                to="/costumes"
                className="flex min-w-0 flex-1 items-center gap-2 text-white/65 transition hover:text-white"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <ShirtIcon className="size-3.5" />
                </div>
                <span className="truncate text-xs">{t('服装')}</span>
              </Link>
            )}
          </div>

          {/* Slot 3: Pose */}
          <div className="relative flex min-w-0 items-center gap-2 rounded-xl bg-white/8 px-2 py-1.5 transition hover:bg-white/12 sm:rounded-full sm:px-2.5">
            {recipe.pose ? (
              <>
                <img
                  src={referenceImageUrl(poseThumbPath(recipe.pose))}
                  alt={poseName(recipe.pose)}
                  className="size-8 shrink-0 rounded-full bg-[#ececec] object-cover ring-1 ring-white/20"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-white" title={poseName(recipe.pose)}>
                    {poseName(recipe.pose)}
                  </div>
                  {recipe.pose.source !== 'upload' && (
                    <button
                      type="button"
                      onClick={toggleRecipePoseDepth}
                      className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] leading-none text-white/65 transition hover:bg-white/20 hover:text-white"
                    >
                      <span className={!recipe.pose.useDepth ? 'font-semibold text-white' : ''}>
                        {t('白模')}
                      </span>
                      <span>/</span>
                      <span className={recipe.pose.useDepth ? 'font-semibold text-[#ff5a72]' : ''}>
                        {t('深度')}
                      </span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={t('清除姿势参考图')}
                  onClick={() => setPose(null)}
                  className="shrink-0 rounded-full p-1 text-white/60 transition hover:bg-white/15 hover:text-white"
                >
                  <XIcon className="size-3" />
                </button>
              </>
            ) : (
              <Link
                to="/poses"
                className="flex min-w-0 flex-1 items-center gap-2 text-white/65 transition hover:text-white"
              >
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <PersonStandingIcon className="size-3.5" />
                </div>
                <span className="truncate text-xs">{t('姿势')}</span>
              </Link>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
          {extraCount > 0 && (
            <Link
              to="/backgrounds"
              className="inline-flex h-8 items-center rounded-full bg-white/10 px-2.5 text-[11px] font-medium text-white/85 transition hover:bg-white/18"
            >
              +{extraCount}
            </Link>
          )}
          <button
            type="button"
            onClick={handleRandom}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/18"
          >
            <DicesIcon className="size-3.5" />
            <span>{t('随机')}</span>
          </button>
          {count > 0 && (
            <>
              <button
                type="button"
                aria-label={t('复制提示词')}
                onClick={handleCopyPrompt}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/18"
              >
                <CopyIcon className="size-3.5" />
                <span className="hidden md:inline">{t('复制词')}</span>
              </button>
              <button
                type="button"
                aria-label={t('清空参考图')}
                onClick={clearRecipe}
                className="inline-flex size-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/15 hover:text-white"
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </>
          )}
          <Link
            to="/studio"
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-4 text-xs font-semibold text-brand-foreground shadow-xs transition hover:bg-brand-hover"
          >
            {isGenerating ? (
              <>
                <LoaderCircleIcon className="size-3.5 animate-spin" />
                <span>{t('生成中…')}</span>
              </>
            ) : (
              <>
                <SparklesIcon className="size-3.5" />
                <span>{t('合成 ({count})', { count })}</span>
              </>
            )}
          </Link>
        </div>
      </div>
    </div>
  )
}
