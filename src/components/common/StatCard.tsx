import type { ReactNode } from 'react'

export function StatCard({ title, value, icon, desc }: { title: string; value: ReactNode; icon: ReactNode; desc?: string }) {
  return (
    <div className="flex min-h-[104px] flex-col justify-between rounded-[18px] border border-border/80 bg-card px-5 py-4 transition-colors hover:border-foreground/20">
      <div className="flex items-center justify-between gap-3">
        <div className="truncate text-xs font-medium text-muted-foreground">{title}</div>
        <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-foreground/75 [&_svg]:size-3.5">
          {icon}
        </div>
      </div>
      <div className="mt-2.5 truncate text-2xl leading-none font-bold tracking-[-0.03em] tabular-nums">{value}</div>
      <div className="mt-2 truncate text-xs text-muted-foreground">{desc || '\u00a0'}</div>
    </div>
  )
}
