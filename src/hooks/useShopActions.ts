import { toast } from 'sonner'
import { MAX_COMPARE } from '@/constants'
import { cartService } from '@/services/cartService'
import { availableStock } from '@/services/inventoryService'
import { useUi } from '@/stores/ui'
import type { Product } from '@/types'
import { useData, useOwnerId } from './useData'

/** The variation a one-click "Add" should use: the base-priced one if it has stock. */
export const defaultVariation = (p: Product) =>
  p.variations.find((v) => v.priceDelta === 0 && v.stock > 0) ?? p.variations.find((v) => v.stock > 0) ?? p.variations[0] ?? null

export function useShopActions() {
  const owner = useOwnerId()
  const wishlists = useData('wishlists')
  const compareLists = useData('compareLists')
  const setCartOpen = useUi((s) => s.setCartOpen)
  const wished = wishlists.find((l) => l.ownerId === owner)?.productIds ?? []
  const compared = compareLists.find((l) => l.ownerId === owner)?.productIds ?? []

  return {
    isWished: (id: string) => wished.includes(id),
    isCompared: (id: string) => compared.includes(id),
    wishCount: wished.length,
    compareCount: compared.length,

    async addToCart(product: Product, variationId = defaultVariation(product)?.id ?? null, quantity = 1) {
      if (availableStock(product, variationId) === 0) {
        toast.error(`${product.name} is out of stock.`)
        return false
      }
      const result = await cartService.add(owner, product.id, variationId, quantity)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      const variation = product.variations.find((v) => v.id === variationId)
      toast.success('Added to cart', {
        description: `${product.name}${variation ? ` · ${variation.name}` : ''}`,
        action: { label: 'View cart', onClick: () => setCartOpen(true) },
      })
      return true
    },

    async toggleWishlist(product: Product) {
      const result = await cartService.toggleWishlist(owner, product.id)
      if (!result.ok) toast.error(result.error)
      else toast.success(result.data ? 'Saved to wishlist' : 'Removed from wishlist', { description: product.name })
    },

    async toggleCompare(product: Product) {
      const result = await cartService.toggleCompare(owner, product.id)
      if (!result.ok) toast.error(result.error)
      else toast.success(result.data ? `Added to comparison (up to ${MAX_COMPARE})` : 'Removed from comparison', { description: product.name })
    },
  }
}
