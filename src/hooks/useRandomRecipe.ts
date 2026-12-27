import { useQueryClient } from '@tanstack/react-query'
import { charactersQuery, costumesQuery, portraitsQuery, posesQuery } from '@/api/gallery'
import { t } from '@/i18n'
import { toast } from '@/lib/notifications'
import { useStudio } from '@/store/studioStore'

export function useRandomRecipe() {
  const qc = useQueryClient()
  const { recipe, randomizeRecipe } = useStudio()
  return async () => {
    try {
      const [poses, subjects] = await Promise.all([
        qc.ensureQueryData(posesQuery),
        recipe.mode === 'character'
          ? qc.ensureQueryData(charactersQuery).then((characters) => ({ characters }))
          : Promise.all([qc.ensureQueryData(portraitsQuery), qc.ensureQueryData(costumesQuery)])
              .then(([portraits, costumes]) => ({ portraits, costumes })),
      ])
      randomizeRecipe({ poses: poses.items, ...subjects })
    } catch {
      toast.error(t('素材库加载失败，请稍后重试'))
    }
  }
}
