import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_ADMIN, DEMO_CUSTOMER } from '@/constants'
import { getDatabase, replaceDatabase, validateDatabase } from '@/data/database'
import { createSeedDatabase } from '@/data/seed'
import { sessionRepository } from '@/repositories/session'
import { authService } from '@/services/authService'
import { cartService } from '@/services/cartService'
import { categoryService } from '@/services/categoryService'
import { couponService } from '@/services/couponService'
import { demoDataService } from '@/services/demoDataService'
import { inventoryService } from '@/services/inventoryService'
import { orderService, type PlaceOrderInput } from '@/services/orderService'
import { productService } from '@/services/productService'
import { returnService } from '@/services/returnService'
import { reviewService } from '@/services/reviewService'
import { supportService } from '@/services/supportService'
import type { Database, Product } from '@/types'
import { toCsv } from '@/utils/csv'

const db = () => getDatabase()
const CUSTOMER = 'cus001'
const ADMIN = 'Test Admin'

beforeEach(() => {
  localStorage.clear()
  sessionStorage.clear()
  replaceDatabase(createSeedDatabase())
})

function omit<T extends object, K extends keyof T>(source: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...source }
  keys.forEach((k) => delete copy[k])
  return copy
}

const stocked = () => db().products.find((p) => p.active && !p.variations.length && p.stock > 8)!
const product = (id: string) => db().products.find((p) => p.id === id)!
const order = (id: string) => db().orders.find((o) => o.id === id)!

function checkout(patch: Partial<PlaceOrderInput> = {}): PlaceOrderInput {
  const customer = db().customers.find((c) => c.id === CUSTOMER)!
  return {
    customerId: CUSTOMER,
    contact: { name: customer.name, email: customer.email, phone: customer.phone },
    address: customer.addresses[0]!,
    saveAddress: false,
    delivery: 'standard',
    paymentMethod: 'upi',
    ...patch,
  }
}

async function emptyCart() {
  for (const item of db().carts.find((c) => c.ownerId === CUSTOMER)?.items ?? []) {
    await cartService.remove(CUSTOMER, item.productId, item.variationId)
  }
  await cartService.setCoupon(CUSTOMER, null)
}

async function orderFor(p: Product, quantity: number, patch: Partial<PlaceOrderInput> = {}) {
  await emptyCart()
  expect((await cartService.add(CUSTOMER, p.id, null, quantity)).ok).toBe(true)
  const result = await orderService.place(checkout(patch))
  if (!result.ok) throw new Error(result.error)
  return result.data
}

describe('sample data', () => {
  it('meets the required volumes', () => {
    const d = db()
    expect(d.products.length).toBeGreaterThanOrEqual(36)
    expect(d.categories.length).toBeGreaterThanOrEqual(12)
    expect(d.brands.length).toBeGreaterThanOrEqual(6)
    expect(d.customers.length).toBeGreaterThanOrEqual(50)
    expect(d.orders.length).toBeGreaterThanOrEqual(100)
    expect(d.payments.length).toBeGreaterThanOrEqual(100)
    expect(d.reviews.length).toBeGreaterThanOrEqual(60)
    expect(d.coupons.length).toBeGreaterThanOrEqual(10)
    expect(d.banners.filter((b) => b.placement === 'promo').length).toBeGreaterThanOrEqual(6)
    expect(d.enquiries.length).toBeGreaterThanOrEqual(20)
    expect(d.tickets.length).toBeGreaterThanOrEqual(15)
    expect(d.returns.length).toBeGreaterThanOrEqual(10)
    expect(d.faqs.length).toBeGreaterThanOrEqual(15)
    expect(d.adminUsers.length).toBeGreaterThanOrEqual(4)
  })

  it('is internally consistent', () => {
    const d = db()
    const unique = (list: string[]) => expect(new Set(list).size).toBe(list.length)
    unique(d.products.map((p) => p.id))
    unique(d.products.map((p) => p.slug))
    unique(d.products.flatMap((p) => [p.sku, ...p.variations.map((v) => v.sku)]))
    unique(d.orders.map((o) => o.id))
    unique(d.payments.map((p) => p.id))
    unique(d.customers.map((c) => c.email))
    for (const p of d.products) {
      if (p.variations.length) expect(p.stock).toBe(p.variations.reduce((s, v) => s + v.stock, 0))
      expect(d.categories.some((c) => c.id === p.categoryId)).toBe(true)
      expect(d.brands.some((b) => b.id === p.brandId)).toBe(true)
    }
    for (const o of d.orders) {
      expect(d.customers.some((c) => c.id === o.customerId)).toBe(true)
      expect(o.items.every((i) => d.products.some((p) => p.id === i.productId))).toBe(true)
      const { subtotal, discount, shipping, tax, taxInclusive, total } = o.pricing
      expect(subtotal).toBe(o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0))
      expect(total).toBe(subtotal - discount + shipping + (taxInclusive ? 0 : tax))
    }
    for (const c of d.customers) expect(c.orderCount).toBe(d.orders.filter((o) => o.customerId === c.id).length)
    for (const p of d.payments) if (p.orderId) expect(d.orders.some((o) => o.id === p.orderId)).toBe(true)
    expect(validateDatabase(d)).toBeNull()
  })
})

describe('placing an order', () => {
  it('reduces stock, records payment, updates the customer, clears the cart and notifies', async () => {
    const p = stocked()
    const before = { stock: p.stock, orders: db().orders.length, count: db().customers.find((c) => c.id === CUSTOMER)!.orderCount }
    const id = await orderFor(p, 2)

    expect(product(p.id).stock).toBe(before.stock - 2)
    expect(db().orders.length).toBe(before.orders + 1)
    expect(order(id).paymentStatus).toBe('Paid')
    expect(db().payments[0]).toMatchObject({ orderId: id, status: 'Success', amount: order(id).pricing.total })
    expect(db().customers.find((c) => c.id === CUSTOMER)!.orderCount).toBe(before.count + 1)
    expect(db().carts.find((c) => c.ownerId === CUSTOMER)!.items).toHaveLength(0)
    expect(db().notifications[0]!.message).toContain(id)
    expect(db().inventory[0]).toMatchObject({ productId: p.id, type: 'sale', quantity: -2 })
  })

  it('blocks checkout when stock has run out, changing nothing', async () => {
    const p = stocked()
    await emptyCart()
    await cartService.add(CUSTOMER, p.id, null, 3)
    await inventoryService.adjust({ requestId: 'r1', productId: p.id, variationId: null, mode: 'adjustment', quantity: 1, note: 'count', actor: ADMIN })
    const orders = db().orders.length

    const result = await orderService.place(checkout())
    expect(result.ok).toBe(false)
    expect(!result.ok && result.error).toMatch(/insufficient stock/i)
    expect(db().orders.length).toBe(orders)
    expect(product(p.id).stock).toBe(1)
  })

  it('will not let a cart exceed available stock', async () => {
    const p = stocked()
    await emptyCart()
    expect((await cartService.add(CUSTOMER, p.id, null, p.stock + 1)).ok).toBe(false)
  })

  it('refuses a disabled payment method', async () => {
    const data = structuredClone(db())
    data.settings.payment.codEnabled = false
    replaceDatabase(data)
    await emptyCart()
    await cartService.add(CUSTOMER, stocked().id, null, 1)
    expect((await orderService.validate(checkout({ paymentMethod: 'cod' }))).ok).toBe(false)
  })

  it('validating does not write anything', async () => {
    await emptyCart()
    await cartService.add(CUSTOMER, stocked().id, null, 1)
    const before = localStorage.getItem('vidhai.db')
    expect((await orderService.validate(checkout())).ok).toBe(true)
    expect(localStorage.getItem('vidhai.db')).toBe(before)
  })

  it('marks cash on delivery as paid once delivered', async () => {
    const id = await orderFor(stocked(), 1, { paymentMethod: 'cod' })
    expect(order(id).paymentStatus).toBe('Pending')
    expect((await orderService.setStatus(id, 'Delivered', '', ADMIN)).ok).toBe(true)
    expect(order(id).paymentStatus).toBe('Paid')
  })

  it('does not allow a status to move backwards', async () => {
    const id = await orderFor(stocked(), 1)
    await orderService.setStatus(id, 'Shipped', '', ADMIN)
    expect((await orderService.setStatus(id, 'Confirmed', '', ADMIN)).ok).toBe(false)
  })
})

describe('coupons', () => {
  it('checks minimum value, expiry and unknown codes', async () => {
    expect((await couponService.validate('vidhai10', 2000)).ok).toBe(true)
    expect((await couponService.validate('FARM500', 4000)).ok).toBe(false)
    expect((await couponService.validate('FARM500', 6000)).ok).toBe(true)
    expect((await couponService.validate('MONSOON15', 50000)).ok).toBe(false)
    expect((await couponService.validate('NOPE', 50000)).ok).toBe(false)
  })

  it('applies the discount to the order and counts the use', async () => {
    const p = stocked()
    const used = db().coupons.find((c) => c.code === 'VIDHAI10')!.usedCount
    await emptyCart()
    await cartService.add(CUSTOMER, p.id, null, 1)
    await cartService.setCoupon(CUSTOMER, 'VIDHAI10')
    const result = await orderService.place(checkout())
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(order(result.data).pricing.discount).toBeGreaterThan(0)
    expect(db().coupons.find((c) => c.code === 'VIDHAI10')!.usedCount).toBe(used + 1)
  })

  it('rejects duplicate codes', async () => {
    const copy = omit(db().coupons[0]!, 'id', 'usedCount')
    expect((await couponService.save(copy, ADMIN)).ok).toBe(false)
  })
})

describe('cancellations, returns and refunds', () => {
  it('restocks once on cancellation and raises a refund for a prepaid order', async () => {
    const p = stocked()
    const stock = p.stock
    const id = await orderFor(p, 2)
    expect((await orderService.setStatus(id, 'Cancelled', 'test', ADMIN)).ok).toBe(true)
    expect(product(p.id).stock).toBe(stock)
    expect((await orderService.setStatus(id, 'Cancelled', 'again', ADMIN)).ok).toBe(false)
    expect(product(p.id).stock).toBe(stock)
    expect(db().returns.find((r) => r.orderId === id)).toMatchObject({ type: 'refund', refundStatus: 'Pending' })
  })

  it('takes a return through approval to a completed refund', async () => {
    const p = stocked()
    const stock = p.stock
    const id = await orderFor(p, 1)
    await orderService.setStatus(id, 'Delivered', '', ADMIN)

    const request = await returnService.create(CUSTOMER, id, 'return', 'Damaged', '')
    expect(request.ok).toBe(true)
    if (!request.ok) return
    expect((await returnService.create(CUSTOMER, id, 'return', 'Damaged', '')).ok).toBe(false)

    const decision = { approve: true, remarks: 'ok', refundAmount: order(id).pricing.total, restock: true }
    expect((await returnService.decide(request.data, decision, ADMIN)).ok).toBe(true)
    expect((await returnService.decide(request.data, decision, ADMIN)).ok).toBe(false)
    expect(order(id).status).toBe('Returned')
    expect(product(p.id).stock).toBe(stock)

    expect((await returnService.completeRefund(request.data, ADMIN)).ok).toBe(true)
    expect(order(id).paymentStatus).toBe('Refunded')
    expect((await returnService.completeRefund(request.data, ADMIN)).ok).toBe(false)
  })

  it('does not let another customer raise a request', async () => {
    const id = await orderFor(stocked(), 1)
    expect((await returnService.create('cus002', id, 'cancellation', 'Changed mind', '')).ok).toBe(false)
  })
})

describe('inventory and catalogue', () => {
  it('applies an adjustment only once and never goes negative', async () => {
    const p = stocked()
    const input = { requestId: 'same', productId: p.id, variationId: null, mode: 'stock-in', quantity: 5, note: 'n', actor: ADMIN } as const
    expect((await inventoryService.adjust(input)).ok).toBe(true)
    expect((await inventoryService.adjust(input)).ok).toBe(false)
    expect(product(p.id).stock).toBe(p.stock + 5)
    expect((await inventoryService.adjust({ ...input, requestId: 'x', mode: 'stock-out', quantity: 10_000 })).ok).toBe(false)
    expect(product(p.id).stock).toBe(p.stock + 5)
  })

  it('rejects duplicate SKUs and invalid prices', async () => {
    const [a, b] = db().products
    const input = omit(a!, 'id', 'rating', 'reviewCount', 'createdAt', 'updatedAt')
    expect((await productService.save({ ...input, sku: b!.sku }, ADMIN, a!.id)).ok).toBe(false)
    expect((await productService.save({ ...input, price: -1 }, ADMIN, a!.id)).ok).toBe(false)
    expect((await productService.save(input, ADMIN, a!.id)).ok).toBe(true)
  })

  it('removes a deleted product from carts', async () => {
    const p = stocked()
    await emptyCart()
    await cartService.add(CUSTOMER, p.id, null, 1)
    await productService.remove([p.id], ADMIN)
    expect(db().carts.find((c) => c.ownerId === CUSTOMER)!.items).toHaveLength(0)
  })

  it('will not orphan products when a category is deleted', async () => {
    const used = db().products[0]!.categoryId
    expect((await categoryService.remove(used, ADMIN)).ok).toBe(false)
    const target = db().categories.find((c) => c.id !== used)!.id
    expect((await categoryService.remove(used, ADMIN, target)).ok).toBe(true)
    expect(db().products.some((p) => p.categoryId === used)).toBe(false)
  })
})

describe('reviews and enquiries', () => {
  it('only counts approved reviews in the rating', async () => {
    const pending = db().reviews.find((r) => r.status === 'Pending')!
    const before = product(pending.productId).reviewCount
    await reviewService.moderate(pending.id, 'Approved', ADMIN)
    expect(product(pending.productId).reviewCount).toBe(before + 1)
    await reviewService.moderate(pending.id, 'Rejected', ADMIN)
    expect(product(pending.productId).reviewCount).toBe(before)
  })

  it('saves an enquiry for the admin', async () => {
    const before = db().enquiries.length
    const result = await supportService.submitEnquiry({ name: 'Test Farmer', email: 't@example.com', phone: '9876543210', subject: 'Product enquiry', message: 'A question about pumps.' })
    expect(result.ok).toBe(true)
    expect(db().enquiries.length).toBe(before + 1)
  })
})

describe('demo authentication', () => {
  it('signs in the demo accounts and rejects wrong passwords', async () => {
    expect((await authService.loginCustomer(DEMO_CUSTOMER.email, 'wrong', false)).ok).toBe(false)
    expect((await authService.loginCustomer(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, false)).ok).toBe(true)
    expect(sessionRepository.get('customer')).toBe(CUSTOMER)
    expect(sessionRepository.get('admin')).toBeNull()
    expect((await authService.loginAdmin(DEMO_ADMIN.email, DEMO_ADMIN.password, false)).ok).toBe(true)
  })

  it('does not accept a customer account on the admin login', async () => {
    expect((await authService.loginAdmin(DEMO_CUSTOMER.email, DEMO_CUSTOMER.password, false)).ok).toBe(false)
  })

  it('rejects a duplicate registration', async () => {
    expect((await authService.registerCustomer({ name: 'A', email: DEMO_CUSTOMER.email, phone: '9876543210', password: 'Abcd@1234' })).ok).toBe(false)
  })
})

describe('import, export and storage', () => {
  it('round-trips an export', async () => {
    const text = demoDataService.exportJson()
    await demoDataService.clearTransactions()
    expect(db().orders).toHaveLength(0)
    expect((await demoDataService.importJson(text)).ok).toBe(true)
    expect(db().orders.length).toBeGreaterThanOrEqual(100)
  })

  it('rejects bad imports without touching the data', async () => {
    const before = localStorage.getItem('vidhai.db')
    const wrap = (data: unknown) => JSON.stringify({ app: 'vidhai-robotics-demo', version: 1, data })
    const broken = structuredClone(db()) as Database
    delete (broken.products[0] as Partial<Product>).price
    for (const text of ['not json', '{}', wrap({}), wrap(broken)]) {
      expect((await demoDataService.importJson(text)).ok).toBe(false)
    }
    expect(localStorage.getItem('vidhai.db')).toBe(before)
  })

  it('recovers from corrupted storage and keeps a backup', async () => {
    localStorage.setItem('vidhai.db', '{broken')
    vi.resetModules()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const fresh = await import('@/data/database')
    expect(fresh.getDatabase().products.length).toBeGreaterThanOrEqual(36)
    expect(fresh.health.recovered).toBe(true)
    expect(localStorage.getItem('vidhai.db.corrupt-backup')).toBe('{broken')
    warn.mockRestore()
  })
})

describe('CSV export', () => {
  it('quotes separators and neutralises spreadsheet formulas', () => {
    expect(toCsv(['a'], [['x,y'], ['=1+1'], [-5]])).toBe('a\r\n"x,y"\r\n\'=1+1\r\n-5')
  })
})
