import type { CartLine } from '@/hooks/useData'
import { cartService } from '@/services/cartService'
import { notifyResult } from '@/utils/toast'

export function useCartLineActions(owner: string) {
  return {
    setQuantity: (l: CartLine, n: number) => notifyResult(cartService.setQuantity(owner, l.product.id, l.item.variationId, n)),
    remove: (l: CartLine) => notifyResult(cartService.remove(owner, l.product.id, l.item.variationId), 'Removed from cart'),
    moveToWishlist: (l: CartLine) => notifyResult(cartService.moveToWishlist(owner, l.product.id, l.item.variationId), 'Moved to wishlist'),
  }
}
