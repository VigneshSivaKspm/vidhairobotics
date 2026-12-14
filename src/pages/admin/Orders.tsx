import { useState, type FormEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Ban, Eye, FileText, Printer } from 'lucide-react'
import { PageHeader, Panel } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { OrderTimeline } from '@/components/common/OrderTimeline'
import { SmartImage, StatusBadge, Tabs } from '@/components/ui'
import { ORDER_FLOW, ORDER_STATUSES, PAYMENT_LABELS } from '@/constants'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { orderService } from '@/services/orderService'
import { confirmAction } from '@/stores/ui'
import type { Address, Order, OrderStatus, PaymentStatus } from '@/types'
import { fmtDate, fmtDateTime, inr } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import { NotFoundView } from '../NotFound'

const TAB_LABEL: Partial<Record<string, string>> = { 'Order Placed': 'New', Cancelled: 'Cancelled', Returned: 'Returned' }

export default function Orders() {
  const orders = useData('orders')
  const [params, setParams] = useSearchParams()
  const [payment, setPayment] = useState('')
  const [method, setMethod] = useState('')
  const status = params.get('status') ?? 'all'
  useSeo('Orders')

  const rows = orders.filter((o) => (status === 'all' || o.status === status) && (!payment || o.paymentStatus === payment) && (!method || o.paymentMethod === method))

  const columns: Column<Order>[] = [
    { key: 'id', header: 'Order', value: (o) => o.id, cell: (o) => <Link className="link whitespace-nowrap" to={`/admin/orders/${o.id}`}>{o.id}</Link> },
    { key: 'date', header: 'Date', value: (o) => o.createdAt, cell: (o) => <span className="whitespace-nowrap">{fmtDate(o.createdAt)}</span> },
    { key: 'customer', header: 'Customer', value: (o) => o.customer.name, cell: (o) => <span className="whitespace-nowrap">{o.customer.name}</span> },
    { key: 'items', header: 'Items', align: 'right', value: (o) => o.items.reduce((s, i) => s + i.quantity, 0), cell: (o) => o.items.reduce((s, i) => s + i.quantity, 0) },
    { key: 'total', header: 'Total', align: 'right', value: (o) => o.pricing.total, cell: (o) => <strong>{inr(o.pricing.total)}</strong> },
    { key: 'method', header: 'Method', value: (o) => PAYMENT_LABELS[o.paymentMethod], cell: (o) => <span className="whitespace-nowrap">{o.paymentMethod.toUpperCase()}</span> },
    { key: 'payment', header: 'Payment', value: (o) => o.paymentStatus, cell: (o) => <StatusBadge status={o.paymentStatus} /> },
    { key: 'status', header: 'Status', value: (o) => o.status, cell: (o) => <StatusBadge status={o.status} /> },
    { key: 'view', header: '', align: 'right', cell: (o) => <Link to={`/admin/orders/${o.id}`} className="icon-btn size-9" aria-label={`Open ${o.id}`}><Eye size={15} /></Link> },
  ]

  return (
    <>
      <PageHeader title="Orders" description={`${orders.length} simulated orders`} />
      <div className="mb-4">
        <Tabs
          value={status}
          onChange={(v) => setParams(v === 'all' ? {} : { status: v }, { replace: true })}
          tabs={[{ value: 'all', label: `All (${orders.length})` }, ...ORDER_STATUSES.map((s) => ({ value: s as string, label: `${TAB_LABEL[s] ?? s} (${orders.filter((o) => o.status === s).length})` }))]}
        />
      </div>
      <DataTable
        rows={rows}
        columns={columns}
        rowId={(o) => o.id}
        search={(o) => `${o.id} ${o.customer.name} ${o.customer.email} ${o.customer.phone} ${o.trackingNumber}`}
        searchPlaceholder="Search order, customer or tracking"
        exportName="orders"
        filters={
          <>
            <FilterSelect label="Payment" value={payment} onChange={setPayment} options={['Paid', 'Pending', 'Failed', 'Refunded', 'Partially Refunded']} />
            <FilterSelect label="Method" value={method} onChange={setMethod} options={Object.entries(PAYMENT_LABELS).map(([value, label]) => ({ value, label }))} />
          </>
        }
      />
    </>
  )
}

const addressLines = (a: Address) => (
  <p className="text-sm text-muted">
    <strong className="text-ink">{a.fullName}</strong>
    <br />
    {[a.line1, a.line2].filter(Boolean).join(', ')}
    <br />
    {a.city}, {a.district}, {a.state} {a.pincode}
    <br />
    {a.phone}
  </p>
)

function Manage({ order }: { order: Order }) {
  const user = useAdminUser()
  const index = ORDER_FLOW.indexOf(order.status)
  const nextOptions = index >= 0 ? ORDER_FLOW.slice(index + 1) : []
  const [status, setStatus] = useState<OrderStatus | ''>('')
  const [note, setNote] = useState('')
  const [reference, setReference] = useState(order.shippingReference)
  const [tracking, setTracking] = useState(order.trackingNumber)
  const [adminNote, setAdminNote] = useState('')
  const next = (status && nextOptions.includes(status) ? status : nextOptions[0]) as OrderStatus | undefined

  async function update(e: FormEvent) {
    e.preventDefault()
    if (!next) return
    const result = await notifyResult(orderService.setStatus(order.id, next, note.trim(), user.name), `Order marked ${next}`)
    if (result.ok) {
      setStatus('')
      setNote('')
    }
  }

  async function cancel() {
    if (await confirmAction({ title: `Cancel ${order.id}?`, message: 'Items return to stock. A paid order also raises a simulated refund to complete under Returns & Refunds.', confirmText: 'Cancel order', danger: true })) {
      await notifyResult(orderService.setStatus(order.id, 'Cancelled', note.trim(), user.name), 'Order cancelled and stock restored')
    }
  }

  return (
    <>
      <Panel title="Update order">
        {next ? (
          <form onSubmit={update} className="space-y-3">
            {order.status === 'Order Placed' && (
              <button type="button" className="btn btn-primary w-full" onClick={() => notifyResult(orderService.setStatus(order.id, 'Confirmed', note.trim(), user.name), 'Order confirmed')}>
                Confirm order
              </button>
            )}
            <label className="label">
              New status
              <select className="input mt-1" value={next} onChange={(e) => setStatus(e.target.value as OrderStatus)}>
                {nextOptions.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <input className="input" placeholder="Note shown to customer (optional)" aria-label="Status note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />
            <button className="btn btn-dark w-full">
              Update status <ArrowRight size={15} />
            </button>
            <button type="button" className="btn btn-outline w-full text-red-600" onClick={cancel}>
              <Ban size={15} /> Cancel order
            </button>
          </form>
        ) : (
          <p className="text-sm text-muted">This order is {order.status.toLowerCase()}; no further status changes are needed.</p>
        )}
      </Panel>

      <Panel title="Payment status">
        <select className="input" aria-label="Payment status" value={order.paymentStatus} onChange={(e) => notifyResult(orderService.setPaymentStatus(order.id, e.target.value as PaymentStatus, user.name), 'Payment status updated')}>
          {['Pending', 'Paid', 'Failed', 'Refunded', 'Partially Refunded'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <p className="mt-2 text-xs text-muted">{PAYMENT_LABELS[order.paymentMethod]} · simulated</p>
      </Panel>

      <Panel title="Tracking">
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault()
            void notifyResult(orderService.setTracking(order.id, reference.trim(), tracking.trim(), user.name), 'Tracking saved')
          }}
        >
          <input className="input" placeholder="Shipping reference" aria-label="Shipping reference" value={reference} onChange={(e) => setReference(e.target.value)} />
          <input className="input" placeholder="Tracking number" aria-label="Tracking number" value={tracking} onChange={(e) => setTracking(e.target.value)} />
          <button className="btn btn-outline w-full">Save tracking</button>
        </form>
      </Panel>

      <Panel title="Admin notes">
        <form
          className="flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            const result = await notifyResult(orderService.addNote(order.id, adminNote, user.name), 'Note added')
            if (result.ok) setAdminNote('')
          }}
        >
          <input className="input" placeholder="Internal note" aria-label="Internal note" value={adminNote} onChange={(e) => setAdminNote(e.target.value)} maxLength={300} />
          <button className="btn btn-outline">Add</button>
        </form>
        <ul className="mt-3 space-y-2">
          {order.adminNotes.map((n) => (
            <li key={n.at + n.text} className="rounded-xl bg-amber-50 p-2.5 text-sm">
              {n.text}
              <span className="block text-[11px] text-muted">
                {n.by} · {fmtDateTime(n.at)}
              </span>
            </li>
          ))}
          {!order.adminNotes.length && <li className="text-xs text-muted">No notes yet. Customers never see these.</li>}
        </ul>
      </Panel>
    </>
  )
}

export function OrderDetail() {
  const { id } = useParams()
  const order = useData('orders').find((o) => o.id === id)
  const returns = useData('returns').filter((r) => r.orderId === id)
  useSeo(`Order ${id}`)
  if (!order) return <NotFoundView title="Order not found" text="There is no order with that ID." home="/admin/dashboard" />
  const p = order.pricing

  return (
    <>
      <PageHeader
        title={`Order ${order.id}`}
        description={`Placed ${fmtDateTime(order.createdAt)}`}
        actions={
          <>
            <StatusBadge status={order.status} />
            <button className="btn btn-outline btn-sm" onClick={() => window.print()}>
              <Printer size={14} /> Print order details
            </button>
            <Link to={`/admin/invoices/${order.id}`} className="btn btn-outline btn-sm">
              <FileText size={14} /> Demo invoice
            </Link>
          </>
        }
      />
      {returns.map((r) => (
        <div key={r.id} className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm">
          <span>
            <strong className="capitalize">{r.type} request</strong> {r.id} · {r.reason}
          </span>
          <span className="flex items-center gap-2">
            <StatusBadge status={r.status} />
            <Link to="/admin/refunds" className="link no-print">
              Manage
            </Link>
          </span>
        </div>
      ))}
      <div className="grid gap-4 xl:grid-cols-[1fr_340px] print:!block">
        <div className="min-w-0 space-y-4">
          <Panel title="Purchased products">
            <div className="-mx-4 overflow-x-auto sm:-mx-5">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="!text-right">Qty</th>
                    <th className="!text-right">Unit price</th>
                    <th className="!text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={`${i.productId}-${i.variationId}`}>
                      <td>
                        <div className="flex min-w-52 items-center gap-3">
                          <SmartImage src={i.image} alt="" className="size-11 rounded-lg object-cover" />
                          <span>
                            <strong className="block">{i.name}</strong>
                            <span className="text-xs text-muted">
                              {i.sku} {i.variationName && `· ${i.variationName}`}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td className="text-right">{i.quantity}</td>
                      <td className="text-right">{inr(i.unitPrice)}</td>
                      <td className="text-right font-semibold">{inr(i.unitPrice * i.quantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-4 ml-auto grid max-w-xs grid-cols-2 gap-y-1.5 text-sm">
              <dt className="text-muted">Subtotal</dt>
              <dd className="text-right">{inr(p.subtotal)}</dd>
              <dt className="text-muted">Coupon discount {order.couponCode && `(${order.couponCode})`}</dt>
              <dd className="text-right">− {inr(p.discount)}</dd>
              <dt className="text-muted">Shipping ({order.deliveryMethod})</dt>
              <dd className="text-right">{inr(p.shipping)}</dd>
              <dt className="text-muted">Tax {p.taxInclusive && '(included)'}</dt>
              <dd className="text-right">{inr(p.tax)}</dd>
              <dt className="border-t border-line pt-2 font-extrabold">Total</dt>
              <dd className="border-t border-line pt-2 text-right font-extrabold">{inr(p.total)}</dd>
            </dl>
          </Panel>
          <div className="grid gap-4 md:grid-cols-3">
            <Panel title="Customer">
              <p className="text-sm break-words text-muted">
                <Link to={`/admin/customers/${order.customerId}`} className="link">
                  {order.customer.name}
                </Link>
                <br />
                {order.customer.email}
                <br />
                {order.customer.phone}
              </p>
            </Panel>
            <Panel title="Billing address">{addressLines(order.billingAddress)}</Panel>
            <Panel title="Delivery address">{addressLines(order.shippingAddress)}</Panel>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Panel title="Order timeline">
              <OrderTimeline order={order} />
            </Panel>
            <Panel title="Payment & shipping information">
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-muted">Method</dt>
                <dd>{PAYMENT_LABELS[order.paymentMethod]}</dd>
                <dt className="text-muted">Status</dt>
                <dd>
                  <StatusBadge status={order.paymentStatus} />
                </dd>
                <dt className="text-muted">Invoice</dt>
                <dd>{order.invoiceNumber}</dd>
                <dt className="text-muted">Shipping reference</dt>
                <dd>{order.shippingReference || '—'}</dd>
                <dt className="text-muted">Tracking number</dt>
                <dd>{order.trackingNumber || '—'}</dd>
              </dl>
            </Panel>
          </div>
        </div>
        <div className="no-print space-y-4">
          <Manage key={order.id} order={order} />
        </div>
      </div>
    </>
  )
}
