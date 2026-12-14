import { fail, findOrFail, mutate, type Transaction } from '@/repositories'
import type { ID, Review } from '@/types'
import { uid } from '@/utils/format'
import { logActivity, notify } from './shared'

/** Product ratings are always derived from approved reviews only. */
function recompute(tx: Transaction, productId: ID) {
  const product = tx.get('products').find((p) => p.id === productId)
  if (!product) return
  const approved = tx.get('reviews').filter((r) => r.productId === productId && r.status === 'Approved')
  product.reviewCount = approved.length
  product.rating = approved.length ? Math.round((approved.reduce((s, r) => s + r.rating, 0) / approved.length) * 10) / 10 : 0
}

export const reviewService = {
  submit: (input: { productId: ID; customerId: ID; customerName: string; rating: number; title: string; comment: string }) =>
    mutate((tx) => {
      const product = findOrFail(tx.get('products'), input.productId, 'Product')
      const reviews = tx.get('reviews')
      if (reviews.some((r) => r.productId === input.productId && r.customerId === input.customerId && r.status !== 'Rejected')) {
        fail('You have already reviewed this product.')
      }
      if (input.rating < 1 || input.rating > 5) fail('Choose a rating from 1 to 5 stars.')
      reviews.unshift({ ...input, id: uid('rev'), status: 'Pending', createdAt: new Date().toISOString() })
      notify(tx, 'review', 'Review awaiting approval', `${input.customerName} on ${product.name}`, '/admin/reviews')
    }),

  moderate: (id: ID, status: Review['status'], actor: string) =>
    mutate((tx) => {
      const review = findOrFail(tx.get('reviews'), id, 'Review')
      review.status = status
      recompute(tx, review.productId)
      logActivity(tx, actor, `Marked a review ${status.toLowerCase()}`)
    }),

  remove: (id: ID, actor: string) =>
    mutate((tx) => {
      const review = findOrFail(tx.get('reviews'), id, 'Review')
      tx.set('reviews', tx.get('reviews').filter((r) => r.id !== id))
      recompute(tx, review.productId)
      logActivity(tx, actor, 'Removed a review')
    }),
}
