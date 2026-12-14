/** Cart, wishlist, comparison and recently-viewed lists, keyed by owner ("guest" or customer id). */
import { MAX_COMPARE } from '@/constants'
import { fail, findOrFail, mutate, type Transaction } from '@/repositories'
import type { Cart, ID } from '@/types'
import { availableStock } from './inventoryService'

type ListKey = 'wishlists' | 'compareLists' | 'recentlyViewed'

function cartOf(tx: Transaction, ownerId: ID): Cart {
  const carts = tx.get('carts')
  let cart = carts.find((c) => c.ownerId === ownerId)
  if (!cart) carts.push((cart = { ownerId, items: [], couponCode: null }))
  return cart
}

function listOf(tx: Transaction, key: ListKey, ownerId: ID) {
  const lists = tx.get(key)
  let list = lists.find((l) => l.ownerId === ownerId)
  if (!list) lists.push((list = { ownerId, productIds: [] }))
  return list
}

const sameLine = (a: { productId: ID; variationId: ID | null }, productId: ID, variationId: ID | null) =>
  a.productId === productId && a.variationId === variationId

function setLine(tx: Transaction, ownerId: ID, productId: ID, variationId: ID | null, quantity: number) {
  const product = findOrFail(tx.get('products'), productId, 'Product')
  if (!product.active) fail(`${product.name} is no longer available.`)
  const stock = availableStock(product, variationId)
  if (stock === 0) fail(`${product.name} is out of stock.`)
  if (quantity > stock) fail(`Only ${stock} unit(s) of ${product.name} are available.`)
  if (quantity < 1) fail('Quantity must be at least 1.')
  const cart = cartOf(tx, ownerId)
  const line = cart.items.find((i) => sameLine(i, productId, variationId))
  if (line) line.quantity = quantity
  else cart.items.push({ productId, variationId, quantity })
}

export const cartService = {
  add: (ownerId: ID, productId: ID, variationId: ID | null, quantity = 1) =>
    mutate((tx) => {
      const existing = cartOf(tx, ownerId).items.find((i) => sameLine(i, productId, variationId))?.quantity ?? 0
      setLine(tx, ownerId, productId, variationId, existing + quantity)
    }),

  setQuantity: (ownerId: ID, productId: ID, variationId: ID | null, quantity: number) =>
    mutate((tx) => setLine(tx, ownerId, productId, variationId, quantity)),

  remove: (ownerId: ID, productId: ID, variationId: ID | null) =>
    mutate((tx) => {
      const cart = cartOf(tx, ownerId)
      cart.items = cart.items.filter((i) => !sameLine(i, productId, variationId))
    }),

  setCoupon: (ownerId: ID, code: string | null) =>
    mutate((tx) => {
      cartOf(tx, ownerId).couponCode = code
    }),

  moveToWishlist: (ownerId: ID, productId: ID, variationId: ID | null) =>
    mutate((tx) => {
      const cart = cartOf(tx, ownerId)
      cart.items = cart.items.filter((i) => !sameLine(i, productId, variationId))
      const list = listOf(tx, 'wishlists', ownerId)
      if (!list.productIds.includes(productId)) list.productIds.unshift(productId)
    }),

  toggleWishlist: (ownerId: ID, productId: ID) =>
    mutate((tx) => {
      const list = listOf(tx, 'wishlists', ownerId)
      const has = list.productIds.includes(productId)
      list.productIds = has ? list.productIds.filter((id) => id !== productId) : [productId, ...list.productIds]
      return !has
    }),

  toggleCompare: (ownerId: ID, productId: ID) =>
    mutate((tx) => {
      const list = listOf(tx, 'compareLists', ownerId)
      const has = list.productIds.includes(productId)
      if (!has && list.productIds.length >= MAX_COMPARE) fail(`You can compare up to ${MAX_COMPARE} products. Remove one first.`)
      list.productIds = has ? list.productIds.filter((id) => id !== productId) : [...list.productIds, productId]
      return !has
    }),

  clearCompare: (ownerId: ID) =>
    mutate((tx) => {
      listOf(tx, 'compareLists', ownerId).productIds = []
    }),

  markViewed: (ownerId: ID, productId: ID) =>
    mutate((tx) => {
      const list = listOf(tx, 'recentlyViewed', ownerId)
      if (list.productIds[0] !== productId) list.productIds = [productId, ...list.productIds.filter((id) => id !== productId)].slice(0, 8)
    }),

  /** Carries what a visitor collected into their account after signing in. */
  mergeGuest: (guestId: ID, customerId: ID) =>
    mutate((tx) => {
      const carts = tx.get('carts')
      const guest = carts.find((c) => c.ownerId === guestId)
      if (guest?.items.length) {
        const mine = cartOf(tx, customerId)
        for (const item of guest.items) {
          const product = tx.get('products').find((p) => p.id === item.productId)
          if (!product) continue
          const line = mine.items.find((i) => sameLine(i, item.productId, item.variationId))
          const quantity = Math.min((line?.quantity ?? 0) + item.quantity, availableStock(product, item.variationId))
          if (line) line.quantity = quantity || line.quantity
          else if (quantity > 0) mine.items.push({ ...item, quantity })
        }
        mine.couponCode ??= guest.couponCode
      }
      tx.set('carts', tx.get('carts').filter((c) => c.ownerId !== guestId))
      for (const key of ['wishlists', 'compareLists', 'recentlyViewed'] as const) {
        const from = tx.get(key).find((l) => l.ownerId === guestId)
        if (!from) continue
        const into = listOf(tx, key, customerId)
        into.productIds = [...new Set([...into.productIds, ...from.productIds])].slice(0, key === 'compareLists' ? MAX_COMPARE : 40)
        tx.set(key, tx.get(key).filter((l) => l.ownerId !== guestId))
      }
    }),
}
