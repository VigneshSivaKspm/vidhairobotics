import { Printer } from 'lucide-react'
import { PAYMENT_LABELS } from '@/constants'
import { useSettings } from '@/hooks/useData'
import type { Address, Order } from '@/types'
import { fmtDate, inr } from '@/utils/format'

const addressText = (a: Address) => [a.fullName, a.line1, a.line2, `${a.city}, ${a.district}`, `${a.state} ${a.pincode}, ${a.country}`, a.phone].filter(Boolean).join('\n')

export function InvoiceSheet({ order }: { order: Order }) {
  const { general, store } = useSettings()
  const p = order.pricing
  return (
    <>
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">To save a PDF, choose “Save as PDF” in the print dialog.</p>
        <button className="btn btn-primary" onClick={() => window.print()}>
          <Printer size={16} /> Download / print invoice
        </button>
      </div>
      <article className="print-sheet card mx-auto max-w-3xl p-5 sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b-4 border-brand pb-6">
          <div className="flex gap-3">
            <img src={general.logo || '/favicon.svg'} alt="" className="size-12 object-contain" />
            <div className="text-sm">
              <p className="font-display text-lg font-extrabold">{general.businessName}</p>
              <p className="max-w-56 text-muted">{general.address}</p>
              <p className="text-muted">
                {general.email} · {general.phone}
              </p>
            </div>
          </div>
          <div className="text-sm sm:text-right">
            <h2 className="text-2xl font-extrabold text-forest">DEMO INVOICE</h2>
            <p>
              <strong>{order.invoiceNumber}</strong>
            </p>
            <p className="text-muted">Order {order.id}</p>
            <p className="text-muted">Date {fmtDate(order.createdAt)}</p>
          </div>
        </header>

        <div className="grid gap-5 py-6 text-sm sm:grid-cols-3">
          <div>
            <h3 className="eyebrow mb-1">Customer</h3>
            <p className="break-words whitespace-pre-line">{[order.customer.name, order.customer.email, order.customer.phone].join('\n')}</p>
          </div>
          <div>
            <h3 className="eyebrow mb-1">Billing address</h3>
            <p className="whitespace-pre-line">{addressText(order.billingAddress)}</p>
          </div>
          <div>
            <h3 className="eyebrow mb-1">Delivery address</h3>
            <p className="whitespace-pre-line">{addressText(order.shippingAddress)}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table-base min-w-[460px]">
            <thead>
              <tr>
                <th>Product</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit price</th>
                {store.taxEnabled && <th className="text-right">Tax %</th>}
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={`${i.productId}-${i.variationId}`}>
                  <td>
                    <strong>{i.name}</strong>
                    <span className="block text-xs text-muted">
                      {i.sku} {i.variationName && `· ${i.variationName}`}
                    </span>
                  </td>
                  <td className="text-right">{i.quantity}</td>
                  <td className="text-right">{inr(i.unitPrice)}</td>
                  {store.taxEnabled && <td className="text-right">{i.taxPercent}%</td>}
                  <td className="text-right">{inr(i.unitPrice * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-6 flex flex-wrap justify-between gap-6 text-sm">
          <div>
            <p>
              <strong>Payment method:</strong> {PAYMENT_LABELS[order.paymentMethod]}
            </p>
            <p>
              <strong>Payment status:</strong> {order.paymentStatus}
            </p>
            <p>
              <strong>Order status:</strong> {order.status}
            </p>
          </div>
          <dl className="grid w-64 grid-cols-2 gap-y-1.5">
            <dt>Subtotal</dt>
            <dd className="text-right">{inr(p.subtotal)}</dd>
            <dt>Discount{order.couponCode && ` (${order.couponCode})`}</dt>
            <dd className="text-right">− {inr(p.discount)}</dd>
            <dt>Shipping</dt>
            <dd className="text-right">{inr(p.shipping)}</dd>
            {p.tax > 0 && (
              <>
                <dt>{p.taxInclusive ? 'Tax (included)' : 'Tax'}</dt>
                <dd className="text-right">{inr(p.tax)}</dd>
              </>
            )}
            <dt className="border-t border-line pt-2 text-base font-extrabold">Grand total</dt>
            <dd className="border-t border-line pt-2 text-right text-base font-extrabold">{inr(p.total)}</dd>
          </dl>
        </div>
        <footer className="mt-8 rounded-xl bg-amber-50 p-4 text-xs text-amber-900">
          This is a demonstration invoice generated from sample data. It is not a tax invoice and has no commercial or legal value. Business registration and tax details have not been configured.
        </footer>
      </article>
    </>
  )
}
