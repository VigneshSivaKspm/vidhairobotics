/** Cancellation, return and refund requests. All refunds are simulated. */
import { ORDER_FLOW, RETURN_WINDOW_DAYS } from '@/constants'
import { fail, findOrFail, mutate } from '@/repositories'
import type { ID, Order, ReturnRequest } from '@/types'
import { applyStock } from './inventoryService'
import { cancelOrderTx } from './orderService'
import { logActivity, nextCode, nextTxnId, notify } from './shared'

export function canCancel(order: Order) {
  const i = ORDER_FLOW.indexOf(order.status)
  return i >= 0 && i < ORDER_FLOW.indexOf('Shipped')
}

export function canReturn(order: Order) {
  if (order.status !== 'Delivered') return false
  const delivered = order.timeline.findLast((t) => t.status === 'Delivered')?.at ?? order.createdAt
  return Date.now() - Date.parse(delivered) <= RETURN_WINDOW_DAYS * 86_400_000
}

export const returnService = {
  create: (customerId: ID, orderId: ID, type: 'cancellation' | 'return', reason: string, details: string) =>
    mutate((tx) => {
      const order = findOrFail(tx.get('orders'), orderId, 'Order')
      if (order.customerId !== customerId) fail('Order was not found.')
      if (type === 'cancellation' && !canCancel(order)) fail('This order can no longer be cancelled.')
      if (type === 'return' && !canReturn(order)) fail(`Returns are accepted within ${RETURN_WINDOW_DAYS} days of delivery.`)
      const returns = tx.get('returns')
      if (returns.some((r) => r.orderId === orderId && r.status === 'Pending')) fail('A request for this order is already being reviewed.')
      if (!reason) fail('Select a reason.')
      const id = nextCode('RR', returns.map((r) => r.id), 2001)
      returns.unshift({
        id, type, orderId, customerId, customerName: order.customer.name,
        items: order.items.map((l) => ({ productId: l.productId, variationId: l.variationId, name: l.name, quantity: l.quantity })),
        reason, details, status: 'Pending', adminRemarks: '', refundAmount: order.pricing.total,
        refundStatus: 'Pending', restocked: false, createdAt: new Date().toISOString(), resolvedAt: null,
      })
      notify(tx, 'return', `${type === 'return' ? 'Return' : 'Cancellation'} requested`, `${order.customer.name} for ${orderId}`, '/admin/refunds')
      return id
    }),

  decide: (id: ID, input: { approve: boolean; remarks: string; refundAmount: number; restock: boolean }, actor: string) =>
    mutate((tx) => {
      const request: ReturnRequest = findOrFail(tx.get('returns'), id, 'Request')
      if (request.status !== 'Pending') fail('This request has already been decided.')
      const order = findOrFail(tx.get('orders'), request.orderId, 'Order')
      if (input.approve && (input.refundAmount < 0 || input.refundAmount > order.pricing.total)) fail('Refund amount must be between zero and the order total.')
      request.status = input.approve ? 'Approved' : 'Rejected'
      request.adminRemarks = input.remarks
      request.resolvedAt = new Date().toISOString()

      if (!input.approve) {
        request.refundStatus = 'Not Applicable'
      } else {
        const prepaid = order.paymentStatus === 'Paid'
        request.refundAmount = input.refundAmount
        request.refundStatus = prepaid && input.refundAmount > 0 ? 'Pending' : 'Not Applicable'
        request.restocked = input.restock
        if (request.type === 'cancellation') {
          cancelOrderTx(tx, order, { actor, note: `Cancellation approved. ${input.remarks}`.trim(), restock: input.restock, raiseRefund: false })
        } else {
          if (order.status !== 'Delivered') fail('Only delivered orders can be returned.')
          order.status = 'Returned'
          order.timeline.push({ status: 'Returned', at: request.resolvedAt, note: `Return approved. ${input.remarks}`.trim(), by: actor })
          if (input.restock && !order.stockRestored) {
            for (const item of order.items) {
              const product = tx.get('products').find((p) => p.id === item.productId)
              if (product) applyStock(tx, { productId: item.productId, variationId: item.variationId, delta: item.quantity, type: 'return-restock', reference: order.id, actor })
            }
            order.stockRestored = true
          }
        }
      }
      logActivity(tx, actor, `${request.status} ${request.type} request ${id}`)
    }),

  completeRefund: (id: ID, actor: string) =>
    mutate((tx) => {
      const request = findOrFail(tx.get('returns'), id, 'Request')
      if (request.status !== 'Approved' || request.refundStatus !== 'Pending') fail('There is no pending refund on this request.')
      const order = findOrFail(tx.get('orders'), request.orderId, 'Order')
      request.refundStatus = 'Completed'
      order.paymentStatus = request.refundAmount >= order.pricing.total ? 'Refunded' : 'Partially Refunded'
      const payments = tx.get('payments')
      payments.unshift({
        id: nextTxnId(payments), orderId: order.id, customerId: order.customerId, customerName: order.customer.name, method: order.paymentMethod,
        amount: request.refundAmount, type: 'refund', status: 'Refunded', note: `Simulated refund for ${request.id}.`, createdAt: new Date().toISOString(),
      })
      logActivity(tx, actor, `Completed simulated refund for ${id}`)
    }),
}
