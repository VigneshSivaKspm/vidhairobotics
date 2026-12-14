/** Simulated transactions only. No financial service is ever contacted. */
import { fail, findOrFail, mutate } from '@/repositories'
import type { ID } from '@/types'
import { logActivity } from './shared'

export const paymentService = {
  /** Settles a pending simulated payment and keeps its order in step. */
  settle: (id: ID, status: 'Success' | 'Failed', actor: string) =>
    mutate((tx) => {
      const payment = findOrFail(tx.get('payments'), id, 'Transaction')
      if (payment.status !== 'Pending') fail('Only pending transactions can be updated.')
      payment.status = status
      const order = tx.get('orders').find((o) => o.id === payment.orderId)
      if (order) order.paymentStatus = status === 'Success' ? 'Paid' : 'Failed'
      logActivity(tx, actor, `Transaction ${id} marked ${status.toLowerCase()}`)
    }),
}
