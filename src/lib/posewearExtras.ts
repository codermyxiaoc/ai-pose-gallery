import type { ExtraReferenceImage } from '@/types/gallery'

export const OTHER_MATERIAL_CATEGORIES = [
  { id: 'expr', label: '表情' }, { id: 'hair', label: '发型' },
  { id: 'scene', label: '场景' }, { id: 'light', label: '光影' },
  { id: 'prop', label: '道具' }, { id: 'furn', label: '家具' },
] as const

export type OtherMaterialType = typeof OTHER_MATERIAL_CATEGORIES[number]['id']

interface MaterialView {
  label: string
  englishLabel: string
  thumbnail: string
  image: string
  sourceImage: string
}

export interface OtherMaterial {
  id: string
  type: OtherMaterialType
  category: string
  subcategory: string
  name: string
  englishName: string
  prompt: string
  image: string
  thumbnail: string
  sourceUrl: string
  angles: MaterialView[]
}

type StoredView = Pick<MaterialView, 'label' | 'englishLabel' | 'sourceImage'> & {
  t: string
  o?: string
  i?: string
}
type StoredMaterial = Omit<OtherMaterial, 'angles' | 'thumbnail' | 'image'> & { angles: StoredView[] }

let catalog: Promise<OtherMaterial[]> | undefined

export function fetchAllOtherMaterials(): Promise<OtherMaterial[]> {
  // Both the gallery and draft migration use this same immutable local snapshot.
  catalog ??= fetch('/data/posewear/materials.local.json?v=20261129').then(async (response) => {
    if (!response.ok) throw new Error('无法读取其他素材目录')
    const manifest: { items: StoredMaterial[] } = await response.json()
    return manifest.items.map(({ angles: rows, ...item }) => {
      const angles = rows.map(({ label, englishLabel, sourceImage, t: thumbnail, o, i }) => {
        const image = o || i
        if (!image || !thumbnail) throw new Error('其他素材图片路径不完整')
        return { label, englishLabel, thumbnail, image, sourceImage }
      })
      if (!angles.length) throw new Error('其他素材缺少视图')
      return { ...item, angles, thumbnail: angles[0].thumbnail, image: angles[0].image }
    })
  }).catch((error) => { catalog = undefined; throw error })
  return catalog
}

export function localizeSavedMaterials(extras: ExtraReferenceImage[], materials: OtherMaterial[]): ExtraReferenceImage[] {
  const bySource = new Map(materials.flatMap((item) =>
    item.angles.map((view) => [view.sourceImage, { item, view }] as const)))
  const seen = new Set<string>()
  return extras.flatMap((extra) => {
    const old = extra.materialType && bySource.get(extra.url)
    const updated = old ? {
      ...extra, id: old.item.id, url: old.view.image,
      materialSubcategory: extra.materialSubcategory || old.item.subcategory,
      name: extra.name === old.item.prompt ? old.item.name : extra.name,
    } : extra
    if (updated.materialType && seen.has(updated.id)) return []
    seen.add(updated.id)
    return [updated]
  })
}
