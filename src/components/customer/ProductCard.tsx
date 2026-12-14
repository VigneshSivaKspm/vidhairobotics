import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, GitCompareArrows, Heart, ShoppingCart } from 'lucide-react'
import { SmartImage, Stars } from '@/components/ui'
import { useData } from '@/hooks/useData'
import { useShopActions } from '@/hooks/useShopActions'
import { useUi } from '@/stores/ui'
import type { Product } from '@/types'
import { discountPercent, inr } from '@/utils/format'

export function StockNote({ product }: { product: Product }) {
  if (product.stock === 0) return <span className="text-xs font-semibold text-red-600">Out of stock</span>
  if (product.stock <= product.lowStockThreshold) return <span className="text-xs font-semibold text-amber-700">Only {product.stock} left</span>
  return <span className="text-xs font-semibold text-brand-strong">In stock</span>
}

export function ProductCard({ product, layout = 'grid' }: { product: Product; layout?: 'grid' | 'list' }) {
  const categories = useData('categories')
  const actions = useShopActions()
  const quickView = useUi((s) => s.quickView)
  const category = categories.find((c) => c.id === product.categoryId)
  const off = discountPercent(product.price, product.originalPrice)
  const wished = actions.isWished(product.id)
  const compared = actions.isCompared(product.id)
  const list = layout === 'list'
  const url = `/product/${product.slug}`

  return (
    <article className={`group card relative flex overflow-hidden transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-lift ${list ? 'flex-row' : 'h-full flex-col'}`}>
      <div className={`relative overflow-hidden bg-mist ${list ? 'w-32 shrink-0 sm:w-56' : ''}`}>
        <Link to={url} tabIndex={-1} aria-hidden>
          <SmartImage src={product.images[0]} alt={product.name} className={`w-full object-cover transition duration-500 group-hover:scale-106 ${list ? 'h-full' : 'aspect-square'}`} />
        </Link>
        {off > 0 && <span className="absolute top-2.5 left-2.5 rounded-lg bg-ink px-2 py-1 text-[11px] font-bold text-white">{off}% OFF</span>}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5">
          <motion.button whileTap={{ scale: 1.35 }} className="icon-btn size-9 bg-white shadow-soft" onClick={() => actions.toggleWishlist(product)} aria-pressed={wished} aria-label={`${wished ? 'Remove from' : 'Add to'} wishlist: ${product.name}`}>
            <Heart size={17} className={wished ? 'fill-red-500 text-red-500' : ''} />
          </motion.button>
          <button className={`icon-btn size-9 shadow-soft ${compared ? 'bg-tech text-white hover:bg-tech hover:text-white' : 'bg-white'}`} onClick={() => actions.toggleCompare(product)} aria-pressed={compared} aria-label={`${compared ? 'Remove from' : 'Add to'} comparison: ${product.name}`}>
            <GitCompareArrows size={17} />
          </button>
          <button className="icon-btn size-9 bg-white shadow-soft" onClick={() => quickView(product.id)} aria-label={`Quick view: ${product.name}`}>
            <Eye size={17} />
          </button>
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-3 sm:p-4">
        <p className="truncate text-[11px] font-bold tracking-wider text-muted uppercase">{category?.name}</p>
        <h3 className="mt-1 line-clamp-2 text-sm leading-snug font-bold sm:text-[15px]">
          <Link to={url} className="hover:text-brand-strong">
            {product.name}
          </Link>
        </h3>
        <p className={`mt-1 line-clamp-2 text-[13px] text-muted ${list ? '' : 'hidden sm:block'}`}>{product.shortDescription}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          {product.reviewCount ? (
            <>
              <Stars value={product.rating} size={13} />
              <span className="text-xs text-muted">
                {product.rating} ({product.reviewCount})
              </span>
            </>
          ) : (
            <span className="text-xs text-muted">No reviews yet</span>
          )}
        </div>
        <div className="mt-auto pt-3">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-display text-lg font-extrabold">{inr(product.price)}</span>
            {off > 0 && <del className="text-xs text-muted">{inr(product.originalPrice)}</del>}
          </div>
          <div className={`mt-1 flex flex-wrap items-center justify-between gap-2 ${list ? 'sm:max-w-xs' : ''}`}>
            <StockNote product={product} />
          </div>
          <button className={`btn btn-soft btn-sm mt-3 ${list ? 'w-full sm:w-48' : 'w-full'} group-hover:bg-brand-strong group-hover:text-white`} disabled={product.stock === 0} onClick={() => actions.addToCart(product)}>
            <ShoppingCart size={15} /> {product.stock === 0 ? 'Sold out' : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  )
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  )
}
