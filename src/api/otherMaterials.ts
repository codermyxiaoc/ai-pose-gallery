import { queryOptions } from '@tanstack/react-query'
import { fetchAllOtherMaterials } from '@/lib/posewearExtras'

export const otherMaterialsQuery = queryOptions({
  queryKey: ['gallery', 'other-materials', 'posewear-v1'],
  staleTime: 1000 * 60 * 60,
  gcTime: 1000 * 60 * 60 * 24,
  queryFn: fetchAllOtherMaterials,
})
