import { fail, findOrFail, mutate, repository } from '@/repositories'
import type { Coupon, ID, Result } from '@/types'
import { uid } from '@/utils/format'
import { couponProblem } from '@/utils/pricing'
import { logActivity } from './shared'

export type CouponInput = Omit<Coupon, 'id' | 'usedCount'>

export const couponService = {
  /** Checks eligibility for the given cart value. */
  async validate(code: string, subtotal: number): Promise<Result<Coupon>> {
    const coupon = repository.snapshot('coupons').find((c) => c.code === code.trim().toUpperCase())
    const problem = couponProblem(coupon, subtotal)
    return problem ? { ok: false, error: problem } : { ok: true, data: coupon! }
  },

  save: (input: CouponInput, actor: string, id?: ID) =>
    mutate((tx) => {
      const list = tx.get('coupons')
      const code = input.code.trim().toUpperCase()
      if (!/^[A-Z0-9_-]{3,20}$/.test(code)) fail('Use 3–20 letters or numbers for the code.')
      if (list.some((c) => c.id !== id && c.code === code)) fail(`Coupon ${code} already exists.`)
      if (input.type === 'percent' && !(input.value > 0 && input.value <= 90)) fail('Percentage must be between 1 and 90.')
      if (input.type === 'fixed' && !(input.value > 0)) fail('Enter a discount amount.')
      if (input.expiryDate < input.startDate) fail('Expiry date must be on or after the start date.')
      const data = { ...input, code, value: input.type === 'freeShipping' ? 0 : input.value }
      if (id) Object.assign(findOrFail(list, id, 'Coupon'), data)
      else list.unshift({ ...data, id: uid('cpn'), usedCount: 0 })
      logActivity(tx, actor, `Saved coupon ${code}`)
    }),

  remove: (id: ID, actor: string) =>
    mutate((tx) => {
      const coupon = findOrFail(tx.get('coupons'), id, 'Coupon')
      tx.set('coupons', tx.get('coupons').filter((c) => c.id !== id))
      tx.get('carts').forEach((c) => {
        if (c.couponCode === coupon.code) c.couponCode = null
      })
      logActivity(tx, actor, `Deleted coupon ${coupon.code}`)
    }),
}
