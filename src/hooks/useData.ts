import { useMemo, useSyncExternalStore } from 'react'
import { GUEST_ID } from '@/constants'
import { repository } from '@/repositories'
import { sessionRepository, type SessionKind } from '@/repositories/session'
import { availableStock } from '@/services/inventoryService'
import type { CartItem, Database, Product, Variation } from '@/types'
import { computePricing, couponProblem, unitOriginal, unitPrice } from '@/utils/pricing'

/** Live view of a collection; re-renders on changes from this tab or another. */
export function useData<K extends keyof Database>(key: K): Database[K] {
  return useSyncExternalStore(repository.subscribe, () => repository.snapshot(key))
}

export const useSettings = () => useData('settings')

function useSessionId(kind: SessionKind) {
  return useSyncExternalStore(sessionRepository.subscribe, () => sessionRepository.get(kind))
}

export function useCustomer() {
  const id = useSessionId('customer')
  const customers = useData('customers')
  return useMemo(() => customers.find((c) => c.id === id && c.active) ?? null, [customers, id])
}

export function useAdmin() {
  const id = useSessionId('admin')
  const users = useData('adminUsers')
  return useMemo(() => users.find((u) => u.id === id && u.active) ?? null, [users, id])
}

export const useOwnerId = () => useCustomer()?.id ?? GUEST_ID

/** Products visible to shoppers: active, and in an active category and brand. */
export function useStoreProducts() {
  const products = useData('products')
  const categories = useData('categories')
  const brands = useData('brands')
  return useMemo(() => {
    const cats = new Set(categories.filter((c) => c.active).map((c) => c.id))
    const brs = new Set(brands.filter((b) => b.active).map((b) => b.id))
    return products.filter((p) => p.active && cats.has(p.categoryId) && brs.has(p.brandId))
  }, [products, categories, brands])
}

export function useList(key: 'wishlists' | 'compareLists' | 'recentlyViewed') {
  const owner = useOwnerId()
  const lists = useData(key)
  const products = useStoreProducts()
  return useMemo(() => {
    const ids = lists.find((l) => l.ownerId === owner)?.productIds ?? []
    return ids.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p)
  }, [lists, owner, products])
}

export interface CartLine {
  item: CartItem
  product: Product
  variation: Variation | null
  unitPrice: number
  originalPrice: number
  stock: number
}

export function useCart() {
  const owner = useOwnerId()
  const carts = useData('carts')
  const products = useStoreProducts()
  const coupons = useData('coupons')
  const settings = useSettings()

  return useMemo(() => {
    const cart = carts.find((c) => c.ownerId === owner)
    const lines: CartLine[] = (cart?.items ?? []).flatMap((item) => {
      const product = products.find((p) => p.id === item.productId)
      if (!product) return []
      const variation = product.variations.find((v) => v.id === item.variationId) ?? null
      return [{ item, product, variation, unitPrice: unitPrice(product, variation), originalPrice: unitOriginal(product, variation), stock: availableStock(product, item.variationId) }]
    })
    const priceLines = lines.map((l) => ({ unitPrice: l.unitPrice, quantity: l.item.quantity, taxPercent: l.product.taxPercent }))
    const subtotal = priceLines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
    const couponCode = cart?.couponCode ?? null
    const coupon = coupons.find((c) => c.code === couponCode)
    const couponError = couponCode ? couponProblem(coupon, subtotal) : null
    const applied = couponCode && !couponError ? coupon! : null
    return {
      owner,
      lines,
      count: lines.reduce((s, l) => s + l.item.quantity, 0),
      couponCode,
      couponError,
      coupon: applied,
      priceLines,
      pricing: computePricing(priceLines, settings, applied),
      stockProblem: lines.some((l) => l.item.quantity > l.stock),
    }
  }, [owner, carts, products, coupons, settings])
}
