import { useState, type ImgHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronLeft, ChevronRight, Inbox, Star, type LucideIcon } from 'lucide-react'

export function SmartImage({ src, alt, ...rest }: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState<string | undefined>()
  return <img loading="lazy" decoding="async" {...rest} alt={alt ?? ''} src={!src || failed === src ? '/images/placeholder.svg' : src} onError={() => setFailed(src)} />
}

const tones: Record<string, string> = {
  green: 'bg-green-50 text-green-800 ring-green-200',
  blue: 'bg-blue-50 text-blue-800 ring-blue-200',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200',
  red: 'bg-red-50 text-red-700 ring-red-200',
  violet: 'bg-violet-50 text-violet-800 ring-violet-200',
  slate: 'bg-slate-100 text-slate-700 ring-slate-200',
}

export function Badge({ tone = 'slate', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${tones[tone]}`}>{children}</span>
}

const statusTone: Record<string, keyof typeof tones> = {
  'Order Placed': 'blue', Confirmed: 'blue', Processing: 'violet', Packed: 'violet', Shipped: 'amber', 'Out for Delivery': 'amber', Delivered: 'green',
  Cancelled: 'red', Returned: 'slate', Paid: 'green', Success: 'green', Pending: 'amber', Failed: 'red', Refunded: 'slate', 'Partially Refunded': 'slate',
  Approved: 'green', Rejected: 'red', Completed: 'green', 'Not Applicable': 'slate', Open: 'blue', 'In Progress': 'amber', Resolved: 'green', Closed: 'slate',
  New: 'blue', Active: 'green', Inactive: 'slate', High: 'red', Medium: 'amber', Low: 'slate',
}

export const StatusBadge = ({ status }: { status: string }) => <Badge tone={statusTone[status] ?? 'slate'}>{status}</Badge>

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} aria-hidden className={n <= Math.round(value) ? 'fill-sun text-sun' : 'fill-slate-200 text-slate-200'} />
      ))}
    </span>
  )
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }: { icon?: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-4 grid size-16 place-items-center rounded-2xl bg-gradient-to-br from-mint to-blue-50 text-brand-strong">
        <Icon size={28} />
      </span>
      <h3 className="text-lg font-bold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b)
  return (
    <nav className="flex flex-wrap items-center justify-center gap-1" aria-label="Pagination">
      <button className="icon-btn" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
        <ChevronLeft size={18} />
      </button>
      {shown.map((p, i) => (
        <span key={p} className="flex items-center">
          {i > 0 && p - shown[i - 1]! > 1 && <span className="px-1 text-muted">…</span>}
          <button className={`size-10 rounded-xl text-sm font-semibold ${p === page ? 'bg-ink text-white' : 'hover:bg-slate-100'}`} onClick={() => onChange(p)} aria-current={p === page ? 'page' : undefined}>
            {p}
          </button>
        </span>
      ))}
      <button className="icon-btn" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">
        <ChevronRight size={18} />
      </button>
    </nav>
  )
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="no-print text-[13px] text-muted">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight size={13} aria-hidden />}
            {item.to ? (
              <Link to={item.to} className="hover:text-brand-strong">
                {item.label}
              </Link>
            ) : (
              <span className="font-semibold text-ink" aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function Accordion({ items }: { items: { id: string; question: string; answer: string }[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.id ?? null)
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-white">
      {items.map((item) => {
        const expanded = open === item.id
        return (
          <div key={item.id}>
            <h3>
              <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold" aria-expanded={expanded} aria-controls={`a-${item.id}`} onClick={() => setOpen(expanded ? null : item.id)}>
                {item.question}
                <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${expanded ? 'rotate-180' : ''}`} />
              </button>
            </h3>
            <div id={`a-${item.id}`} className={`grid transition-[grid-template-rows] duration-300 ${expanded ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'}`}>
              <div className="overflow-hidden">
                <p className="px-5 pb-4 text-sm leading-relaxed text-muted">{item.answer}</p>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: readonly (T | { value: T; label: string })[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="no-print no-scrollbar flex gap-1 overflow-x-auto border-b border-line">
      {tabs.map((t) => {
        const tab = typeof t === 'string' ? { value: t, label: t as string } : t
        const active = tab.value === value
        return (
          <button key={tab.value} role="tab" aria-selected={active} onClick={() => onChange(tab.value)} className={`-mb-px border-b-2 px-3.5 py-3 text-sm font-semibold whitespace-nowrap ${active ? 'border-brand text-brand-strong' : 'border-transparent text-muted hover:text-ink'}`}>
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

export const PageSkeleton = () => (
  <div className="container-x space-y-4 py-8" role="status" aria-label="Loading">
    <div className="skeleton h-8 w-56" />
    <div className="skeleton h-56 w-full" />
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skeleton h-64" />
      ))}
    </div>
  </div>
)

export const DemoTag = ({ children = 'Demo mode' }: { children?: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-amber-800 uppercase ring-1 ring-amber-200 ring-inset">
    <span className="size-1.5 rounded-full bg-sun" /> {children}
  </span>
)
