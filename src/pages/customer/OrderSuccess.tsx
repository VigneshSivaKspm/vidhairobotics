import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Check, FileText, Truck } from 'lucide-react'
import { DemoTag, SmartImage } from '@/components/ui'
import { PAYMENT_LABELS } from '@/constants'
import { useCustomer, useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { inr } from '@/utils/format'
import { NotFoundView } from '../NotFound'

export default function OrderSuccess() {
  const { id } = useParams()
  const customer = useCustomer()
  const order = useData('orders').find((o) => o.id === id && o.customerId === customer?.id)
  useSeo('Order placed')
  if (!order) return <NotFoundView title="Order not found" text="We could not find that order in your account." />

  return (
    <div className="container-x max-w-2xl py-12 text-center">
      <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', bounce: 0.55 }} className="mx-auto grid size-20 place-items-center rounded-full bg-gradient-to-br from-brand to-leaf text-white shadow-lift">
        <Check size={42} strokeWidth={3} />
      </motion.span>
      <h1 className="mt-5 text-3xl font-extrabold">Order placed successfully</h1>
      <p className="mt-2 text-muted">
        Thank you, {order.customer.name}. Your order <strong className="text-ink">{order.id}</strong> has been recorded.
      </p>
      <div className="mt-3">
        <DemoTag>Demo order · nothing will be shipped</DemoTag>
      </div>

      <div className="card mt-8 p-5 text-left">
        <ul className="divide-y divide-line">
          {order.items.map((i) => (
            <li key={`${i.productId}-${i.variationId}`} className="flex items-center gap-3 py-3 text-sm first:pt-0">
              <SmartImage src={i.image} alt="" className="size-14 rounded-lg object-cover" />
              <span className="flex-1 font-semibold">
                {i.name} <span className="text-muted">× {i.quantity}</span>
              </span>
              <strong>{inr(i.unitPrice * i.quantity)}</strong>
            </li>
          ))}
        </ul>
        <dl className="mt-3 grid grid-cols-2 gap-y-2 border-t border-line pt-3 text-sm">
          <dt className="text-muted">Payment</dt>
          <dd className="text-right font-semibold">
            {PAYMENT_LABELS[order.paymentMethod]} · {order.paymentStatus}
          </dd>
          <dt className="text-muted">Total</dt>
          <dd className="text-right font-display text-lg font-extrabold">{inr(order.pricing.total)}</dd>
        </dl>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to={`/account/orders/${order.id}`} className="btn btn-primary">
          <Truck size={16} /> Track order
        </Link>
        <Link to={`/account/orders/${order.id}/invoice`} className="btn btn-outline">
          <FileText size={16} /> View invoice
        </Link>
        <Link to="/shop" className="btn btn-ghost">
          Continue shopping
        </Link>
      </div>
    </div>
  )
}
