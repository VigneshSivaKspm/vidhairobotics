import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, LifeBuoy, Package, RotateCcw, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { InvoiceSheet } from '@/components/common/Invoice'
import { OrderTimeline } from '@/components/common/OrderTimeline'
import { EmptyState, SmartImage, StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { PAYMENT_LABELS, RETURN_REASONS, RETURN_WINDOW_DAYS } from '@/constants'
import { useData } from '@/hooks/useData'
import { canCancel, canReturn, returnService } from '@/services/returnService'
import type { Order, ReturnRequest } from '@/types'
import { fmtDate, inr } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import { NotFoundView } from '../../NotFound'
import { useAccount } from '@/hooks/useAccount'

export function Orders() {
  const customer = useAccount()
  const orders = useData('orders').filter((o) => o.customerId === customer.id)
  const [filter, setFilter] = useState<'All' | 'In progress' | 'Delivered' | 'Cancelled / Returned'>('All')
  const shown = orders.filter((o) => {
    const ended = o.status === 'Cancelled' || o.status === 'Returned'
    return filter === 'All' || (filter === 'Delivered' ? o.status === 'Delivered' : filter === 'In progress' ? !ended && o.status !== 'Delivered' : ended)
  })

  return (
    <>
      <h1 className="text-2xl font-extrabold">My orders</h1>
      <div className="mt-3">
        <Tabs tabs={['All', 'In progress', 'Delivered', 'Cancelled / Returned']} value={filter} onChange={setFilter} />
      </div>
      {shown.length === 0 ? (
        <EmptyState icon={Package} title="No orders here" action={<Link to="/shop" className="btn btn-primary">Shop now</Link>} />
      ) : (
        <ul className="mt-4 space-y-3">
          {shown.map((o) => (
            <li key={o.id} className="card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-extrabold">{o.id}</p>
                  <p className="text-xs text-muted">
                    {fmtDate(o.createdAt)} · {PAYMENT_LABELS[o.paymentMethod]}
                  </p>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex -space-x-3">
                  {o.items.map((i) => (
                    <SmartImage key={`${i.productId}-${i.variationId}`} src={i.image} alt={i.name} className="size-12 rounded-xl border-2 border-white object-cover" />
                  ))}
                </div>
                <div className="flex items-center gap-4">
                  <strong className="font-display">{inr(o.pricing.total)}</strong>
                  <Link to={`/account/orders/${o.id}`} className="btn btn-outline btn-sm">
                    View & track
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function RequestForm({ order, type, onClose }: { order: Order; type: 'cancellation' | 'return'; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!reason) return void toast.error('Select a reason.')
    const result = await notifyResult(returnService.create(order.customerId, order.id, type, reason, details.trim()), 'Request submitted')
    if (result.ok) onClose()
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-muted">{type === 'return' ? `Returns are accepted within ${RETURN_WINDOW_DAYS} days of delivery.` : 'You can cancel until the order is shipped.'} The store team reviews every request.</p>
      <label className="label">
        Reason
        <select className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)}>
          <option value="">Select a reason</option>
          {RETURN_REASONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label className="label">
        Details (optional)
        <textarea className="input mt-1" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} />
      </label>
      <button className="btn btn-primary w-full">Submit request</button>
    </form>
  )
}

export function RequestCard({ request }: { request: ReturnRequest }) {
  return (
    <div className="rounded-xl border border-line p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="capitalize">
          {request.type} request · {request.id}
        </strong>
        <StatusBadge status={request.status} />
      </div>
      <p className="text-muted">
        {request.reason} · {fmtDate(request.createdAt)} · Order{' '}
        <Link to={`/account/orders/${request.orderId}`} className="link">
          {request.orderId}
        </Link>
      </p>
      {request.adminRemarks && <p className="mt-1">Store remarks: {request.adminRemarks}</p>}
      {request.status === 'Approved' && request.refundStatus !== 'Not Applicable' && (
        <p className="mt-1 flex items-center gap-2">
          Refund {inr(request.refundAmount)} <StatusBadge status={request.refundStatus} />
          <span className="text-xs text-muted">(simulated)</span>
        </p>
      )}
    </div>
  )
}

export function Returns() {
  const customer = useAccount()
  const requests = useData('returns').filter((r) => r.customerId === customer.id)
  return (
    <>
      <h1 className="text-2xl font-extrabold">Returns, cancellations & refunds</h1>
      <p className="text-sm text-muted">Start a request from an order’s detail page.</p>
      {requests.length === 0 ? (
        <EmptyState icon={RotateCcw} title="No requests yet" action={<Link to="/account/orders" className="btn btn-outline">Go to my orders</Link>} />
      ) : (
        <div className="mt-4 space-y-3">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </div>
      )}
    </>
  )
}

function useMyOrder() {
  const { id } = useParams()
  const customer = useAccount()
  return useData('orders').find((o) => o.id === id && o.customerId === customer.id)
}

const missing = <NotFoundView title="Order not found" text="Check the order number, or open it from My Orders." />

export function OrderDetail() {
  const order = useMyOrder()
  const requests = useData('returns').filter((r) => r.orderId === order?.id)
  const [request, setRequest] = useState<'cancellation' | 'return' | null>(null)
  if (!order) return missing
  const pending = requests.some((r) => r.status === 'Pending')
  const a = order.shippingAddress

  return (
    <>
      <Link to="/account/orders" className="link inline-flex items-center gap-1 text-sm">
        <ArrowLeft size={14} /> My orders
      </Link>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Order {order.id}</h1>
          <p className="text-sm text-muted">Placed {fmtDate(order.createdAt)}</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Link to={`/account/orders/${order.id}/invoice`} className="btn btn-outline btn-sm">
          <FileText size={14} /> Download Demo Invoice
        </Link>
        {canCancel(order) && (
          <button className="btn btn-outline btn-sm" disabled={pending} onClick={() => setRequest('cancellation')}>
            <XCircle size={14} /> Request cancellation
          </button>
        )}
        {canReturn(order) && (
          <button className="btn btn-outline btn-sm" disabled={pending} onClick={() => setRequest('return')}>
            <RotateCcw size={14} /> Request return
          </button>
        )}
        <Link to={`/account/support?order=${order.id}`} className="btn btn-outline btn-sm">
          <LifeBuoy size={14} /> Get help
        </Link>
      </div>

      {requests.length > 0 && (
        <div className="mt-4 space-y-2">
          {requests.map((r) => (
            <RequestCard key={r.id} request={r} />
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-4 xl:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <section className="card divide-y divide-line">
            {order.items.map((i) => (
              <div key={`${i.productId}-${i.variationId}`} className="flex items-center gap-3 p-4 text-sm">
                <SmartImage src={i.image} alt={i.name} className="size-16 rounded-xl object-cover" />
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${i.slug}`} className="font-bold hover:text-brand-strong">
                    {i.name}
                  </Link>
                  <p className="text-muted">
                    {i.variationName && `${i.variationName} · `}
                    {i.quantity} × {inr(i.unitPrice)}
                  </p>
                </div>
                <strong>{inr(i.quantity * i.unitPrice)}</strong>
              </div>
            ))}
          </section>
          <section className="card grid gap-4 p-4 text-sm sm:grid-cols-2">
            <div>
              <h2 className="mb-1 font-bold">Delivery address</h2>
              <p className="text-muted">
                {a.fullName}, {a.phone}
                <br />
                {[a.line1, a.line2, a.city, a.district].filter(Boolean).join(', ')}
                <br />
                {a.state} {a.pincode}
              </p>
              {order.trackingNumber && (
                <p className="mt-2">
                  <strong>Tracking:</strong> {order.trackingNumber}
                  {order.shippingReference && <span className="text-muted"> ({order.shippingReference})</span>}
                </p>
              )}
            </div>
            <div>
              <h2 className="mb-1 font-bold">Payment</h2>
              <p className="text-muted">
                {PAYMENT_LABELS[order.paymentMethod]} <StatusBadge status={order.paymentStatus} />
              </p>
              <dl className="mt-2 grid grid-cols-2 gap-y-1">
                <dt className="text-muted">Subtotal</dt>
                <dd className="text-right">{inr(order.pricing.subtotal)}</dd>
                <dt className="text-muted">Discount</dt>
                <dd className="text-right">− {inr(order.pricing.discount)}</dd>
                <dt className="text-muted">Shipping</dt>
                <dd className="text-right">{inr(order.pricing.shipping)}</dd>
                <dt className="font-bold">Total</dt>
                <dd className="text-right font-bold">{inr(order.pricing.total)}</dd>
              </dl>
            </div>
          </section>
        </div>
        <section className="card self-start p-5">
          <h2 className="mb-4 font-extrabold">Order tracking</h2>
          <OrderTimeline order={order} />
        </section>
      </div>

      <Modal open={!!request} onClose={() => setRequest(null)} title={request === 'return' ? 'Request a return' : 'Request cancellation'} size="sm">
        {request && <RequestForm order={order} type={request} onClose={() => setRequest(null)} />}
      </Modal>
    </>
  )
}

export function AccountInvoice() {
  const order = useMyOrder()
  if (!order) return missing
  return (
    <>
      <Link to={`/account/orders/${order.id}`} className="no-print link mb-3 inline-flex items-center gap-1 text-sm">
        <ArrowLeft size={14} /> Back to order
      </Link>
      <InvoiceSheet order={order} />
    </>
  )
}
