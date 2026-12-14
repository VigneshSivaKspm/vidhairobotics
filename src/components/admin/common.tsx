import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

const tones = {
  green: 'bg-mint text-brand-strong',
  blue: 'bg-blue-50 text-tech',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-600',
  violet: 'bg-violet-50 text-violet-700',
  teal: 'bg-teal-50 text-teal-700',
}

export function StatCard({ label, value, icon: Icon, tone = 'green', hint, to }: { label: string; value: ReactNode; icon?: LucideIcon; tone?: keyof typeof tones; hint?: string; to?: string }) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-semibold text-muted">{label}</p>
        {Icon && (
          <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${tones[tone]}`}>
            <Icon size={17} />
          </span>
        )}
      </div>
      <p className="mt-1 font-display text-2xl font-extrabold break-words">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </>
  )
  return to ? (
    <Link to={to} className="card block p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
      {body}
    </Link>
  ) : (
    <div className="card p-4">{body}</div>
  )
}

export function Panel({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-extrabold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export const PanelLink = ({ to }: { to: string }) => (
  <Link to={to} className="link text-xs">
    View all
  </Link>
)
