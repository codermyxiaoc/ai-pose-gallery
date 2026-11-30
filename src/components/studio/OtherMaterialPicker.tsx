import { useState } from 'react'
import { AssetGallery } from '@/components/common/AssetGallery'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { t } from '@/i18n'
import { OTHER_MATERIAL_CATEGORIES, type OtherMaterialType } from '@/lib/posewearExtras'

export function OtherMaterialPicker() {
  const [initialType, setInitialType] = useState<OtherMaterialType | null>(null)
  return (
    <div className="space-y-2.5 rounded-2xl border border-border/70 bg-surface/40 p-3">
      <h3 className="text-xs font-semibold text-muted-foreground">{t('其他素材')}</h3>
      <div className="grid grid-cols-3 gap-1.5">
        {OTHER_MATERIAL_CATEGORIES.map(({ id, label }) => (
          <Button
            type="button"
            key={id}
            size="sm"
            variant="outline"
            className="h-8 rounded-full border-border/70 bg-background text-xs hover:bg-surface-hover"
            onClick={() => setInitialType(id)}
          >
            {t(label)}
          </Button>
        ))}
      </div>
      {initialType && (
        <Dialog open onOpenChange={(open) => { if (!open) setInitialType(null) }}>
          <DialogContent aria-describedby={undefined} className="flex h-[90dvh] min-h-0 w-[96vw] max-w-6xl flex-col gap-3 overflow-hidden rounded-2xl border-border/80 bg-card p-4 sm:max-w-6xl">
            <DialogHeader className="flex-row items-center gap-3 pr-8">
              <DialogTitle className="mr-auto">{t('其他素材')}</DialogTitle>
              <Button type="button" size="sm" className="rounded-full px-4" onClick={() => setInitialType(null)}>
                {t('完成')}
              </Button>
            </DialogHeader>
            <AssetGallery initialType={initialType} inDialog />
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
