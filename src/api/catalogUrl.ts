// Bump when the gallery catalogs or their translations change.
export const CATALOG_REVISION = '20261127-2'

export function catalogUrl(file: string): string {
  return `/data/${file}?v=${CATALOG_REVISION}`
}
