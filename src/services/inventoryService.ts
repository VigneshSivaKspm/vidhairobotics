import { fail, findOrFail, mutate, type Transaction } from '@/repositories'
import type { ID, Product, StockMovementType } from '@/types'
import { uid } from '@/utils/format'
import { logActivity, notify } from './shared'

export const availableStock = (product: Product, variationId: ID | null) =>
  product.variations.length ? (product.variations.find((v) => v.id === variationId)?.stock ?? 0) : product.stock

interface Movement {
  productId: ID
  variationId: ID | null
  delta: number
  type: StockMovementType
  reference: string
  actor: string
  note?: string
  id?: ID
}

/** The single place where stock changes. Refuses to go below zero. */
export function applyStock(tx: Transaction, m: Movement) {
  const product = findOrFail(tx.get('products'), m.productId, 'Product')
  const variation = product.variations.find((v) => v.id === m.variationId)
  if (product.variations.length && !variation) fail(`Choose a variation for ${product.name}.`)
  const before = variation ? variation.stock : product.stock
  const after = before + m.delta
  if (after < 0) fail(`Only ${before} unit(s) of ${product.name}${variation ? ` (${variation.name})` : ''} are in stock.`)

  if (variation) {
    variation.stock = after
    product.stock = product.variations.reduce((s, v) => s + v.stock, 0)
  } else product.stock = after
  product.updatedAt = new Date().toISOString()

  tx.get('inventory').unshift({
    id: m.id ?? uid('inv'), productId: product.id, variationId: variation?.id ?? null, type: m.type, quantity: m.delta,
    balanceAfter: after, reference: m.reference, note: m.note ?? '', actor: m.actor, createdAt: new Date().toISOString(),
  })

  const wasAbove = before > product.lowStockThreshold
  if (m.delta < 0 && (after === 0 || (wasAbove && after <= product.lowStockThreshold))) {
    notify(tx, 'stock', after === 0 ? 'Out of stock' : 'Low stock', `${product.name}${variation ? ` (${variation.name})` : ''}: ${after} left.`, '/admin/inventory')
  }
}

export interface AdjustInput {
  /** Created when the form opens, so a double submit cannot apply twice. */
  requestId: ID
  productId: ID
  variationId: ID | null
  mode: 'stock-in' | 'stock-out' | 'adjustment'
  /** Units to add or remove; for "adjustment" this is the new counted quantity. */
  quantity: number
  note: string
  actor: string
}

export const inventoryService = {
  adjust: (input: AdjustInput) =>
    mutate((tx) => {
      if (tx.get('inventory').some((t) => t.id === input.requestId)) fail('This adjustment has already been applied.')
      if (!Number.isInteger(input.quantity) || input.quantity < 0) fail('Enter a whole number of units, zero or more.')
      const product = findOrFail(tx.get('products'), input.productId, 'Product')
      const current = availableStock(product, input.variationId)
      const delta = input.mode === 'adjustment' ? input.quantity - current : input.mode === 'stock-in' ? input.quantity : -input.quantity
      if (delta === 0) fail('That would not change the stock level.')
      applyStock(tx, { productId: input.productId, variationId: input.variationId, delta, type: input.mode, reference: 'Manual', actor: input.actor, note: input.note, id: input.requestId })
      logActivity(tx, input.actor, `Stock ${delta > 0 ? '+' : ''}${delta} for ${product.name}`)
    }),
}
