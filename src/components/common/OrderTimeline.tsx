import { Check, Undo2, X } from 'lucide-react'
import { ORDER_FLOW } from '@/constants'
import type { Order } from '@/types'
import { fmtDateTime } from '@/utils/format'

export function OrderTimeline({ order }: { order: Order }) {
  const at = (status: string) => order.timeline.findLast((t) => t.status === status)
  const ended = order.status === 'Cancelled' || order.status === 'Returned'
  // A cancelled order only shows the stages it actually reached.
  const reached = ended ? ORDER_FLOW.filter((s) => at(s)) : ORDER_FLOW
  const steps = ended ? [...reached, order.status] : reached
  const current = ended ? steps.length - 1 : ORDER_FLOW.indexOf(order.status)

  return (
    <ol aria-label="Order tracking">
      {steps.map((status, i) => {
        const done = i <= current
        const entry = at(status)
        const bad = status === 'Cancelled' || status === 'Returned'
        return (
          <li key={status} className="relative flex gap-3 pb-5 last:pb-0" aria-current={i === current ? 'step' : undefined}>
            {i < steps.length - 1 && <span className={`absolute top-7 left-[13px] h-[calc(100%-1.75rem)] w-0.5 ${i < current ? 'bg-brand' : 'bg-line'}`} />}
            <span className={`z-10 grid size-7 shrink-0 place-items-center rounded-full text-white ${bad ? 'bg-red-600' : done ? 'bg-brand-strong' : 'border-2 border-line bg-white'} ${i === current && !bad ? 'ring-4 ring-brand/20' : ''}`}>
              {status === 'Cancelled' ? <X size={14} /> : status === 'Returned' ? <Undo2 size={14} /> : done ? <Check size={14} /> : null}
            </span>
            <div className="min-w-0">
              <p className={`text-sm font-bold ${done ? '' : 'text-muted'}`}>{status}</p>
              {done && entry && (
                <p className="text-xs text-muted">
                  {fmtDateTime(entry.at)}
                  {entry.note && ` · ${entry.note}`}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
