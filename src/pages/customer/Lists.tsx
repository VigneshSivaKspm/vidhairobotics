/** Comparison and wishlist. */
import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { GitCompareArrows, Heart, Plus, ShoppingCart, Trash2, X } from 'lucide-react'
import { ProductCard } from '@/components/customer/ProductCard'
import { Breadcrumbs, EmptyState, SmartImage, Stars } from '@/components/ui'
import { MAX_COMPARE } from '@/constants'
import { useData, useList, useOwnerId, useStoreProducts } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useShopActions } from '@/hooks/useShopActions'
import { cartService } from '@/services/cartService'
import type { Product } from '@/types'
import { inr } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

export function Compare() {
  const items = useList('compareLists')
  const all = useStoreProducts()
  const categories = useData('categories')
  const brands = useData('brands')
  const owner = useOwnerId()
  const actions = useShopActions()
  useSeo('Compare products')

  const specLabels = [...new Set(items.flatMap((p) => p.specs.map((s) => s.label)))].filter((l) => !['Connectivity', 'Power'].includes(l))
  const rows: [string, (p: Product) => ReactNode, (p: Product) => string][] = [
    ['Price', (p) => <strong>{inr(p.price)}</strong>, (p) => String(p.price)],
    ['Category', (p) => categories.find((c) => c.id === p.categoryId)?.name, (p) => p.categoryId],
    ['Brand', (p) => brands.find((b) => b.id === p.brandId)?.name, (p) => p.brandId],
    ['Rating', (p) => (p.reviewCount ? <><Stars value={p.rating} /> {p.rating}</> : 'No reviews'), (p) => String(p.rating)],
    ['Connectivity', (p) => p.connectivity.join(', '), (p) => p.connectivity.join()],
    ['Power supply', (p) => p.power, (p) => p.power],
    ['Supported sensors', (p) => p.sensors.join(', ') || '—', (p) => p.sensors.join()],
    ['Farm applications', (p) => p.applications.join(', '), (p) => p.applications.join()],
    ['Warranty', (p) => p.warranty, (p) => p.warranty],
    ['Availability', (p) => (p.stock ? <span className="font-semibold text-brand-strong">In stock</span> : <span className="font-semibold text-red-600">Out of stock</span>), (p) => String(p.stock > 0)],
    ...specLabels.map((label): [string, (p: Product) => ReactNode, (p: Product) => string] => {
      const value = (p: Product) => p.specs.find((s) => s.label === label)?.value ?? '—'
      return [label, value, value]
    }),
  ]

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Compare' }]} />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="h-section">Compare products</h1>
          <p className="mt-1 text-sm text-muted">
            {items.length} of {MAX_COMPARE} selected. Differences are highlighted.
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-wrap gap-2 sm:w-auto">
          {items.length < MAX_COMPARE && (
            <select
              className="input min-w-0 flex-1 sm:w-auto sm:flex-none"
              aria-label="Add a product to compare"
              value=""
              onChange={(e) => {
                const p = all.find((x) => x.id === e.target.value)
                if (p) void actions.toggleCompare(p)
              }}
            >
              <option value="">+ Add a product…</option>
              {all.filter((p) => !items.includes(p)).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          {items.length > 0 && (
            <button className="btn btn-ghost" onClick={() => notifyResult(cartService.clearCompare(owner), 'Comparison cleared')}>
              <Trash2 size={16} /> Clear
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <EmptyState icon={GitCompareArrows} title="Nothing to compare yet" text="Use the compare button on any product, or add one from the list above." action={<Link to="/shop" className="btn btn-primary">Browse products</Link>} />
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
          <table className="w-full table-fixed border-collapse text-left text-sm" style={{ minWidth: 130 + Math.max(items.length, 2) * 210 }}>
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-[130px] bg-white p-3">
                  <span className="sr-only">Feature</span>
                </th>
                {items.map((p) => (
                  <th key={p.id} scope="col" className="p-3 align-top font-normal">
                    <div className="relative">
                      <SmartImage src={p.images[0]} alt={p.name} className="aspect-square w-full max-w-44 rounded-xl object-cover" />
                      <button className="icon-btn absolute top-1 left-1 size-8 bg-white shadow-soft" aria-label={`Remove ${p.name}`} onClick={() => actions.toggleCompare(p)}>
                        <X size={15} />
                      </button>
                    </div>
                    <Link to={`/product/${p.slug}`} className="mt-2 block font-bold hover:text-brand-strong">
                      {p.name}
                    </Link>
                    <button className="btn btn-soft btn-sm mt-2" disabled={!p.stock} onClick={() => actions.addToCart(p)}>
                      <ShoppingCart size={14} /> Add
                    </button>
                  </th>
                ))}
                {items.length === 1 && (
                  <th className="p-3 align-middle font-normal text-muted">
                    <Link to="/shop" className="flex flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line p-6 text-center">
                      <Plus /> Add another product
                    </Link>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, cell, key]) => {
                const differs = items.length > 1 && new Set(items.map(key)).size > 1
                return (
                  <Fragment key={label}>
                    <tr className="border-t border-line">
                      <th scope="row" className="sticky left-0 bg-mist p-3 text-[13px] font-bold">
                        {label}
                      </th>
                      {items.map((p) => (
                        <td key={p.id} className={`p-3 align-top ${differs ? 'bg-amber-50/60' : ''}`}>
                          {cell(p)}
                        </td>
                      ))}
                      {items.length === 1 && <td />}
                    </tr>
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export function Wishlist() {
  const items = useList('wishlists')
  useSeo('Wishlist')
  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Wishlist' }]} />
      <h1 className="h-section mt-4">Your wishlist</h1>
      {items.length === 0 ? (
        <EmptyState icon={Heart} title="Your wishlist is empty" text="Tap the heart on a product to save it for later." action={<Link to="/shop" className="btn btn-primary">Discover products</Link>} />
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  )
}
