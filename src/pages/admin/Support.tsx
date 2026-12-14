/** Enquiries, support tickets and notifications. */
import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Bell, CheckCheck, Eye, Mail, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { Conversation } from '@/components/common/Conversation'
import { EmptyState, StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { TICKET_CATEGORIES } from '@/constants'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { adminService } from '@/services/adminService'
import { supportService } from '@/services/supportService'
import { confirmAction } from '@/stores/ui'
import type { Enquiry, SupportTicket, TicketPriority, TicketStatus } from '@/types'
import { fmtDate, fmtDateTime } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

function EnquiryEditor({ enquiry, onDone }: { enquiry: Enquiry; onDone: () => void }) {
  const user = useAdminUser()
  const [status, setStatus] = useState(enquiry.status)
  const [remarks, setRemarks] = useState(enquiry.remarks)
  async function save(e: FormEvent) {
    e.preventDefault()
    const result = await notifyResult(supportService.updateEnquiry(enquiry.id, status, remarks.trim(), user.name), 'Enquiry updated')
    if (result.ok) onDone()
  }
  return (
    <form onSubmit={save} className="space-y-4 text-sm">
      <div className="rounded-xl bg-mist p-4">
        <p className="font-bold">{enquiry.name}</p>
        <p className="break-words text-muted">
          {enquiry.email} · {enquiry.phone}
        </p>
        <p className="mt-3 font-semibold">{enquiry.subject}</p>
        <p className="mt-1 whitespace-pre-wrap">{enquiry.message}</p>
        <p className="mt-2 text-xs text-muted">Submitted {fmtDateTime(enquiry.createdAt)}</p>
      </div>
      <label className="label">
        Status
        <select className="input mt-1" value={status} onChange={(e) => setStatus(e.target.value as Enquiry['status'])}>
          {['New', 'In Progress', 'Closed'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="label">
        Admin remarks
        <textarea className="input mt-1" rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={500} />
      </label>
      <button className="btn btn-primary w-full">Save</button>
    </form>
  )
}

export function Enquiries() {
  const enquiries = useData('enquiries')
  const [tab, setTab] = useState<'All' | Enquiry['status']>('All')
  const [openId, setOpenId] = useState<string | null>(null)
  const open = enquiries.find((e) => e.id === openId)
  useSeo('Enquiries')

  const columns: Column<Enquiry>[] = [
    { key: 'name', header: 'Name', value: (e) => e.name, cell: (e) => <strong className="whitespace-nowrap">{e.name}</strong> },
    { key: 'email', header: 'Email', value: (e) => e.email, cell: (e) => <span className="text-muted">{e.email}</span> },
    { key: 'phone', header: 'Mobile', value: (e) => e.phone, cell: (e) => <span className="whitespace-nowrap">{e.phone}</span> },
    { key: 'subject', header: 'Subject', value: (e) => e.subject, cell: (e) => <div className="max-w-72"><p className="font-semibold">{e.subject}</p><p className="truncate text-muted">{e.message}</p></div> },
    { key: 'date', header: 'Submitted', value: (e) => e.createdAt, cell: (e) => <span className="whitespace-nowrap">{fmtDate(e.createdAt)}</span> },
    { key: 'status', header: 'Status', value: (e) => e.status, cell: (e) => <StatusBadge status={e.status} /> },
    { key: 'view', header: '', align: 'right', cell: (e) => <button className="btn btn-outline btn-sm" onClick={() => setOpenId(e.id)} aria-label={`Open enquiry from ${e.name}`}><Eye size={13} /> Open</button> },
  ]

  return (
    <>
      <PageHeader title="Enquiries" description="Messages sent from the Contact page." />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={(['All', 'New', 'In Progress', 'Closed'] as const).map((s) => ({ value: s, label: `${s} (${s === 'All' ? enquiries.length : enquiries.filter((e) => e.status === s).length})` }))} />
      </div>
      <DataTable key={tab} rows={enquiries.filter((e) => tab === 'All' || e.status === tab)} columns={columns} rowId={(e) => e.id} search={(e) => `${e.name} ${e.email} ${e.subject} ${e.message}`} exportName="enquiries" />
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `Enquiry ${open.id}` : 'Enquiry'}>
        {open && <EnquiryEditor key={open.id} enquiry={open} onDone={() => setOpenId(null)} />}
      </Modal>
    </>
  )
}

export function Tickets() {
  const user = useAdminUser()
  const tickets = useData('tickets')
  const customers = useData('customers')
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState<'All' | TicketStatus>('All')
  const [priority, setPriority] = useState('')
  const [category, setCategory] = useState('')
  const open = tickets.find((t) => t.id === params.get('ticket'))
  const customer = customers.find((c) => c.id === open?.customerId)
  const show = (id: string | null) => setParams(id ? { ticket: id } : {}, { replace: true })
  useSeo('Support tickets')

  const columns: Column<SupportTicket>[] = [
    { key: 'id', header: 'Ticket', value: (t) => t.id, cell: (t) => <strong className="whitespace-nowrap">{t.id}</strong> },
    { key: 'subject', header: 'Subject', value: (t) => t.subject, cell: (t) => <div className="min-w-48"><p className="font-semibold">{t.subject}</p><p className="text-xs text-muted">{t.category}</p></div> },
    { key: 'customer', header: 'Customer', value: (t) => t.customerName, cell: (t) => <span className="whitespace-nowrap">{t.customerName}</span> },
    { key: 'order', header: 'Related order', value: (t) => t.orderId ?? '', cell: (t) => (t.orderId ? <Link className="link whitespace-nowrap" to={`/admin/orders/${t.orderId}`}>{t.orderId}</Link> : '—') },
    { key: 'priority', header: 'Priority', value: (t) => t.priority, cell: (t) => <StatusBadge status={t.priority} /> },
    { key: 'status', header: 'Status', value: (t) => t.status, cell: (t) => <StatusBadge status={t.status} /> },
    { key: 'updated', header: 'Updated', value: (t) => t.updatedAt, cell: (t) => <span className="whitespace-nowrap">{fmtDate(t.updatedAt)}</span> },
    { key: 'view', header: '', align: 'right', cell: (t) => <button className="btn btn-outline btn-sm" onClick={() => show(t.id)} aria-label={`Open ticket ${t.id}`}><Mail size={13} /> Open</button> },
  ]

  return (
    <>
      <PageHeader title="Support Tickets" description="Exchange demo messages with customers." />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={(['All', 'Open', 'In Progress', 'Resolved', 'Closed'] as const).map((s) => ({ value: s, label: `${s} (${s === 'All' ? tickets.length : tickets.filter((t) => t.status === s).length})` }))} />
      </div>
      <DataTable
        key={tab}
        rows={tickets.filter((t) => (tab === 'All' || t.status === tab) && (!priority || t.priority === priority) && (!category || t.category === category)).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))}
        columns={columns}
        rowId={(t) => t.id}
        search={(t) => `${t.id} ${t.subject} ${t.customerName} ${t.orderId}`}
        exportName="support-tickets"
        filters={
          <>
            <FilterSelect label="Priority" value={priority} onChange={setPriority} options={['High', 'Medium', 'Low']} />
            <FilterSelect label="Category" value={category} onChange={setCategory} options={TICKET_CATEGORIES} />
          </>
        }
      />
      <Modal open={!!open} onClose={() => show(null)} title={open ? `${open.id} · ${open.subject}` : 'Ticket'} variant="drawer-right">
        {open && (
          <>
            <div className="mb-4 rounded-xl bg-mist p-3 text-sm">
              <p className="font-bold">{open.customerName}</p>
              <p className="break-words text-muted">
                {customer?.email} · {customer?.phone}
              </p>
              <p className="text-muted">
                {open.category}
                {open.orderId && (
                  <>
                    {' · '}
                    <Link className="link" to={`/admin/orders/${open.orderId}`}>
                      {open.orderId}
                    </Link>
                  </>
                )}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold">
                  Status
                  <select className="input mt-1 min-h-9" value={open.status} onChange={(e) => notifyResult(supportService.updateTicket(open.id, { status: e.target.value as TicketStatus }, user.name), 'Status updated')}>
                    {['Open', 'In Progress', 'Resolved', 'Closed'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Priority
                  <select className="input mt-1 min-h-9" value={open.priority} onChange={(e) => notifyResult(supportService.updateTicket(open.id, { priority: e.target.value as TicketPriority }, user.name), 'Priority updated')}>
                    {['Low', 'Medium', 'High'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <Conversation key={open.id} ticket={open} as="admin" name={user.name} />
          </>
        )}
      </Modal>
    </>
  )
}

export function Notifications() {
  const notifications = useData('notifications')
  const navigate = useNavigate()
  const [tab, setTab] = useState<'All' | 'Unread'>('All')
  useSeo('Notifications')
  const list = notifications.filter((n) => tab === 'All' || !n.read)

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Choose which alerts are raised under Settings → Notifications."
        actions={
          <>
            <button className="btn btn-outline btn-sm" disabled={!notifications.some((n) => !n.read)} onClick={() => adminService.markNotification('all')}>
              <CheckCheck size={14} /> Mark all read
            </button>
            <button
              className="btn btn-ghost btn-sm text-red-600"
              disabled={!notifications.length}
              onClick={async () => {
                if (await confirmAction({ title: 'Clear notifications?', message: 'All notifications will be deleted.', confirmText: 'Clear', danger: true })) await notifyResult(adminService.removeNotification('all'), 'Notifications cleared')
              }}
            >
              <Trash2 size={14} /> Clear all
            </button>
          </>
        }
      />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={['All', 'Unread']} />
      </div>
      {list.length === 0 ? (
        <div className="card">
          <EmptyState icon={Bell} title="Nothing here" text="New orders, low stock, enquiries and return requests will appear here." />
        </div>
      ) : (
        <ul className="card divide-y divide-line">
          {list.map((n) => (
            <li key={n.id} className={`flex items-center gap-3 p-4 ${n.read ? '' : 'bg-blue-50/50'}`}>
              <span className={`size-2 shrink-0 rounded-full ${n.read ? 'bg-slate-300' : 'bg-tech'}`} />
              <button
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  void adminService.markNotification(n.id)
                  navigate(n.link)
                }}
              >
                <p className="text-sm font-bold">{n.title}</p>
                <p className="text-sm text-muted">{n.message}</p>
                <p className="text-xs text-muted">{fmtDateTime(n.createdAt)}</p>
              </button>
              <button className="icon-btn size-9" aria-label={`Dismiss ${n.title}`} onClick={() => adminService.removeNotification(n.id)}>
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
