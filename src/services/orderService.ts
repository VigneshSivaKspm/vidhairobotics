import { ORDER_FLOW, PAYMENT_LABELS } from '@/constants'
import { dryRun, fail, findOrFail, mutate, type Transaction } from '@/repositories'
import type { Address, DeliveryMethod, ID, Order, OrderItem, OrderStatus, PaymentMethod, PaymentStatus, Settings } from '@/types'
import { uid } from '@/utils/format'
import { computePricing, couponProblem, unitOriginal, unitPrice } from '@/utils/pricing'
import { applyStock } from './inventoryService'
import { logActivity, nextCode, nextTxnId, notify } from './shared'

export interface PlaceOrderInput {
  customerId: ID
  contact: { name: string; email: string; phone: string }
  address: Address
  saveAddress: boolean
  delivery: DeliveryMethod
  paymentMethod: PaymentMethod
}

export function paymentMethodEnabled(settings: Settings, method: PaymentMethod) {
  const p = settings.payment
  return method === 'cod' ? p.codEnabled : p.onlineEnabled && p[method]
}

export const deliversTo = (settings: Settings, state: string) =>
  settings.shipping.regions.length === 0 || settings.shipping.regions.includes(state)

/** Turns a customer's cart into priced lines, re-reading current prices and stock. */
function quote(tx: Transaction, input: PlaceOrderInput) {
  const settings = tx.get('settings')
  const customer = findOrFail(tx.get('customers'), input.customerId, 'Customer')
  if (!customer.active) fail('This account is deactivated. Please contact support.')
  const cart = tx.get('carts').find((c) => c.ownerId === input.customerId)
  if (!cart?.items.length) fail('Your cart is empty.')
  if (!paymentMethodEnabled(settings, input.paymentMethod)) fail(`${PAYMENT_LABELS[input.paymentMethod]} is not available right now.`)
  if (input.delivery === 'express' && !settings.shipping.expressEnabled) fail('Express delivery is not available right now.')
  if (!deliversTo(settings, input.address.state)) fail(`We do not currently deliver to ${input.address.state}.`)

  const products = tx.get('products')
  const items: OrderItem[] = cart!.items.map((line) => {
    const product = products.find((p) => p.id === line.productId)
    if (!product?.active) fail('A product in your cart is no longer available. Please review your cart.')
    const variation = product!.variations.find((v) => v.id === line.variationId)
    const stock = product!.variations.length ? (variation?.stock ?? 0) : product!.stock
    if (line.quantity > stock) fail(`Insufficient stock: only ${stock} unit(s) of ${product!.name} are available.`)
    return {
      productId: product!.id, variationId: variation?.id ?? null, name: product!.name, variationName: variation?.name ?? '',
      sku: variation?.sku ?? product!.sku, slug: product!.slug, image: product!.images[0] ?? '', categoryId: product!.categoryId,
      unitPrice: unitPrice(product!, variation), originalPrice: unitOriginal(product!, variation), quantity: line.quantity, taxPercent: product!.taxPercent,
    }
  })

  const subtotal = items.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  const coupon = cart!.couponCode ? tx.get('coupons').find((c) => c.code === cart!.couponCode) : null
  if (cart!.couponCode) {
    const problem = couponProblem(coupon ?? undefined, subtotal)
    if (problem) fail(`${problem} Remove the coupon to continue.`)
  }
  const pricing = computePricing(items, settings, coupon ?? null, input.delivery)
  return { settings, customer, items, coupon, pricing }
}

function restock(tx: Transaction, order: Order, type: 'cancel-restock' | 'return-restock', actor: string) {
  if (order.stockRestored) return
  const products = tx.get('products')
  for (const item of order.items) {
    const product = products.find((p) => p.id === item.productId)
    if (!product || (product.variations.length && !product.variations.some((v) => v.id === item.variationId))) continue
    applyStock(tx, { productId: item.productId, variationId: item.variationId, delta: item.quantity, type, reference: order.id, actor })
  }
  order.stockRestored = true
}

/** Cancels an order once: restocks (optionally), releases the coupon and settles payment records. */
export function cancelOrderTx(tx: Transaction, order: Order, opts: { actor: string; note: string; restock: boolean; raiseRefund: boolean }) {
  if (['Delivered', 'Cancelled', 'Returned'].includes(order.status)) fail(`A ${order.status.toLowerCase()} order cannot be cancelled.`)
  order.status = 'Cancelled'
  order.timeline.push({ status: 'Cancelled', at: new Date().toISOString(), note: opts.note, by: opts.actor })
  if (opts.restock) restock(tx, order, 'cancel-restock', opts.actor)
  if (order.couponCode) {
    const coupon = tx.get('coupons').find((c) => c.code === order.couponCode)
    if (coupon && coupon.usedCount > 0) coupon.usedCount--
  }
  if (order.paymentStatus === 'Pending') {
    order.paymentStatus = 'Failed'
    tx.get('payments').forEach((p) => {
      if (p.orderId === order.id && p.status === 'Pending') Object.assign(p, { status: 'Failed', note: 'Voided — order cancelled.' })
    })
  } else if (order.paymentStatus === 'Paid' && opts.raiseRefund) {
    const returns = tx.get('returns')
    returns.unshift({
      id: nextCode('RR', returns.map((r) => r.id), 2001), type: 'refund', orderId: order.id, customerId: order.customerId, customerName: order.customer.name,
      items: order.items.map((l) => ({ productId: l.productId, variationId: l.variationId, name: l.name, quantity: l.quantity })),
      reason: 'Order cancelled', details: opts.note, status: 'Approved', adminRemarks: 'Raised automatically on cancellation.',
      refundAmount: order.pricing.total, refundStatus: 'Pending', restocked: opts.restock, createdAt: new Date().toISOString(), resolvedAt: new Date().toISOString(),
    })
  }
}

export const orderService = {
  /** Validates the cart without changing anything, so problems surface before payment. */
  validate: (input: PlaceOrderInput) => dryRun((tx) => quote(tx, input).pricing),

  place: (input: PlaceOrderInput) =>
    mutate((tx) => {
      const { settings, customer, items, coupon, pricing } = quote(tx, input)
      const orders = tx.get('orders')
      const now = new Date().toISOString()
      const id = nextCode(settings.store.orderPrefix, orders.map((o) => o.id), 10001)
      const paid = input.paymentMethod !== 'cod'

      const address = { ...input.address, id: input.address.id || uid('addr') }
      if (input.saveAddress && !customer.addresses.some((a) => a.id === address.id)) {
        customer.addresses.push({ ...address, isDefault: customer.addresses.length === 0 })
      }

      const order: Order = {
        id, customerId: customer.id, customer: input.contact, billingAddress: address, shippingAddress: address, items, pricing,
        couponCode: coupon?.code ?? null, deliveryMethod: input.delivery, paymentMethod: input.paymentMethod,
        paymentStatus: paid ? 'Paid' : 'Pending', status: 'Order Placed',
        timeline: [{ status: 'Order Placed', at: now, note: 'Order received.', by: input.contact.name }],
        adminNotes: [], shippingReference: '', trackingNumber: '',
        invoiceNumber: nextCode(`${settings.store.invoicePrefix}-${new Date().getFullYear()}`, orders.map((o) => o.invoiceNumber), 1),
        stockRestored: false, createdAt: now,
      }
      for (const item of items) {
        applyStock(tx, { productId: item.productId, variationId: item.variationId, delta: -item.quantity, type: 'sale', reference: id, actor: input.contact.name })
      }
      orders.unshift(order)

      const payments = tx.get('payments')
      payments.unshift({
        id: nextTxnId(payments), orderId: id, customerId: customer.id,
        customerName: input.contact.name, method: input.paymentMethod, amount: pricing.total, type: 'payment', status: paid ? 'Success' : 'Pending',
        note: paid ? 'Simulated online payment.' : 'Cash on delivery.', createdAt: now,
      })

      customer.orderCount++
      if (coupon) coupon.usedCount++
      const cart = tx.get('carts').find((c) => c.ownerId === customer.id)!
      cart.items = []
      cart.couponCode = null
      notify(tx, 'order', 'New order received', `${id} from ${input.contact.name}`, `/admin/orders/${id}`)
      logActivity(tx, input.contact.name, `Placed order ${id}`)
      return id
    }),

  /** Logs a simulated gateway failure. No order is created and no stock moves. */
  recordFailedPayment: (customerId: ID, customerName: string, method: PaymentMethod, amount: number) =>
    mutate((tx) => {
      const payments = tx.get('payments')
      payments.unshift({
        id: nextTxnId(payments), orderId: null, customerId, customerName,
        method, amount, type: 'payment', status: 'Failed', note: 'Simulated failure at checkout.', createdAt: new Date().toISOString(),
      })
    }),

  setStatus: (orderId: ID, status: OrderStatus, note: string, actor: string) =>
    mutate((tx) => {
      const order = findOrFail(tx.get('orders'), orderId, 'Order')
      if (status === 'Cancelled') {
        cancelOrderTx(tx, order, { actor, note: note || 'Cancelled by store.', restock: true, raiseRefund: true })
      } else {
        const from = ORDER_FLOW.indexOf(order.status)
        const to = ORDER_FLOW.indexOf(status)
        if (from < 0 || to <= from) fail(`An order cannot move from “${order.status}” to “${status}”.`)
        order.status = status
        order.timeline.push({ status, at: new Date().toISOString(), note, by: actor })
        if (status === 'Delivered' && order.paymentMethod === 'cod' && order.paymentStatus === 'Pending') {
          order.paymentStatus = 'Paid'
          tx.get('payments').forEach((p) => {
            if (p.orderId === order.id && p.status === 'Pending') Object.assign(p, { status: 'Success', note: 'Cash collected on delivery.' })
          })
        }
      }
      logActivity(tx, actor, `Order ${orderId} → ${status}`)
    }),

  setPaymentStatus: (orderId: ID, status: PaymentStatus, actor: string) =>
    mutate((tx) => {
      const order = findOrFail(tx.get('orders'), orderId, 'Order')
      order.paymentStatus = status
      const record = tx.get('payments').find((p) => p.orderId === orderId && p.type === 'payment')
      if (record) record.status = status === 'Paid' || status === 'Partially Refunded' ? 'Success' : status
      logActivity(tx, actor, `Order ${orderId} payment marked ${status}`)
    }),

  setTracking: (orderId: ID, shippingReference: string, trackingNumber: string, actor: string) =>
    mutate((tx) => {
      Object.assign(findOrFail(tx.get('orders'), orderId, 'Order'), { shippingReference, trackingNumber })
      logActivity(tx, actor, `Updated tracking for ${orderId}`)
    }),

  addNote: (orderId: ID, text: string, actor: string) =>
    mutate((tx) => {
      if (!text.trim()) fail('Write a note first.')
      findOrFail(tx.get('orders'), orderId, 'Order').adminNotes.unshift({ text: text.trim(), at: new Date().toISOString(), by: actor })
    }),
}

