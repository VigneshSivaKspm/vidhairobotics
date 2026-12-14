import { Link } from 'react-router-dom'
import { ArrowLeft, Heart, ShoppingCart, Trash2 } from 'lucide-react'
import { QuantityStepper } from '@/components/customer/Overlays'
import { useCartLineActions } from '@/hooks/useCartLineActions'
import { CouponBox, PriceSummary } from '@/components/customer/Summary'
import { Breadcrumbs, EmptyState, SmartImage } from '@/components/ui'
import { useCart } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { inr } from '@/utils/format'

export default function CartPage() {
  const cart = useCart()
  const actions = useCartLineActions(cart.owner)
  useSeo('Shopping cart')

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Cart' }]} />
      <h1 className="h-section mt-4">Shopping cart</h1>

      {cart.lines.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty" text="Once you add products they will appear here." action={<Link to="/shop" className="btn btn-primary">Continue shopping</Link>} />
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <div>
            <ul className="card divide-y divide-line">
              {cart.lines.map((l) => (
                <li key={`${l.product.id}-${l.item.variationId}`} className="flex gap-3 p-3 sm:gap-5 sm:p-4">
                  <SmartImage src={l.product.images[0]} alt={l.product.name} className="size-20 shrink-0 rounded-xl object-cover sm:size-28" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Link to={`/product/${l.product.slug}`} className="font-bold hover:text-brand-strong">
                          {l.product.name}
                        </Link>
                        {l.variation && <p className="text-xs text-muted">Variation: {l.variation.name}</p>}
                        <p className="text-sm text-muted">{inr(l.unitPrice)} each</p>
                      </div>
                      <p className="font-display text-lg font-extrabold">{inr(l.unitPrice * l.item.quantity)}</p>
                    </div>
                    {l.item.quantity > l.stock && (
                      <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
                        {l.stock ? `Only ${l.stock} available — please reduce the quantity.` : 'Now out of stock — please remove this item.'}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <QuantityStepper value={l.item.quantity} max={l.stock} label={l.product.name} onChange={(n) => actions.setQuantity(l, n)} />
                      <button className="btn btn-ghost btn-sm" onClick={() => actions.moveToWishlist(l)}>
                        <Heart size={14} /> Move to wishlist
                      </button>
                      <button className="btn btn-ghost btn-sm text-red-600" onClick={() => actions.remove(l)}>
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Link to="/shop" className="btn btn-ghost mt-3">
              <ArrowLeft size={16} /> Continue shopping
            </Link>
          </div>

          <aside className="card self-start p-5 lg:sticky lg:top-36" aria-label="Order summary">
            <h2 className="mb-4 text-lg font-extrabold">Order summary</h2>
            <CouponBox />
            <div className="mt-5">
              <PriceSummary pricing={cart.pricing}>
                {cart.stockProblem ? (
                  <button className="btn btn-primary mt-4 w-full" disabled>
                    Fix stock issues to continue
                  </button>
                ) : (
                  <Link to="/checkout" className="btn btn-primary mt-4 w-full">
                    Proceed to Checkout
                  </Link>
                )}
              </PriceSummary>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
