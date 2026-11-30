import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRightIcon, SparklesIcon } from 'lucide-react'
import { AssetGallery } from '@/components/common/AssetGallery'
import { PageHeader } from '@/components/common/PageHeader'
import { t } from '@/i18n'

export const Route = createFileRoute('/backgrounds')({
  staticData: { title: '其他素材图库' },
  component: BackgroundsPage,
})

function BackgroundsPage() {
  return (
    <>
      <PageHeader
        title={t('其他素材图库')}
        actions={
          <Link
            to="/studio"
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-4 text-xs font-semibold text-foreground transition hover:bg-surface-hover"
          >
            <SparklesIcon className="size-3.5" />
            <span>{t('AI 角色合成台')}</span>
            <ArrowRightIcon className="size-3.5" />
          </Link>
        }
      />
      <AssetGallery />
    </>
  )
}
