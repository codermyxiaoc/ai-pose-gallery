import { useRandomRecipe } from '@/hooks/useRandomRecipe'
import { Link, useLocation } from '@tanstack/react-router'
import {
  CopyIcon,
  DicesIcon,
  IdCardIcon,
  LoaderCircleIcon,
  PersonStandingIcon,
  ShirtIcon,
  SparklesIcon,
  Trash2Icon,
  UserRoundIcon,
  XIcon,
} from 'lucide-react'
import { toast } from '@/lib/notifications'
import { poseThumbPath, referenceImageUrl } from '@/lib/recipeImages'
import { buildRecipePrompt } from '@/services/aiGenerator'
import { recipeSummary } from '@/lib/recipeSummary'
import { useStudio } from '@/store/studioStore'
import { characterName, costumeName, portraitStyle, poseName, t } from '@/i18n'

export function RecipeDock() {
  const { pathname } = useLocation()
  const {
    recipe,
    apiConfig,
    customPrompt,
    isGenerating,
    setPortrait,
    setCharacter,
    setCharacterCostume,
    setCostume: setMixCostume,
    setPose,
    toggleRecipePoseDepth,
    clearRecipe,
  } = useStudio()
  const handleRandom = useRandomRecipe()
  const { cardMode, subject, costume, count, workflowImages } = recipeSummary(recipe, apiConfig)
  const setCostume = cardMode ? setCharacterCostume : setMixCostume
  const extraCount = recipe.extraImages?.length ?? 0

  // 在合成台、设置页、指南页隐藏底部悬浮栏，避免与页面内组件重复
  if (['/studio', '/character-studio', '/settings', '/guide'].includes(pathname.replace(/\/$/, ''))) {
    return null
  }

  const handleCopyPrompt = async () => {
    const text =
      customPrompt ?? buildRecipePrompt(
        apiConfig.activeProvider === 'pixai' ? { ...recipe, extraImages: [] } : recipe,
        apiConfig.stylePreset, workflowImages, apiConfig
      )
    try {
      await navigator.clipboard.writeText(text)
      toast.success(t('已复制提示词'))
    } catch {
      toast.error(t('复制失败，请手动复制'))
    }
  }

  return (
    <div className="sticky bottom-[max(0.875rem,env(safe-area-inset-bottom))] z-30 mx-auto mt-6 w-full max-w-4xl [@media(max-height:30rem)]:static">
      <div className="flex flex-col gap-2 rounded-2xl border border-white/14 bg-[#1c1c21]/95 p-2 text-white shadow-[0_14px_40px_rgba(0,0,0,0.28)] backdrop-blur-xl @3xl/main:flex-row @3xl/main:items-center @3xl/main:justify-between sm:rounded-full sm:px-3 sm:py-2">
        <div className="grid min-w-0 max-w-full flex-1 grid-cols-3 gap-1.5 sm:gap-2">
          <div className="relative flex min-w-0 items-center gap-1 rounded-xl bg-white/8 px-2 py-1.5 transition hover:bg-white/12 sm:rounded-full sm:px-2.5">
            <Link to={cardMode ? '/characters' : '/portraits'} className="flex min-w-0 flex-1 items-center gap-2 text-white/80 transition hover:text-white">
              {subject ? (
                <img
                  src={referenceImageUrl(subject.缩略图)}
                  alt=""
                  className={cardMode ? 'h-8 w-10 shrink-0 rounded-lg bg-white object-contain' : 'size-8 shrink-0 rounded-full object-cover ring-1 ring-white/20'}
                />
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10">
                  {cardMode ? <IdCardIcon className="size-3.5" /> : <UserRoundIcon className="size-3.5" />}
                </span>
              )}
              <span className={subject ? 'truncate text-xs font-medium max-[470px]:sr-only' : 'truncate text-xs font-medium'}>
                {cardMode
                  ? recipe.character ? characterName(recipe.character) : t('角色卡')
                  : recipe.portrait ? portraitStyle(recipe.portrait) : t('人像')}
              </span>
            </Link>
            {subject && (
              <button
                type="button"
                aria-label={cardMode ? t('清除角色卡') : t('清除人像参考图')}
                onClick={() => cardMode ? setCharacter(null) : setPortrait(null)}
                className="shrink-0 rounded-full p-1 text-white/60 transition hover:bg-white/15 hover:text-white"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </div>

          {/* Slot 2: Costume */}
          <div className="relative flex min-w-0 items-center gap-1 rounded-xl bg-white/8 sm:gap-2 px-2 py-1.5 transition hover:bg-white/12 sm:rounded-full sm:px-2.5">
            {costume ? (
              <>
                <img
                  src={referenceImageUrl(costume.缩略图)}
                  alt={costumeName(costume)}
                  className="size-8 shrink-0 rounded-full object-cover ring-1 ring-white/20"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-white max-[470px]:sr-only">
                    {costumeName(costume)}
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
                <span className="truncate text-xs">{cardMode ? t('可选换装') : t('服装')}</span>
              </Link>
            )}
          </div>

          {/* Slot 3: Pose */}
          <div className="relative flex min-w-0 items-center gap-1 rounded-xl bg-white/8 sm:gap-2 px-2 py-1.5 transition hover:bg-white/12 sm:rounded-full sm:px-2.5">
            {recipe.pose ? (
              <>
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-full text-left disabled:cursor-default"
                  disabled={recipe.pose.source === 'upload'}
                  onClick={toggleRecipePoseDepth}
                  title={poseName(recipe.pose)}
                  aria-pressed={recipe.pose.source === 'upload' ? undefined : !!recipe.pose.useDepth}
                  aria-label={recipe.pose.source === 'upload' ? poseName(recipe.pose) : t('白模') + ' / ' + t('深度')}
                >
                  <img
                    src={referenceImageUrl(poseThumbPath(recipe.pose))}
                    alt={poseName(recipe.pose)}
                    className="size-8 shrink-0 rounded-full bg-[#ececec] object-cover ring-1 ring-white/20"
                  />
                  <span className="hidden min-w-0 flex-1 min-[470px]:block">
                    <span className="block truncate text-xs font-medium text-white">{poseName(recipe.pose)}</span>
                    {recipe.pose.source !== 'upload' && (
                      <span className="mt-0.5 block w-fit max-w-full truncate rounded-full bg-white/10 px-1.5 py-0.5 text-[10px] leading-tight text-white/65">
                        {recipe.pose.useDepth ? t('深度') : t('白模')}
                      </span>
                    )}
                  </span>
                </button>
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
            aria-label={t('随机')}
            onClick={handleRandom}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white transition hover:bg-white/18"
          >
            <DicesIcon className="size-3.5" />
            <span className="hidden min-[425px]:inline">{t('随机')}</span>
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
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-2.5 text-xs min-[425px]:px-4 font-semibold text-brand-foreground shadow-xs transition hover:bg-brand-hover"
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
