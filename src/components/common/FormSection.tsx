import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// 卡片分组容器（参考 PoseWear：1px 细描边卡片 + 清晰层次）
export function Section({
  title,
  desc,
  actions,
  children,
  className,
}: {
  title: string
  desc?: string
  actions?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className="@container/section min-w-0 rounded-[18px] border border-border/80 bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          {desc && <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>}
        </div>
        {actions && (
          <div className="flex max-w-full flex-wrap items-center gap-1.5 [&>div]:flex-wrap">
            {actions}
          </div>
        )}
      </div>
      <div className={cn('mt-4 grid min-w-0 gap-4 @lg/section:grid-cols-2', className)}>
        {children}
      </div>
    </section>
  )
}

// 表单项：标签 + 输入框 + 提示
export function Field({
  label,
  htmlFor,
  hint,
  badge,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  badge?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="grid min-w-0 content-start gap-1.5">
      <div className="flex min-h-5 flex-wrap items-center gap-2">
        <label
          htmlFor={htmlFor}
          className="text-xs leading-snug font-medium text-muted-foreground select-none [overflow-wrap:anywhere]"
        >
          {label}
        </label>
        {badge}
      </div>
      <div className="min-w-0 [&_button[role=combobox]]:min-w-0 [&_button[role=combobox]]:bg-surface/70 [&_[data-slot=select-value]]:min-w-0 [&_[data-slot=select-value]]:overflow-hidden [&_input]:bg-surface/70 [&_textarea]:bg-surface/70">
        {children}
      </div>
      {hint && <p className="text-[11px] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">{hint}</p>}
    </div>
  )
}
