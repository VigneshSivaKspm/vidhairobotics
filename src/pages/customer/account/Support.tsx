import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { LifeBuoy, Plus } from 'lucide-react'
import { Conversation } from '@/components/common/Conversation'
import { Fields } from '@/components/forms/Fields'
import { EmptyState, StatusBadge } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { TICKET_CATEGORIES } from '@/constants'
import { useData } from '@/hooks/useData'
import { supportService } from '@/services/supportService'
import { fmtDate } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import { useAccount } from '@/hooks/useAccount'

const schema = z.object({
  orderId: z.string(),
  category: z.string().min(1, 'Choose a category'),
  priority: z.enum(['Low', 'Medium', 'High']),
  subject: z.string().trim().min(5, 'Give your issue a short title').max(100),
  description: z.string().trim().min(10, 'Describe the issue in at least 10 characters').max(1000),
})

function NewTicket({ orderId, onDone }: { orderId: string; onDone: (id: string) => void }) {
  const customer = useAccount()
  const orders = useData('orders').filter((o) => o.customerId === customer.id)
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { orderId, category: '', priority: 'Medium', subject: '', description: '' } })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(supportService.createTicket({ ...v, orderId: v.orderId || null, customerId: customer.id, customerName: customer.name }), 'Support request sent')
    if (result.ok) onDone(result.data)
  })
  return (
    <form onSubmit={submit} noValidate>
      <Fields
        form={form}
        fields={[
          { name: 'category', label: 'Issue category', type: 'select', options: [{ value: '', label: 'Select' }, ...TICKET_CATEGORIES] },
          { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High'] },
          { name: 'orderId', label: 'Related order (optional)', type: 'select', wide: true, options: [{ value: '', label: 'Not about an order' }, ...orders.map((o) => ({ value: o.id, label: `${o.id} · ${fmtDate(o.createdAt)}` }))] },
          { name: 'subject', label: 'Subject', wide: true },
          { name: 'description', label: 'Description', type: 'textarea' },
        ]}
      />
      <button className="btn btn-primary mt-5 w-full">Submit ticket</button>
    </form>
  )
}

export default function Support() {
  const customer = useAccount()
  const tickets = useData('tickets')
    .filter((t) => t.customerId === customer.id)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  const [params, setParams] = useSearchParams()
  const orderParam = params.get('order') ?? ''
  const [creating, setCreating] = useState(!!orderParam)
  const [openId, setOpenId] = useState<string | null>(null)
  const open = tickets.find((t) => t.id === openId)

  const closeForm = () => {
    setCreating(false)
    setParams({}, { replace: true })
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Support tickets</h1>
        <button className="btn btn-primary" onClick={() => setCreating(true)}>
          <Plus size={16} /> New ticket
        </button>
      </div>
      {tickets.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No support tickets" text="Raise a ticket and the demo support team can reply from the admin panel." />
      ) : (
        <ul className="card mt-5 divide-y divide-line">
          {tickets.map((t) => (
            <li key={t.id}>
              <button className="flex w-full flex-wrap items-center justify-between gap-2 p-4 text-left text-sm hover:bg-mist" onClick={() => setOpenId(t.id)}>
                <span className="min-w-0">
                  <strong className="block">{t.subject}</strong>
                  <span className="text-xs text-muted">
                    {t.id} · {t.category} {t.orderId && `· ${t.orderId}`} · updated {fmtDate(t.updatedAt)}
                  </span>
                </span>
                <StatusBadge status={t.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <Modal open={creating} onClose={closeForm} title="New support ticket">
        {creating && (
          <NewTicket
            orderId={orderParam}
            onDone={(id) => {
              closeForm()
              setOpenId(id)
            }}
          />
        )}
      </Modal>
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.id} · ${open.subject}` : 'Ticket'}>
        {open && (
          <>
            <div className="mb-4 flex gap-2">
              <StatusBadge status={open.status} />
              <StatusBadge status={open.priority} />
            </div>
            <Conversation ticket={open} as="customer" name={customer.name} />
          </>
        )}
      </Modal>
    </>
  )
}
