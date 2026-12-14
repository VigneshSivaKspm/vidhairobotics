/** All dashboard and report figures are derived here from the shared demo database. */
import type { Category, Customer, Order, Product } from '@/types'
import { toDateInput } from './format'

export type RangeKey = 'today' | '7d' | '30d' | 'month' | 'year' | 'custom'

export const RANGE_OPTIONS: { value: RangeKey; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'custom', label: 'Custom Date Range' },
]

export interface Range {
  from: Date
  to: Date
}

export function resolveRange(key: RangeKey, customFrom: string, customTo: string, now = new Date()): Range {
  const day = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const end = new Date(day(now).getTime() + 86_400_000 - 1)
  const back = (n: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - n)
  if (key === 'today') return { from: day(now), to: end }
  if (key === '7d') return { from: back(6), to: end }
  if (key === '30d') return { from: back(29), to: end }
  if (key === 'month') return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: end }
  if (key === 'year') return { from: new Date(now.getFullYear(), 0, 1), to: end }
  const from = customFrom ? new Date(`${customFrom}T00:00:00`) : back(89)
  const to = customTo ? new Date(`${customTo}T23:59:59.999`) : end
  return from <= to ? { from, to } : { from: to, to: from }
}

export const within = (iso: string, { from, to }: Range) => {
  const t = Date.parse(iso)
  return t >= from.getTime() && t <= to.getTime()
}

/** Revenue counts orders that were not cancelled or returned, less partial refunds. */
export const countsAsSale = (o: Order) => o.status !== 'Cancelled' && o.status !== 'Returned'
export const revenue = (orders: Order[]) => orders.filter(countsAsSale).reduce((s, o) => s + o.pricing.total, 0)

export interface Bucket {
  label: string
  revenue: number
  orders: number
  units: number
  customers: number
}

/** Daily buckets for short ranges, weekly or monthly for longer ones. */
export function timeSeries(orders: Order[], customers: Customer[], range: Range): Bucket[] {
  const days = Math.ceil((range.to.getTime() - range.from.getTime()) / 86_400_000)
  const unit = days <= 1 ? 'hour' : days <= 31 ? 'day' : days <= 120 ? 'week' : 'month'
  const start = (d: Date) => {
    if (unit === 'hour') return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(d.getHours() / 3) * 3)
    if (unit === 'month') return new Date(d.getFullYear(), d.getMonth(), 1)
    if (unit === 'week') return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7))
    return new Date(d.getFullYear(), d.getMonth(), d.getDate())
  }
  const step = (d: Date) => {
    if (unit === 'hour') return new Date(d.getTime() + 3 * 3_600_000)
    if (unit === 'month') return new Date(d.getFullYear(), d.getMonth() + 1, 1)
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (unit === 'week' ? 7 : 1))
  }
  const label = (d: Date) =>
    unit === 'hour'
      ? d.toLocaleTimeString('en-IN', { hour: 'numeric' })
      : d.toLocaleDateString('en-IN', unit === 'month' ? { month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' })

  const map = new Map<number, Bucket>()
  for (let d = start(range.from), n = 0; d <= range.to && n < 400; d = step(d), n++) {
    map.set(d.getTime(), { label: label(d), revenue: 0, orders: 0, units: 0, customers: 0 })
  }
  for (const o of orders) {
    if (!within(o.createdAt, range)) continue
    const b = map.get(start(new Date(o.createdAt)).getTime())
    if (!b) continue
    b.orders++
    if (countsAsSale(o)) {
      b.revenue += o.pricing.total
      b.units += o.items.reduce((s, i) => s + i.quantity, 0)
    }
  }
  for (const c of customers) {
    if (!within(c.registeredAt, range)) continue
    const b = map.get(start(new Date(c.registeredAt)).getTime())
    if (b) b.customers++
  }
  return [...map.values()]
}

export function tally<T>(rows: T[], key: (r: T) => string, value: (r: T) => number = () => 1) {
  const map = new Map<string, number>()
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + value(r))
  return [...map.entries()].map(([name, v]) => ({ name, value: v })).sort((a, b) => b.value - a.value)
}

export interface ProductSales {
  id: string
  name: string
  categoryId: string
  units: number
  revenue: number
}

export function productSales(orders: Order[]): ProductSales[] {
  const map = new Map<string, ProductSales>()
  for (const o of orders.filter(countsAsSale)) {
    for (const i of o.items) {
      const row = map.get(i.productId) ?? { id: i.productId, name: i.name, categoryId: i.categoryId, units: 0, revenue: 0 }
      row.units += i.quantity
      row.revenue += i.quantity * i.unitPrice
      map.set(i.productId, row)
    }
  }
  return [...map.values()].sort((a, b) => b.units - a.units || b.revenue - a.revenue)
}

export const categorySales = (orders: Order[], categories: Category[]) =>
  tally(productSales(orders), (p) => categories.find((c) => c.id === p.categoryId)?.name ?? 'Removed', (p) => p.revenue)

export const stockState = (p: Product) => (p.stock === 0 ? 'Out of stock' : p.stock <= p.lowStockThreshold ? 'Low stock' : 'In stock')

export const defaultCustomRange = () => ({ from: toDateInput(new Date(Date.now() - 89 * 86_400_000)), to: toDateInput(new Date()) })
