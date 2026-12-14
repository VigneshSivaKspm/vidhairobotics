/** Payments, returns & refunds, and invoices. */
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Banknote, CheckCircle2, Clock, Eye, RotateCcw, XCircle } from 'lucide-react'
import { PageHeader, StatCard } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { InvoiceSheet } from '@/components/common/Invoice'
import { DemoTag, StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { PAYMENT_LABELS } from '@/constants'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { paymentService } from '@/services/paymentService'
import { returnService } from '@/services/returnService'
import { confirmAction } from '@/stores/ui'
import type { Order, Payment, ReturnRequest } from '@/types'
import { fmtDate, fmtDateTime, inr } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import { NotFoundView } from '../NotFound'

export function Payments() {
  const user = useAdminUser()
  const payments = useData('payments')
  const [tab, setTab] = useState<'All' | 'Success' | 'Pending' | 'Failed' | 'COD' | 'Refunds'>('All')
  const [method, setMethod] = useState('')
  useSeo('Payments')

  const sum = (list: Payment[]) => inr(list.reduce((s, p) => s + p.amount, 0))
  const paid = payments.filter((p) => p.type === 'payment' && p.status === 'Success')
  const pending = payments.filter((p) => p.status === 'Pending')
  const failed = payments.filter((p) => p.status === 'Failed')
  const cod = payments.filter((p) => p.type === 'payment' && p.method === 'cod')
  const refunds = payments.filter((p) => p.type === 'refund')
  const lists = { All: payments, Success: paid, Pending: pending, Failed: failed, COD: cod, Refunds: refunds }

  const columns: Column<Payment>[] = [
    { key: 'id', header: 'Transaction ID', value: (p) => p.id, cell: (p) => <strong className="whitespace-nowrap">{p.id}</strong> },
    { key: 'order', header: 'Order ID', value: (p) => p.orderId ?? '', cell: (p) => (p.orderId ? <Link className="link whitespace-nowrap" to={`/admin/orders/${p.orderId}`}>{p.orderId}</Link> : <span className="text-xs whitespace-nowrap text-muted">Checkout attempt</span>) },
    { key: 'customer', header: 'Customer', value: (p) => p.customerName, cell: (p) => <span className="whitespace-nowrap">{p.customerName}</span> },
    { key: 'method', header: 'Method', value: (p) => PAYMENT_LABELS[p.method], cell: (p) => <span className="whitespace-nowrap">{PAYMENT_LABELS[p.method].replace(' (simulated)', '')}</span> },
    { key: 'type', header: 'Type', value: (p) => p.type, cell: (p) => <span className="capitalize">{p.type}</span> },
    { key: 'amount', header: 'Amount', align: 'right', value: (p) => p.amount, cell: (p) => <strong>{p.type === 'refund' ? '− ' : ''}{inr(p.amount)}</strong> },
    { key: 'status', header: 'Status', value: (p) => p.status, cell: (p) => <span title={p.note}><StatusBadge status={p.status} /></span> },
    { key: 'date', header: 'Date', value: (p) => p.createdAt, cell: (p) => <span className="whitespace-nowrap">{fmtDateTime(p.createdAt)}</span> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (p) =>
        p.status === 'Pending' ? (
          <div className="flex justify-end gap-1">
            <button className="btn btn-outline btn-sm" onClick={() => notifyResult(paymentService.settle(p.id, 'Success', user.name), 'Marked as successful')}>
              Mark paid
            </button>
            <button className="icon-btn size-9 text-red-600" aria-label={`Mark ${p.id} failed`} onClick={() => notifyResult(paymentService.settle(p.id, 'Failed', user.name), 'Marked as failed')}>
              <XCircle size={15} />
            </button>
          </div>
        ) : null,
    },
  ]

  return (
    <>
      <PageHeader title="Payments" description="Simulated transactions only — no financial service is connected." actions={<DemoTag>Simulated</DemoTag>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Successful" value={sum(paid)} hint={`${paid.length} payments`} icon={CheckCircle2} />
        <StatCard label="Pending" value={sum(pending)} hint={`${pending.length} payments`} icon={Clock} tone="amber" />
        <StatCard label="Failed" value={sum(failed)} hint={`${failed.length} attempts`} icon={XCircle} tone="red" />
        <StatCard label="Cash on Delivery" value={sum(cod)} hint={`${cod.length} payments`} icon={Banknote} tone="teal" />
        <StatCard label="Refunds" value={sum(refunds)} hint={`${refunds.length} records`} icon={RotateCcw} tone="violet" />
      </div>
      <div className="mb-4">
        <Tabs tabs={[{ value: 'All', label: 'All' }, { value: 'Success', label: 'Successful' }, { value: 'Pending', label: 'Pending' }, { value: 'Failed', label: 'Failed' }, { value: 'COD', label: 'Cash on Delivery' }, { value: 'Refunds', label: 'Refund records' }]} value={tab} onChange={setTab} />
      </div>
      <DataTable
        key={tab}
        rows={lists[tab].filter((p) => !method || p.method === method)}
        columns={columns}
        rowId={(p) => p.id}
        search={(p) => `${p.id} ${p.orderId} ${p.customerName}`}
        searchPlaceholder="Search transaction, order or customer"
        exportName="payments"
        filters={<FilterSelect label="Method" value={method} onChange={setMethod} options={Object.entries(PAYMENT_LABELS).map(([value, label]) => ({ value, label }))} />}
      />
    </>
  )
}

function Decide({ request, order, onDone }: { request: ReturnRequest; order: Order | undefined; onDone: () => void }) {
  const user = useAdminUser()
  const [remarks, setRemarks] = useState(request.adminRemarks)
  const [amount, setAmount] = useState(String(request.refundAmount))
  const [restock, setRestock] = useState(true)
  const pending = request.status === 'Pending'

  async function decide(approve: boolean, e?: FormEvent) {
    e?.preventDefault()
    const result = await notifyResult(returnService.decide(request.id, { approve, remarks: remarks.trim(), refundAmount: Number(amount) || 0, restock }, user.name), approve ? 'Request approved' : 'Request rejected')
    if (result.ok) onDone()
  }

  return (
    <form onSubmit={(e) => decide(true, e)} className="space-y-4 text-sm">
      <dl className="grid grid-cols-2 gap-y-2 rounded-xl bg-mist p-3">
        <dt className="text-muted">Customer</dt>
        <dd>
          <Link className="link" to={`/admin/customers/${request.customerId}`}>
            {request.customerName}
          </Link>
          {order && <span className="block text-xs text-muted">{order.customer.phone}</span>}
        </dd>
        <dt className="text-muted">Order</dt>
        <dd>
          <Link className="link" to={`/admin/orders/${request.orderId}`}>
            {request.orderId}
          </Link>{' '}
          {order && <StatusBadge status={order.status} />}
        </dd>
        <dt className="text-muted">Requested</dt>
        <dd>{fmtDate(request.createdAt)}</dd>
        <dt className="text-muted">Reason</dt>
        <dd>{request.reason}</dd>
        <dt className="text-muted">Products</dt>
        <dd>{request.items.map((i) => `${i.name} × ${i.quantity}`).join(', ')}</dd>
        <dt className="text-muted">Order total</dt>
        <dd>{inr(order?.pricing.total ?? 0)}</dd>
      </dl>
      {request.details && <p className="text-muted">“{request.details}”</p>}
      <label className="label">
        Admin remarks
        <textarea className="input mt-1" rows={3} value={remarks} onChange={(e) => setRemarks(e.target.value)} disabled={!pending} maxLength={300} />
      </label>
      {pending ? (
        <>
          <label className="label">
            Refund amount (₹)
            <input className="input mt-1" type="number" min="0" max={order?.pricing.total} value={amount} onChange={(e) => setAmount(e.target.value)} />
            {order?.paymentStatus !== 'Paid' && <span className="mt-1 block text-xs font-normal text-muted">Nothing has been collected on this order, so no refund will be issued.</span>}
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} /> Return items to stock
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn btn-outline text-red-600" onClick={() => decide(false)}>
              Reject
            </button>
            <button className="btn btn-primary">Approve</button>
          </div>
        </>
      ) : (
        <p className="flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} /> Refund {inr(request.refundAmount)} <StatusBadge status={request.refundStatus} />
          {request.restocked && <span className="text-xs text-muted">Items restocked</span>}
        </p>
      )}
    </form>
  )
}

export function Refunds() {
  const user = useAdminUser()
  const returns = useData('returns')
  const orders = useData('orders')
  const [tab, setTab] = useState<'all' | 'cancellation' | 'return' | 'refund'>('all')
  const [status, setStatus] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  useSeo('Returns & Refunds')
  const open = returns.find((r) => r.id === openId)

  // "Refund requests" are everything with money still to be returned.
  const inTab = (r: ReturnRequest) => tab === 'all' || (tab === 'refund' ? r.status === 'Approved' && r.refundStatus !== 'Not Applicable' : r.type === tab)

  async function complete(r: ReturnRequest) {
    if (await confirmAction({ title: 'Complete simulated refund?', message: `${inr(r.refundAmount)} will be recorded as refunded to ${r.customerName}. No real money moves.`, confirmText: 'Record refund' })) {
      await notifyResult(returnService.completeRefund(r.id, user.name), 'Simulated refund completed')
    }
  }

  const columns: Column<ReturnRequest>[] = [
    { key: 'id', header: 'Request', value: (r) => r.id, cell: (r) => <strong className="whitespace-nowrap">{r.id}</strong> },
    { key: 'type', header: 'Type', value: (r) => r.type, cell: (r) => <span className="capitalize">{r.type}</span> },
    { key: 'order', header: 'Order', value: (r) => r.orderId, cell: (r) => <Link className="link whitespace-nowrap" to={`/admin/orders/${r.orderId}`}>{r.orderId}</Link> },
    { key: 'customer', header: 'Customer', value: (r) => r.customerName, cell: (r) => <span className="whitespace-nowrap">{r.customerName}</span> },
    { key: 'reason', header: 'Reason', value: (r) => r.reason, cell: (r) => r.reason },
    { key: 'date', header: 'Requested', value: (r) => r.createdAt, cell: (r) => <span className="whitespace-nowrap">{fmtDate(r.createdAt)}</span> },
    { key: 'amount', header: 'Amount', align: 'right', value: (r) => r.refundAmount, cell: (r) => inr(r.refundAmount) },
    { key: 'status', header: 'Approval', value: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
    { key: 'refund', header: 'Refund', value: (r) => r.refundStatus, cell: (r) => <StatusBadge status={r.refundStatus} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => (
        <div className="flex justify-end gap-1">
          {r.status === 'Approved' && r.refundStatus === 'Pending' && (
            <button className="btn btn-primary btn-sm" onClick={() => complete(r)}>
              Refund
            </button>
          )}
          <button className="btn btn-outline btn-sm" onClick={() => setOpenId(r.id)}>
            <Eye size={13} /> {r.status === 'Pending' ? 'Review' : 'View'}
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Returns & Refunds" description="Approve or reject requests. Refunds are simulations only." />
      <div className="mb-4">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[{ value: 'all', label: `All (${returns.length})` }, { value: 'cancellation', label: 'Cancellation requests' }, { value: 'return', label: 'Return requests' }, { value: 'refund', label: 'Refunds' }]}
        />
      </div>
      <DataTable
        key={tab}
        rows={returns.filter((r) => inTab(r) && (!status || r.status === status))}
        columns={columns}
        rowId={(r) => r.id}
        search={(r) => `${r.id} ${r.orderId} ${r.customerName}`}
        exportName="returns-refunds"
        filters={<FilterSelect label="Approval" value={status} onChange={setStatus} options={['Pending', 'Approved', 'Rejected']} />}
      />
      <Modal open={!!open} onClose={() => setOpenId(null)} title={open ? `${open.type[0]!.toUpperCase()}${open.type.slice(1)} request ${open.id}` : 'Request'}>
        {open && <Decide key={open.id} request={open} order={orders.find((o) => o.id === open.orderId)} onDone={() => setOpenId(null)} />}
      </Modal>
    </>
  )
}

export function Invoices() {
  const orders = useData('orders')
  const [status, setStatus] = useState('')
  useSeo('Invoices')
  const columns: Column<Order>[] = [
    { key: 'invoice', header: 'Demo invoice', value: (o) => o.invoiceNumber, cell: (o) => <Link className="link whitespace-nowrap" to={`/admin/invoices/${o.id}`}>{o.invoiceNumber}</Link> },
    { key: 'order', header: 'Order', value: (o) => o.id, cell: (o) => <Link className="hover:underline" to={`/admin/orders/${o.id}`}>{o.id}</Link> },
    { key: 'customer', header: 'Customer', value: (o) => o.customer.name, cell: (o) => o.customer.name },
    { key: 'date', header: 'Date', value: (o) => o.createdAt, cell: (o) => <span className="whitespace-nowrap">{fmtDate(o.createdAt)}</span> },
    { key: 'total', header: 'Grand total', align: 'right', value: (o) => o.pricing.total, cell: (o) => <strong>{inr(o.pricing.total)}</strong> },
    { key: 'payment', header: 'Payment', value: (o) => o.paymentStatus, cell: (o) => <StatusBadge status={o.paymentStatus} /> },
    { key: 'view', header: '', align: 'right', cell: (o) => <Link to={`/admin/invoices/${o.id}`} className="btn btn-outline btn-sm"><Eye size={13} /> View / print</Link> },
  ]
  return (
    <>
      <PageHeader title="Invoices" description="Demo invoices — not tax documents." />
      <DataTable
        rows={orders.filter((o) => !status || o.paymentStatus === status)}
        columns={columns}
        rowId={(o) => o.id}
        search={(o) => `${o.invoiceNumber} ${o.id} ${o.customer.name}`}
        exportName="invoices"
        filters={<FilterSelect label="Payment" value={status} onChange={setStatus} options={['Paid', 'Pending', 'Failed', 'Refunded']} />}
      />
    </>
  )
}

export function InvoiceView() {
  const { id } = useParams()
  const order = useData('orders').find((o) => o.id === id)
  useSeo(order?.invoiceNumber ?? 'Invoice')
  if (!order) return <NotFoundView title="Invoice not found" text="There is no order with that ID." home="/admin/dashboard" />
  return (
    <>
      <Link to="/admin/invoices" className="no-print link mb-3 inline-flex items-center gap-1 text-sm">
        <ArrowLeft size={14} /> All invoices
      </Link>
      <InvoiceSheet order={order} />
    </>
  )
}
