/** Quick-cart drawer, quick view dialog and the mobile bottom navigation. */
import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Home, LayoutGrid, Minus, Plus, Search, ShoppingCart, Trash2, User } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { EmptyState, SmartImage, Stars } from '@/components/ui'
import { useCartLineActions } from '@/hooks/useCartLineActions'
import { useCart, useCustomer, useStoreProducts } from '@/hooks/useData'
import { defaultVariation, useShopActions } from '@/hooks/useShopActions'
import { useUi } from '@/stores/ui'
import type { Product } from '@/types'
import { inr } from '@/utils/format'
import { unitOriginal, unitPrice } from '@/utils/pricing'
import { StockNote } from './ProductCard'

export function QuantityStepper({ value, max, onChange, label }: { value: number; max: number; onChange: (n: number) => void; label: string }) {
  return (
    <div className="inline-flex items-center rounded-xl border border-line bg-white" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className="icon-btn size-9" onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
        <Minus size={15} />
      </button>
      <span className="w-8 text-center text-sm font-bold" aria-live="polite">
        {value}
      </span>
      <button type="button" className="icon-btn size-9" onClick={() => onChange(value + 1)} disabled={value >= max} aria-label="Increase quantity">
        <Plus size={15} />
      </button>
    </div>
  )
}

export function CartDrawer() {
  const open = useUi((s) => s.cartOpen)
  const setOpen = useUi((s) => s.setCartOpen)
  const cart = useCart()
  const actions = useCartLineActions(cart.owner)
  const close = () => setOpen(false)

  return (
    <Modal
      open={open}
      onClose={close}
      title={`Your cart (${cart.count})`}
      variant="drawer-right"
      footer={
        cart.lines.length ? (
          <div className="w-full space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <strong>{inr(cart.pricing.subtotal)}</strong>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Link to="/cart" className="btn btn-outline" onClick={close}>
                View cart
              </Link>
              <Link to="/checkout" className="btn btn-primary" onClick={close}>
                Checkout
              </Link>
            </div>
          </div>
        ) : undefined
      }
    >
      {cart.lines.length === 0 ? (
        <EmptyState icon={ShoppingCart} title="Your cart is empty" text="Add a sensor or controller to get started." action={<Link to="/shop" className="btn btn-primary" onClick={close}>Browse products</Link>} />
      ) : (
        <ul className="divide-y divide-line">
          {cart.lines.map((l) => (
            <li key={`${l.product.id}-${l.item.variationId}`} className="flex gap-3 py-3 first:pt-0">
              <SmartImage src={l.product.images[0]} alt={l.product.name} className="size-18 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <Link to={`/product/${l.product.slug}`} onClick={close} className="line-clamp-2 text-sm font-bold">
                  {l.product.name}
                </Link>
                <p className="text-xs text-muted">{l.variation?.name}</p>
                <p className="text-sm font-bold">{inr(l.unitPrice)}</p>
                <div className="mt-1.5 flex items-center justify-between">
                  <QuantityStepper value={l.item.quantity} max={l.stock} label={l.product.name} onChange={(n) => actions.setQuantity(l, n)} />
                  <button className="icon-btn text-red-600" onClick={() => actions.remove(l)} aria-label={`Remove ${l.product.name}`}>
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}

function QuickViewBody({ product, onClose }: { product: Product; onClose: () => void }) {
  const [variationId, setVariationId] = useState(defaultVariation(product)?.id ?? null)
  const actions = useShopActions()
  const variation = product.variations.find((v) => v.id === variationId)
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <SmartImage src={product.images[0]} alt={product.name} className="aspect-square w-full rounded-2xl object-cover" />
      <div className="flex flex-col">
        <h3 className="text-xl font-extrabold">{product.name}</h3>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted">
          <Stars value={product.rating} /> {product.reviewCount} review{product.reviewCount === 1 ? '' : 's'}
        </div>
        <p className="mt-3 flex items-baseline gap-2">
          <span className="font-display text-2xl font-extrabold">{inr(unitPrice(product, variation))}</span>
          <del className="text-sm text-muted">{inr(unitOriginal(product, variation))}</del>
        </p>
        <StockNote product={product} />
        <p className="mt-3 text-sm text-muted">{product.shortDescription}</p>
        {product.variations.length > 0 && (
          <fieldset className="mt-4">
            <legend className="label">Variation</legend>
            <div className="flex flex-wrap gap-2">
              {product.variations.map((v) => (
                <button key={v.id} type="button" className={`btn btn-sm ${v.id === variationId ? 'btn-dark' : 'btn-outline'}`} aria-pressed={v.id === variationId} disabled={v.stock === 0} onClick={() => setVariationId(v.id)}>
                  {v.name}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <div className="mt-auto flex flex-col gap-2 pt-5">
          <button
            className="btn btn-primary"
            disabled={product.stock === 0}
            onClick={async () => {
              if (await actions.addToCart(product, variationId)) onClose()
            }}
          >
            Add to cart
          </button>
          <Link to={`/product/${product.slug}`} className="btn btn-outline" onClick={onClose}>
            View full details
          </Link>
        </div>
      </div>
    </div>
  )
}

export function QuickView() {
  const id = useUi((s) => s.quickViewId)
  const set = useUi((s) => s.quickView)
  const product = useStoreProducts().find((p) => p.id === id)
  return (
    <Modal open={!!product} onClose={() => set(null)} title="Quick view" size="lg">
      {product && <QuickViewBody key={product.id} product={product} onClose={() => set(null)} />}
    </Modal>
  )
}

export function MobileNav() {
  const cart = useCart()
  const customer = useCustomer()
  const setCartOpen = useUi((s) => s.setCartOpen)
  const { pathname } = useLocation()
  // Product and checkout pages have their own sticky action bar.
  if (pathname.startsWith('/product/') || pathname === '/checkout') return null

  const item = 'relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold'
  const tone = ({ isActive }: { isActive: boolean }) => `${item} ${isActive ? 'text-brand-strong' : 'text-muted'}`
  return (
    <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Quick navigation">
      <NavLink to="/" end className={tone}>
        <Home size={20} /> Home
      </NavLink>
      <NavLink to="/categories" className={tone}>
        <LayoutGrid size={20} /> Categories
      </NavLink>
      <NavLink to="/search" className={tone}>
        <Search size={20} /> Search
      </NavLink>
      <button className={`${item} text-muted`} onClick={() => setCartOpen(true)}>
        <ShoppingCart size={20} /> Cart
        {cart.count > 0 && <span className="absolute top-1.5 left-1/2 ml-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand-strong px-1 text-[10px] text-white">{cart.count}</span>}
      </button>
      <NavLink to={customer ? '/account' : '/login'} className={tone}>
        <User size={20} /> Account
      </NavLink>
    </nav>
  )
}
