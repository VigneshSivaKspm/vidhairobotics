import { fail, findOrFail, mutate, type Transaction } from '@/repositories'
import type { ID, Product } from '@/types'
import { slugify, uid } from '@/utils/format'
import { logActivity } from './shared'

export type ProductInput = Omit<Product, 'id' | 'rating' | 'reviewCount' | 'createdAt' | 'updatedAt'>

function check(tx: Transaction, input: ProductInput, selfId?: ID) {
  const others = tx.get('products').filter((p) => p.id !== selfId)
  if (!input.name.trim()) fail('Product name is required.')
  if (!input.slug) fail('A URL slug is required.')
  if (others.some((p) => p.slug === input.slug)) fail(`Another product already uses the slug “${input.slug}”.`)
  const skus = [input.sku, ...input.variations.map((v) => v.sku)].map((s) => s.trim().toLowerCase())
  if (skus.some((s) => !s)) fail('SKU is required.')
  if (new Set(skus).size !== skus.length) fail('Duplicate SKU: each variation needs its own SKU.')
  const taken = new Set(others.flatMap((p) => [p.sku, ...p.variations.map((v) => v.sku)]).map((s) => s.toLowerCase()))
  const clash = skus.find((s) => taken.has(s))
  if (clash) fail(`Duplicate SKU: “${clash.toUpperCase()}” is already in use.`)
  if (!(input.price > 0)) fail('Selling price must be greater than zero.')
  if (input.originalPrice < input.price) fail('Original price cannot be lower than the selling price.')
  if (input.variations.some((v) => input.price + v.priceDelta <= 0)) fail('A variation price adjustment makes the price zero or negative.')
  if ([input.stock, ...input.variations.map((v) => v.stock)].some((n) => !Number.isInteger(n) || n < 0)) fail('Stock must be a whole number, zero or more.')
  if (!tx.get('categories').some((c) => c.id === input.categoryId)) fail('Select a category.')
  if (!tx.get('brands').some((b) => b.id === input.brandId)) fail('Select a brand.')
}

export function cleanReferences(tx: Transaction, productId: ID) {
  for (const key of ['wishlists', 'compareLists', 'recentlyViewed'] as const) {
    tx.get(key).forEach((l) => (l.productIds = l.productIds.filter((id) => id !== productId)))
  }
  tx.get('carts').forEach((c) => (c.items = c.items.filter((i) => i.productId !== productId)))
}

export const productService = {
  save: (input: ProductInput, actor: string, id?: ID) =>
    mutate((tx) => {
      const data = { ...input, stock: input.variations.length ? input.variations.reduce((s, v) => s + v.stock, 0) : input.stock }
      check(tx, data, id)
      const products = tx.get('products')
      const now = new Date().toISOString()
      const existing = id ? findOrFail(products, id, 'Product') : null
      const productId = existing?.id ?? uid('prd')

      // Record stock differences so that inventory history stays complete.
      const lines = (p: Pick<Product, 'variations' | 'stock'>) =>
        p.variations.length ? p.variations.map((v) => [v.id, v.stock] as const) : [[null, p.stock] as const]
      const before = new Map(existing ? lines(existing) : [])
      for (const [variationId, stock] of lines(data)) {
        const delta = stock - (before.get(variationId) ?? 0)
        if (delta) {
          tx.get('inventory').unshift({ id: uid('inv'), productId, variationId, type: existing ? 'adjustment' : 'opening', quantity: delta, balanceAfter: stock, reference: 'Product form', note: '', actor, createdAt: now })
        }
      }

      if (existing) Object.assign(existing, data, { updatedAt: now })
      else products.unshift({ ...data, id: productId, rating: 0, reviewCount: 0, createdAt: now, updatedAt: now })
      logActivity(tx, actor, `${existing ? 'Updated' : 'Created'} product “${data.name}”`)
      return productId
    }),

  remove: (ids: ID[], actor: string) =>
    mutate((tx) => {
      tx.set('products', tx.get('products').filter((p) => !ids.includes(p.id)))
      tx.set('reviews', tx.get('reviews').filter((r) => !ids.includes(r.productId)))
      ids.forEach((id) => cleanReferences(tx, id))
      logActivity(tx, actor, `Deleted ${ids.length} product(s)`)
    }),

  duplicate: (id: ID, actor: string) =>
    mutate((tx) => {
      const products = tx.get('products')
      const source = findOrFail(products, id, 'Product')
      let n = 1
      while (products.some((p) => p.sku === `${source.sku}-C${n}` || p.slug === `${source.slug}-copy-${n}`)) n++
      const now = new Date().toISOString()
      const copy: Product = {
        ...structuredClone(source), id: uid('prd'), name: `${source.name} (Copy)`, slug: `${slugify(source.slug)}-copy-${n}`, sku: `${source.sku}-C${n}`,
        variations: source.variations.map((v) => ({ ...v, id: uid('var'), sku: `${v.sku}-C${n}`, stock: 0 })),
        stock: 0, rating: 0, reviewCount: 0, active: false, featured: false, bestSeller: false, createdAt: now, updatedAt: now,
      }
      products.unshift(copy)
      logActivity(tx, actor, `Duplicated product “${source.name}”`)
      return copy.id
    }),

  update: (ids: ID[], patch: Partial<Pick<Product, 'active' | 'featured' | 'bestSeller'>>, actor: string) =>
    mutate((tx) => {
      const now = new Date().toISOString()
      tx.get('products').forEach((p) => {
        if (ids.includes(p.id)) Object.assign(p, patch, { updatedAt: now })
      })
      logActivity(tx, actor, `Updated ${ids.length} product(s)`)
    }),
}
