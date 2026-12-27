import { Link } from '@tanstack/react-router'
import { DicesIcon, IdCardIcon, ImagePlusIcon, LoaderCircleIcon, PencilRulerIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { characterName, characterTitle, t } from '@/i18n'
import { referenceImageUrl } from '@/lib/recipeImages'
import { cn } from '@/lib/utils'
import { useStudio } from '@/store/studioStore'

interface CharacterSlotProps {
  disabled: boolean
  invalid: boolean
  uploading: boolean
  randomizing: boolean
  onPreview: (url: string) => void
  onUpload: () => void
  onRandom: () => void
}

export function CharacterSlot({ disabled, invalid, uploading, randomizing, onPreview, onUpload, onRandom }: CharacterSlotProps) {
  const { recipe: { character }, setCharacter } = useStudio()
  return (
    <div className={cn('flex min-w-0 flex-col gap-2.5 rounded-2xl border border-border/75 border-t-2 border-t-[#958abb] bg-surface/55 p-3 @min-[42rem]/section:col-span-2', invalid && 'ring-1 ring-destructive')}>
      {character ? (
        <div className="flex items-start gap-3">
          <button
            type="button"
            aria-label={t('放大角色卡')}
            className="w-[48%] max-w-52 shrink-0 cursor-zoom-in overflow-hidden rounded-xl bg-white transition hover:opacity-85"
            onClick={() => onPreview(referenceImageUrl(character.原图 || character.缩略图))}
          >
            <img className="aspect-3/2 w-full object-contain" src={referenceImageUrl(character.缩略图)} alt={characterName(character)} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-sm font-semibold">{characterName(character)}</span>
              <Button type="button" size="icon" variant="ghost" className="size-7 rounded-full" aria-label={t('清除角色卡')} disabled={disabled} onClick={() => setCharacter(null)}>
                <XIcon className="size-3.5" />
              </Button>
            </div>
            <p className="line-clamp-2 text-xs text-muted-foreground">{characterTitle(character)}</p>
            <Link to="/characters" className="mt-2 inline-block text-xs font-medium underline underline-offset-4">{t('更换角色卡')}</Link>
          </div>
        </div>
      ) : (
        <Link to="/characters" className="flex min-h-16 items-center gap-3 rounded-xl text-sm font-semibold transition hover:text-brand">
          <span className="flex h-12 w-16 items-center justify-center rounded-xl bg-background shadow-2xs"><IdCardIcon className="size-5" /></span>
          {t('+ 选原创角色卡（1,000 张）')}
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
        <Button asChild variant="outline" size="sm" className="h-8 flex-1 rounded-full text-xs">
          <Link to="/character-studio"><PencilRulerIcon className="size-3.5" />{t('制作角色卡')}</Link>
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-8 flex-1 rounded-full text-xs" disabled={disabled} aria-label={t('上传自定义角色卡')} onClick={onUpload}>
          {uploading ? <LoaderCircleIcon className="size-3.5 animate-spin" /> : <ImagePlusIcon className="size-3.5" />}{t('上传')}
        </Button>
        <Button type="button" variant="outline" size="sm" className="h-8 flex-1 rounded-full text-xs" disabled={disabled} aria-label={t('随机切换角色卡')} onClick={onRandom}>
          {randomizing ? <LoaderCircleIcon className="size-3.5 animate-spin" /> : <DicesIcon className="size-3.5" />}{t('换一个')}
        </Button>
      </div>
    </div>
  )
}
