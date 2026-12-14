import type { Coupon, DeliveryMethod, Pricing, Product, Settings, Variation } from '../types'

export const unitPrice = (p: Product, v?: Variation | null) => p.price + (v?.priceDelta ?? 0)
export const unitOriginal = (p: Product, v?: Variation | null) => p.originalPrice + (v?.priceDelta ?? 0)

export interface PriceLine {
  unitPrice: number
  quantity: number
  taxPercent: number
}

/** Returns an error message when the coupon cannot be used, otherwise null. */
export function couponProblem(coupon: Coupon | undefined, subtotal: number, now = new Date()): string | null {
  if (!coupon || !coupon.active) return 'This coupon code is not valid.'
  if (coupon.startDate && now < new Date(`${coupon.startDate}T00:00:00`)) return 'This coupon is not active yet.'
  if (coupon.expiryDate && now > new Date(`${coupon.expiryDate}T23:59:59`)) return 'This coupon has expired.'
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) return 'This coupon has reached its usage limit.'
  if (subtotal < coupon.minOrder) return `Add items worth ₹${(coupon.minOrder - subtotal).toLocaleString('en-IN')} more to use this coupon.`
  return null
}

export function couponDiscount(coupon: Coupon, subtotal: number) {
  if (coupon.type === 'freeShipping') return 0
  let d = coupon.type === 'percent' ? (subtotal * coupon.value) / 100 : coupon.value
  if (coupon.maxDiscount > 0) d = Math.min(d, coupon.maxDiscount)
  return Math.round(Math.min(d, subtotal))
}

export function computePricing(
  lines: PriceLine[],
  settings: Settings,
  coupon: Coupon | null,
  delivery: DeliveryMethod = 'standard',
): Pricing {
  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  const discount = coupon ? couponDiscount(coupon, subtotal) : 0
  const { standardFee, expressFee, freeThreshold } = settings.shipping

  let shipping = 0
  if (subtotal > 0) {
    if (delivery === 'express') shipping = expressFee
    else {
      const free = (freeThreshold > 0 && subtotal - discount >= freeThreshold) || coupon?.type === 'freeShipping'
      shipping = free ? 0 : standardFee
    }
  }

  const { taxEnabled, taxInclusive } = settings.store
  let tax = 0
  if (taxEnabled && subtotal > 0) {
    const ratio = (subtotal - discount) / subtotal
    tax = Math.round(
      lines.reduce((s, l) => {
        const amount = l.unitPrice * l.quantity * ratio
        const r = l.taxPercent / 100
        return s + (taxInclusive ? amount - amount / (1 + r) : amount * r)
      }, 0),
    )
  }

  const total = subtotal - discount + shipping + (taxInclusive ? 0 : tax)
  return { subtotal, discount, shipping, tax, taxInclusive, total }
}
