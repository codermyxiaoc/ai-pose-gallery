import { workflowIdentity } from './comfyWorkflowParameters'
import { effectiveRecipe } from './recipeImages'
import type { ApiConfig, RecipeState } from '@/types/gallery'

/** The header, dock and studio must count the same active inputs, including workflow uploads. */
export function recipeSummary(recipe: RecipeState, config: ApiConfig) {
  const active = effectiveRecipe(recipe)
  const cardMode = active.mode === 'character'
  const subject = active.character ?? active.portrait
  const workflowImages =
    config.activeProvider === 'comfyui' &&
    active.workflowImagesIdentity === workflowIdentity(config.comfyuiParams.workflowJson)
      ? Object.values(active.workflowImages ?? {})
      : []
  const count = [subject, active.costume, active.pose, active.background].filter(Boolean).length +
    (active.extraImages?.length ?? 0) + workflowImages.length
  return { cardMode, subject, costume: active.costume, workflowImages, count }
}
