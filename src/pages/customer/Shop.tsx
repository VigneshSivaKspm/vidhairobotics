import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { LayoutGrid, List, PackageSearch, SlidersHorizontal, X } from 'lucide-react'
import { ProductCard } from '@/components/customer/ProductCard'
import { Breadcrumbs, EmptyState, Pagination } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { SOLUTIONS } from '@/constants/solutions'
import { useData, useStoreProducts } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import type { Product } from '@/types'
import { inr } from '@/utils/format'
import { searchProducts } from '@/utils/search'
import { NotFoundView } from '../NotFound'

const PER_PAGE = 12
const SORTS = {
  recommended: { label: 'Recommended', fn: (a: Product, b: Product) => Number(b.featured) - Number(a.featured) || Number(b.bestSeller) - Number(a.bestSeller) || b.rating - a.rating },
  newest: { label: 'Newest Products', fn: (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt) },
  'price-asc': { label: 'Price: Low to High', fn: (a: Product, b: Product) => a.price - b.price },
  'price-desc': { label: 'Price: High to Low', fn: (a: Product, b: Product) => b.price - a.price },
  rating: { label: 'Highest Rated', fn: (a: Product, b: Product) => b.rating - a.rating || b.reviewCount - a.reviewCount },
  best: { label: 'Best Sellers', fn: (a: Product, b: Product) => Number(b.bestSeller) - Number(a.bestSeller) || b.reviewCount - a.reviewCount },
}

export default function Shop() {
  const { slug } = useParams()
  const { pathname } = useLocation()
  const [params, setParams] = useSearchParams()
  const [drawer, setDrawer] = useState(false)
  const products = useStoreProducts()
  const categories = useData('categories')
  const brands = useData('brands')

  const isSearch = pathname === '/search'
  const category = slug ? categories.find((c) => c.slug === slug && c.active) : undefined
  const solution = SOLUTIONS.find((s) => s.slug === params.get('solution'))
  const q = params.get('q') ?? ''
  const sort = (params.get('sort') ?? 'recommended') as keyof typeof SORTS
  const view = params.get('view') === 'list' ? 'list' : 'grid'
  const get = (k: string) => params.getAll(k)

  const title = category?.name ?? solution?.title ?? (isSearch ? (q ? `Results for “${q}”` : 'Search') : 'Shop all products')
  useSeo(title, category?.description, {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Home', url: '/' }, { name: 'Shop', url: '/shop' }, ...(category ? [{ name: category.name, url: `/category/${category.slug}` }] : [])].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.name, item: x.url })),
  })

  function update(changes: Record<string, string | string[] | null>) {
    const next = new URLSearchParams(params)
    if (!('page' in changes)) next.delete('page')
    for (const [key, value] of Object.entries(changes)) {
      next.delete(key)
      for (const v of Array.isArray(value) ? value : value ? [value] : []) next.append(key, v)
    }
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const toggle = (key: string, value: string) => update({ [key]: get(key).includes(value) ? get(key).filter((v) => v !== value) : [...get(key), value] })

  // The category subtree and solution define the base set; filters narrow it further.
  const base = useMemo(() => {
    let list = searchProducts(products, categories, q)
    if (category) {
      const ids = new Set([category.id, ...categories.filter((c) => c.parentId === category.id).map((c) => c.id)])
      list = list.filter((p) => ids.has(p.categoryId))
    }
    if (solution) {
      const ids = new Set(categories.filter((c) => (solution.categories as readonly string[]).includes(c.slug)).map((c) => c.id))
      list = list.filter((p) => ids.has(p.categoryId))
    }
    return list
  }, [products, categories, q, category, solution])

  const ceiling = Math.max(1000, ...base.map((p) => p.price))
  const min = Number(params.get('min') ?? 0)
  const max = Number(params.get('max') ?? ceiling)

  const filtered = base
    .filter((p) => {
      const [cats, brs, conns, types] = [get('cat'), get('brand'), get('conn'), get('type')]
      return (
        (!cats.length || cats.includes(p.categoryId)) &&
        (!brs.length || brs.includes(p.brandId)) &&
        (!conns.length || conns.some((c) => p.connectivity.includes(c))) &&
        (!types.length || types.includes(p.productType)) &&
        p.price >= min &&
        p.price <= max &&
        (params.get('stock') !== 'in' || p.stock > 0) &&
        p.rating >= Number(params.get('rating') ?? 0)
      )
    })
    // With a search query, "Recommended" keeps relevance order.
    .sort(q && sort === 'recommended' ? () => 0 : (SORTS[sort] ?? SORTS.recommended).fn)

  const pages = Math.max(1, Math.ceil(filtered.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number(params.get('page') ?? 1)))
  const shown = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [page])

  if (slug && !category) return <NotFoundView title="Category not found" text="This category may have been removed or renamed." />

  const active = [
    ...get('cat').map((v) => ({ key: 'cat', v, label: categories.find((c) => c.id === v)?.name })),
    ...get('brand').map((v) => ({ key: 'brand', v, label: brands.find((b) => b.id === v)?.name })),
    ...get('conn').map((v) => ({ key: 'conn', v, label: v })),
    ...get('type').map((v) => ({ key: 'type', v, label: v })),
    ...(params.get('stock') === 'in' ? [{ key: 'stock', v: 'in', label: 'In stock' }] : []),
    ...(params.get('rating') ? [{ key: 'rating', v: params.get('rating')!, label: `${params.get('rating')}★ & up` }] : []),
    ...(params.has('min') || params.has('max') ? [{ key: 'price', v: '', label: `${inr(min)} – ${inr(max)}` }] : []),
  ]
  const clearAll = () => update({ cat: null, brand: null, conn: null, type: null, stock: null, rating: null, min: null, max: null, q: isSearch ? q : null })

  const count = (test: (p: Product) => boolean) => base.filter(test).length
  const group = (legend: string, key: string, options: { value: string; label: string; n: number }[]) => (
    <fieldset className="border-t border-line py-4">
      <legend className="float-left mb-2 w-full text-sm font-bold">{legend}</legend>
      <div className="clear-both max-h-56 space-y-0.5 overflow-y-auto">
        {options
          .filter((o) => o.n > 0 || get(key).includes(o.value))
          .map((o) => (
            <label key={o.value} className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" className="size-4" checked={get(key).includes(o.value)} onChange={() => toggle(key, o.value)} />
              <span className="flex-1">{o.label}</span>
              <span className="text-xs text-muted">{o.n}</span>
            </label>
          ))}
      </div>
    </fieldset>
  )

  const filters = (
    <div>
      {!category &&
        group('Category', 'cat', categories.filter((c) => c.active).map((c) => ({ value: c.id, label: c.name, n: count((p) => p.categoryId === c.id) })))}
      <fieldset className="border-t border-line py-4">
        <legend className="float-left mb-2 w-full text-sm font-bold">Price range</legend>
        <div className="clear-both">
          <p className="mb-2 text-sm font-semibold">
            {inr(min)} – {inr(max)}
          </p>
          <label className="block text-xs text-muted">
            Minimum
            <input type="range" className="w-full" min={0} max={ceiling} step={100} value={Math.min(min, ceiling)} onChange={(e) => update({ min: String(Math.min(Number(e.target.value), max)) })} />
          </label>
          <label className="block text-xs text-muted">
            Maximum
            <input type="range" className="w-full" min={0} max={ceiling} step={100} value={Math.min(max, ceiling)} onChange={(e) => update({ max: Number(e.target.value) >= ceiling ? null : String(Math.max(Number(e.target.value), min)) })} />
          </label>
        </div>
      </fieldset>
      {group('Brand', 'brand', brands.filter((b) => b.active).map((b) => ({ value: b.id, label: b.name, n: count((p) => p.brandId === b.id) })))}
      <fieldset className="border-t border-line py-4">
        <legend className="float-left mb-2 w-full text-sm font-bold">Availability</legend>
        <label className="clear-both flex min-h-9 items-center gap-2.5 text-sm">
          <input type="checkbox" className="size-4" checked={params.get('stock') === 'in'} onChange={(e) => update({ stock: e.target.checked ? 'in' : null })} />
          In stock only
        </label>
      </fieldset>
      <fieldset className="border-t border-line py-4">
        <legend className="float-left mb-2 w-full text-sm font-bold">Rating</legend>
        <div className="clear-both">
          {['4', '3', ''].map((r) => (
            <label key={r} className="flex min-h-9 items-center gap-2.5 text-sm">
              <input type="radio" name="rating" className="size-4" checked={(params.get('rating') ?? '') === r} onChange={() => update({ rating: r || null })} />
              {r ? `${r}★ and above` : 'Any rating'}
            </label>
          ))}
        </div>
      </fieldset>
      {group('Connectivity', 'conn', [...new Set(base.flatMap((p) => p.connectivity))].sort().map((c) => ({ value: c, label: c, n: count((p) => p.connectivity.includes(c)) })))}
      {group('Product type', 'type', [...new Set(base.map((p) => p.productType))].sort().map((t) => ({ value: t, label: t, n: count((p) => p.productType === t) })))}
    </div>
  )

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, category || solution || isSearch ? { label: 'Shop', to: '/shop' } : { label: 'Shop' }, ...(category || solution || isSearch ? [{ label: category?.name ?? solution?.title ?? 'Search' }] : [])]} />

      <header className="mt-4 rounded-3xl bg-gradient-to-r from-mint via-lime-50 to-blue-50 px-5 py-6 sm:px-8 sm:py-8">
        <h1 className="text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">{category?.description ?? solution?.text ?? 'Sensors, controllers, kits and accessories for connected farming.'}</p>
        {isSearch && (
          <input className="input mt-4 max-w-md" type="search" aria-label="Search within results" placeholder="Search products…" value={q} onChange={(e) => update({ q: e.target.value })} autoFocus={!q} />
        )}
      </header>

      <nav aria-label="Category navigation" className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1">
        <Link to="/shop" className={`btn btn-sm ${!category && !solution && !isSearch ? 'btn-dark' : 'btn-outline'}`}>
          All
        </Link>
        {categories
          .filter((c) => c.active)
          .sort((a, b) => a.order - b.order)
          .map((c) => (
            <Link key={c.id} to={`/category/${c.slug}`} className={`btn btn-sm ${c.id === category?.id ? 'btn-dark' : 'btn-outline'}`}>
              {c.name}
            </Link>
          ))}
      </nav>

      <div className="mt-5 grid gap-6 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="flex items-center justify-between pb-2">
            <h2 className="font-extrabold">Filters</h2>
            {active.length > 0 && (
              <button className="link text-xs" onClick={clearAll}>
                Clear all
              </button>
            )}
          </div>
          {filters}
        </aside>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn btn-outline btn-sm lg:hidden" onClick={() => setDrawer(true)}>
              <SlidersHorizontal size={15} /> Filters {active.length > 0 && `(${active.length})`}
            </button>
            <p className="text-sm text-muted" role="status">
              <strong className="text-ink">{filtered.length}</strong> product{filtered.length === 1 ? '' : 's'}
            </p>
            <div className="ml-auto flex items-center gap-2">
              <select className="input min-h-10 w-auto py-1" aria-label="Sort products" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                {Object.entries(SORTS).map(([value, s]) => (
                  <option key={value} value={value}>
                    {s.label}
                  </option>
                ))}
              </select>
              <div className="hidden rounded-xl border border-line p-0.5 sm:flex">
                {(['grid', 'list'] as const).map((v) => (
                  <button key={v} className={`icon-btn size-9 ${view === v ? 'bg-ink text-white hover:bg-ink hover:text-white' : ''}`} aria-pressed={view === v} aria-label={`${v} view`} onClick={() => update({ view: v === 'list' ? 'list' : null, page: String(page) })}>
                    {v === 'grid' ? <LayoutGrid size={16} /> : <List size={16} />}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {active.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Active filters">
              {active.map((a) => (
                <li key={a.key + a.v}>
                  <button className="inline-flex items-center gap-1 rounded-full bg-mint px-3 py-1.5 text-xs font-semibold text-forest" onClick={() => (a.key === 'price' ? update({ min: null, max: null }) : a.key === 'stock' || a.key === 'rating' ? update({ [a.key]: null }) : toggle(a.key, a.v))}>
                    {a.label} <X size={12} aria-label="remove" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          {shown.length === 0 ? (
            <EmptyState
              icon={PackageSearch}
              title="No products found"
              text="Try removing a filter or searching for something broader."
              action={
                <button className="btn btn-primary" onClick={() => (isSearch ? setParams({}) : clearAll())}>
                  Reset filters
                </button>
              }
            />
          ) : (
            <div className={`mt-4 ${view === 'list' ? 'grid gap-3' : 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4'}`}>
              {shown.map((p) => (
                <ProductCard key={p.id} product={p} layout={view} />
              ))}
            </div>
          )}

          <div className="mt-8">
            <Pagination page={page} pages={pages} onChange={(n) => update({ page: String(n) })} />
          </div>
        </div>
      </div>

      <Modal open={drawer} onClose={() => setDrawer(false)} title="Filters" variant="sheet" footer={
          <>
            <button className="btn btn-outline" onClick={clearAll}>
              Clear all
            </button>
            <button className="btn btn-primary" onClick={() => setDrawer(false)}>
              Show {filtered.length} products
            </button>
          </>
        }>
        {filters}
      </Modal>
    </div>
  )
}
