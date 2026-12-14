import { useState, type FormEvent, type ReactNode } from 'react'
import { Tag, X } from 'lucide-react'
import { toast } from 'sonner'
import { useCart, useData, useSettings } from '@/hooks/useData'
import { cartService } from '@/services/cartService'
import { couponService } from '@/services/couponService'
import type { Pricing } from '@/types'
import { inr } from '@/utils/format'

export function CouponBox() {
  const cart = useCart()
  const coupons = useData('coupons')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')

  async function apply(value: string) {
    const result = await couponService.validate(value, cart.pricing.subtotal)
    if (!result.ok) return setError(result.error)
    await cartService.setCoupon(cart.owner, result.data.code)
    setCode('')
    setError('')
    toast.success(`Coupon ${result.data.code} applied`)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (code.trim()) void apply(code)
    else setError('Enter a coupon code.')
  }

  if (cart.couponCode) {
    return (
      <div className={`flex items-start justify-between gap-2 rounded-xl border border-dashed p-3 text-sm ${cart.couponError ? 'border-red-300 bg-red-50' : 'border-brand bg-mint'}`}>
        <div>
          <p className="flex items-center gap-1.5 font-bold">
            <Tag size={14} /> {cart.couponCode}
          </p>
          <p className={`text-xs ${cart.couponError ? 'text-red-700' : 'text-muted'}`}>{cart.couponError ?? cart.coupon?.description}</p>
        </div>
        <button className="icon-btn size-7" aria-label="Remove coupon" onClick={() => cartService.setCoupon(cart.owner, null)}>
          <X size={15} />
        </button>
      </div>
    )
  }
  // Suggest a few currently valid codes so the demo is easy to try.
  const suggestions = ['VIDHAI10', 'FARM500', 'FREESHIP'].filter((c) => coupons.some((x) => x.code === c && x.active))
  return (
    <form onSubmit={submit}>
      <div className="flex gap-2">
        <input className="input uppercase placeholder:normal-case" placeholder="Coupon code" aria-label="Coupon code" aria-invalid={!!error} value={code} onChange={(e) => { setCode(e.target.value); setError('') }} />
        <button className="btn btn-outline">Apply</button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
          {error}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {suggestions.map((s) => (
          <button type="button" key={s} className="rounded-md border border-dashed border-brand px-2 py-1 text-[11px] font-bold text-brand-strong" onClick={() => apply(s)}>
            {s}
          </button>
        ))}
      </div>
    </form>
  )
}

export function PriceSummary({ pricing, children }: { pricing: Pricing; children?: ReactNode }) {
  const { shipping, store } = useSettings()
  const toFree = shipping.freeThreshold - (pricing.subtotal - pricing.discount)
  const row = (label: string, value: ReactNode, cls = '') => (
    <div className={`flex justify-between gap-4 ${cls}`}>
      <dt className="text-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  )
  return (
    <div>
      <dl className="space-y-2 text-sm">
        {row('Subtotal', inr(pricing.subtotal))}
        {pricing.discount > 0 && row('Discount', `− ${inr(pricing.discount)}`, '[&_dd]:text-brand-strong')}
        {row('Shipping', pricing.shipping ? inr(pricing.shipping) : 'Free')}
        {store.taxEnabled && !pricing.taxInclusive && row('Tax', inr(pricing.tax))}
        <div className="flex justify-between border-t border-line pt-3 text-base">
          <dt className="font-bold">Grand total</dt>
          <dd className="font-display text-xl font-extrabold">{inr(pricing.total)}</dd>
        </div>
      </dl>
      {store.taxEnabled && pricing.taxInclusive && <p className="mt-1 text-right text-xs text-muted">Includes {inr(pricing.tax)} tax</p>}
      {shipping.freeThreshold > 0 && toFree > 0 && pricing.shipping > 0 && <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">Add {inr(toFree)} more for free standard delivery.</p>}
      {children}
    </div>
  )
}
