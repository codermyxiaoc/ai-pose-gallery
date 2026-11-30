import type { LucideIcon } from 'lucide-react'
import { InboxIcon } from 'lucide-react'

export function EmptyState({ icon: Icon = InboxIcon, title, description }: { icon?: LucideIcon; title: string; description?: string }) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-border bg-card/50 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-surface text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <div className="text-sm font-semibold">{title}</div>
      {description && <p className="max-w-sm text-xs text-muted-foreground">{description}</p>}
    </div>
  )
}
