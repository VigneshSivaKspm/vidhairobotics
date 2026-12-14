import { useEffect, useState, type FormEvent, type MouseEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Check, GitCompareArrows, Heart, MapPin, PackageCheck, ShieldCheck, ShoppingCart, Star, Truck, Zap, ZoomIn } from 'lucide-react'
import { toast } from 'sonner'
import { ProductCard, ProductGrid, StockNote } from '@/components/customer/ProductCard'
import { QuantityStepper } from '@/components/customer/Overlays'
import { Accordion, Breadcrumbs, DemoTag, SmartImage, Stars, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useCustomer, useData, useList, useOwnerId, useSettings, useStoreProducts } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { defaultVariation, useShopActions } from '@/hooks/useShopActions'
import { cartService } from '@/services/cartService'
import { availableStock } from '@/services/inventoryService'
import { reviewService } from '@/services/reviewService'
import type { Product } from '@/types'
import { discountPercent, fmtDate, inr } from '@/utils/format'
import { unitOriginal, unitPrice } from '@/utils/pricing'
import { notifyResult } from '@/utils/toast'
import { NotFoundView } from '../NotFound'

function Gallery({ product }: { product: Product }) {
  const [index, setIndex] = useState(0)
  const [origin, setOrigin] = useState<string | null>(null)
  const [full, setFull] = useState(false)
  const src = product.images[index] ?? product.images[0]

  function move(e: MouseEvent<HTMLButtonElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    setOrigin(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`)
  }

  return (
    <div className="lg:sticky lg:top-36 lg:self-start">
      <button type="button" className="relative block w-full cursor-zoom-in overflow-hidden rounded-3xl border border-line bg-mist" onClick={() => setFull(true)} onMouseMove={move} onMouseLeave={() => setOrigin(null)} aria-label="Open enlarged image">
        <SmartImage src={src} alt={product.name} loading="eager" className="aspect-square w-full object-cover transition-transform duration-200" style={{ transformOrigin: origin ?? 'center', transform: origin ? 'scale(2)' : undefined }} />
        <span className="absolute right-3 bottom-3 grid size-9 place-items-center rounded-full bg-white shadow-soft">
          <ZoomIn size={17} />
        </span>
      </button>
      {product.images.length > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {product.images.map((img, i) => (
            <button key={i} className={`shrink-0 overflow-hidden rounded-xl border-2 ${i === index ? 'border-brand' : 'border-transparent'}`} onClick={() => setIndex(i)} aria-label={`Show image ${i + 1}`} aria-current={i === index}>
              <SmartImage src={img} alt="" className="size-20 object-cover" />
            </button>
          ))}
        </div>
      )}
      <Modal open={full} onClose={() => setFull(false)} title={product.name} size="lg">
        <SmartImage src={src} alt={product.name} className="mx-auto max-h-[72dvh] w-full object-contain" />
      </Modal>
    </div>
  )
}

function PinChecker() {
  const { shipping, payment } = useSettings()
  const [pin, setPin] = useState('')
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  function check(e: FormEvent) {
    e.preventDefault()
    if (!/^[1-9]\d{5}$/.test(pin)) return setMessage({ ok: false, text: 'Enter a valid 6-digit PIN code.' })
    const days = 3 + (Number(pin[0]) % 4)
    const eta = fmtDate(new Date(Date.now() + days * 86_400_000).toISOString())
    setMessage({ ok: true, text: `Estimated delivery by ${eta}${payment.codEnabled ? ' · Cash on Delivery available' : ''}${shipping.expressEnabled ? ' · Express option at checkout' : ''}. (Simulated)` })
  }
  return (
    <form onSubmit={check} className="rounded-2xl border border-line p-4" noValidate>
      <label htmlFor="pin" className="label flex items-center gap-1.5">
        <MapPin size={15} /> Check delivery by PIN code
      </label>
      <div className="flex gap-2">
        <input id="pin" className="input" inputMode="numeric" maxLength={6} placeholder="e.g. 642001" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} />
        <button className="btn btn-outline">Check</button>
      </div>
      {message && (
        <p role="status" className={`mt-2 text-xs font-semibold ${message.ok ? 'text-brand-strong' : 'text-red-600'}`}>
          {message.text}
        </p>
      )}
    </form>
  )
}

function Reviews({ product }: { product: Product }) {
  const reviews = useData('reviews').filter((r) => r.productId === product.id)
  const approved = reviews.filter((r) => r.status === 'Approved')
  const customer = useCustomer()
  const mine = reviews.find((r) => r.customerId === customer?.id && r.status === 'Pending')
  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState('')
  const [comment, setComment] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!rating || title.trim().length < 3 || comment.trim().length < 10) {
      toast.error('Choose a star rating, a short title and at least 10 characters of review.')
      return
    }
    const result = await notifyResult(reviewService.submit({ productId: product.id, customerId: customer!.id, customerName: customer!.name, rating, title: title.trim(), comment: comment.trim() }), 'Review submitted for approval')
    if (result.ok) {
      setRating(0)
      setTitle('')
      setComment('')
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <div className="flex flex-wrap items-center gap-6 rounded-2xl bg-mist p-5">
          <div className="text-center">
            <p className="font-display text-4xl font-extrabold">{product.reviewCount ? product.rating : '—'}</p>
            <Stars value={product.rating} />
            <p className="text-xs text-muted">{approved.length} approved</p>
          </div>
          <ul className="min-w-48 flex-1 space-y-1">
            {[5, 4, 3, 2, 1].map((n) => {
              const share = approved.length ? (approved.filter((r) => r.rating === n).length / approved.length) * 100 : 0
              return (
                <li key={n} className="flex items-center gap-2 text-xs">
                  <span className="w-6">{n}★</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                    <span className="block h-full rounded-full bg-sun" style={{ width: `${share}%` }} />
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
        {approved.length === 0 && <p className="py-8 text-center text-sm text-muted">No reviews yet. Be the first to share your experience.</p>}
        <ul className="divide-y divide-line">
          {approved.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-wrap items-center gap-2">
                <Stars value={r.rating} />
                <strong className="text-sm">{r.title}</strong>
              </div>
              <p className="mt-1.5 text-sm text-slate-600">{r.comment}</p>
              <p className="mt-1.5 text-xs text-muted">
                {r.customerName} · {fmtDate(r.createdAt)} · Sample review
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="card self-start p-5">
        <h3 className="font-extrabold">Write a review</h3>
        {!customer ? (
          <p className="mt-2 text-sm text-muted">
            <Link to="/login" state={{ from: `/product/${product.slug}` }} className="link">
              Log in
            </Link>{' '}
            to review this product.
          </p>
        ) : mine ? (
          <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Your review “{mine.title}” is awaiting approval.</p>
        ) : (
          <form onSubmit={submit} className="mt-3 space-y-3">
            <div role="radiogroup" aria-label="Your rating" className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} key={n} className="icon-btn size-9" onClick={() => setRating(n)}>
                  <Star size={22} className={n <= rating ? 'fill-sun text-sun' : 'text-slate-300'} />
                </button>
              ))}
            </div>
            <input className="input" placeholder="Title" aria-label="Review title" maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea className="input" rows={4} placeholder="How has it worked for you?" aria-label="Review" maxLength={800} value={comment} onChange={(e) => setComment(e.target.value)} />
            <button className="btn btn-primary w-full">Submit review</button>
          </form>
        )}
      </div>
    </div>
  )
}

function Details({ product }: { product: Product }) {
  const navigate = useNavigate()
  const actions = useShopActions()
  const categories = useData('categories')
  const brands = useData('brands')
  const all = useStoreProducts()
  const owner = useOwnerId()
  const recent = useList('recentlyViewed').filter((p) => p.id !== product.id).slice(0, 4)
  const [variationId, setVariationId] = useState(defaultVariation(product)?.id ?? null)
  const [quantity, setQuantity] = useState(1)
  const [tab, setTab] = useState('description')

  const category = categories.find((c) => c.id === product.categoryId)!
  const brand = brands.find((b) => b.id === product.brandId)
  const variation = product.variations.find((v) => v.id === variationId)
  const price = unitPrice(product, variation)
  const original = unitOriginal(product, variation)
  const off = discountPercent(price, original)
  const stock = availableStock(product, variationId)
  const qty = Math.min(quantity, Math.max(stock, 1))
  const related = all.filter((p) => p.id !== product.id && p.categoryId === product.categoryId).concat(all.filter((p) => p.categoryId !== product.categoryId && p.sensors.some((s) => product.sensors.includes(s)))).slice(0, 4)

  useEffect(() => {
    void cartService.markViewed(owner, product.id)
  }, [owner, product.id])

  useSeo(product.seoTitle.split(' | ')[0] || product.name, product.seoDescription || product.shortDescription, {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Product',
        name: product.name,
        sku: product.sku,
        description: product.shortDescription,
        image: product.images.filter((i) => !i.startsWith('data:')),
        brand: { '@type': 'Brand', name: brand?.name },
        offers: { '@type': 'Offer', priceCurrency: 'INR', price, availability: `https://schema.org/${stock ? 'InStock' : 'OutOfStock'}` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: ['Home', category.name, product.name].map((name, i) => ({ '@type': 'ListItem', position: i + 1, name })),
      },
    ],
  })

  async function buyNow() {
    if (await actions.addToCart(product, variationId, qty)) navigate('/checkout')
  }

  const buttons = (compact?: boolean) => (
    <>
      <button className="btn btn-primary flex-1" disabled={stock === 0} onClick={() => actions.addToCart(product, variationId, qty)}>
        <ShoppingCart size={17} /> {stock === 0 ? 'Out of stock' : 'Add to Cart'}
      </button>
      <button className={`btn btn-dark ${compact ? '' : 'flex-1'}`} disabled={stock === 0} onClick={buyNow}>
        <Zap size={17} /> Buy Now
      </button>
    </>
  )

  return (
    <div className="container-x py-5 pb-28 lg:pb-5">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: category.name, to: `/category/${category.slug}` }, { label: product.name }]} />

      <div className="mt-4 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Gallery product={product} />
        <div className="min-w-0">
          <p className="eyebrow">{brand?.name}</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-4xl">{product.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <Stars value={product.rating} size={16} />
            <button className="link" onClick={() => { setTab('reviews'); document.getElementById('product-tabs')?.scrollIntoView() }}>
              {product.reviewCount} review{product.reviewCount === 1 ? '' : 's'}
            </button>
            <span>SKU: {variation?.sku ?? product.sku}</span>
          </div>
          <p className="mt-4 text-muted">{product.shortDescription}</p>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="font-display text-3xl font-extrabold sm:text-4xl">{inr(price)}</span>
            {off > 0 && (
              <>
                <del className="text-muted">{inr(original)}</del>
                <span className="rounded-lg bg-mint px-2 py-1 text-xs font-bold text-brand-strong">{off}% OFF</span>
              </>
            )}
          </div>
          <p className="text-xs text-muted">Illustrative demo price, inclusive of configured taxes.</p>
          <div className="mt-2">
            {stock === 0 ? <StockNote product={{ ...product, stock: 0 }} /> : <StockNote product={{ ...product, stock }} />}
          </div>

          {product.variations.length > 0 && (
            <fieldset className="mt-5">
              <legend className="label">
                Variation: <span className="text-muted">{variation?.name}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {product.variations.map((v) => (
                  <button key={v.id} type="button" aria-pressed={v.id === variationId} className={`btn ${v.id === variationId ? 'btn-dark' : 'btn-outline'} ${v.stock === 0 ? 'line-through opacity-50' : ''}`} onClick={() => { setVariationId(v.id); setQuantity(1) }}>
                    {v.name}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <div className="mt-5 flex items-center gap-3">
            <span className="text-sm font-semibold">Quantity</span>
            <QuantityStepper value={qty} max={stock} onChange={setQuantity} label={product.name} />
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">{buttons()}</div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className="btn btn-ghost" aria-pressed={actions.isWished(product.id)} onClick={() => actions.toggleWishlist(product)}>
              <Heart size={17} className={actions.isWished(product.id) ? 'fill-red-500 text-red-500' : ''} /> {actions.isWished(product.id) ? 'In wishlist' : 'Add to Wishlist'}
            </button>
            <button className="btn btn-ghost" aria-pressed={actions.isCompared(product.id)} onClick={() => actions.toggleCompare(product)}>
              <GitCompareArrows size={17} className={actions.isCompared(product.id) ? 'text-tech' : ''} /> {actions.isCompared(product.id) ? 'Added to compare' : 'Compare Product'}
            </button>
            {actions.compareCount > 0 && (
              <Link to="/compare" className="btn btn-ghost text-tech">
                View comparison ({actions.compareCount})
              </Link>
            )}
          </div>

          <ul className="mt-4 grid gap-2 rounded-2xl bg-gradient-to-br from-mint to-blue-50 p-4 sm:grid-cols-2">
            {product.highlights.map((h) => (
              <li key={h} className="flex items-start gap-2 text-sm font-medium">
                <Check size={17} className="mt-0.5 shrink-0 text-brand-strong" /> {h}
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <PinChecker />
          </div>
          <ul className="mt-4 grid grid-cols-3 gap-2 text-center text-xs font-semibold text-slate-600">
            {([[Truck, 'Delivery options'], [ShieldCheck, 'Demo warranty'], [PackageCheck, 'Complete box']] as const).map(([Icon, label]) => (
              <li key={label} className="rounded-xl border border-line p-3">
                <Icon size={20} className="mx-auto mb-1 text-brand-strong" /> {label}
              </li>
            ))}
          </ul>
          <div className="mt-3">
            <DemoTag>Sample product — not a verified commercial listing</DemoTag>
          </div>
        </div>
      </div>

      <div id="product-tabs" className="mt-14 scroll-mt-32">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'description', label: 'Description' },
            { value: 'specs', label: 'Specifications' },
            { value: 'installation', label: 'Installation' },
            { value: 'package', label: 'In the box' },
            { value: 'warranty', label: 'Warranty' },
            { value: 'reviews', label: `Reviews (${product.reviewCount})` },
            { value: 'faqs', label: 'Product FAQs' },
          ]}
        />
        <div className="py-6">
          {tab === 'description' && (
            <div className="max-w-3xl space-y-3 text-sm leading-relaxed text-slate-600">
              {product.description.split('\n\n').map((p) => (
                <p key={p}>{p}</p>
              ))}
              <h3 className="pt-2 text-base font-extrabold text-ink">Supported applications</h3>
              <ul className="flex flex-wrap gap-2">
                {product.applications.map((a) => (
                  <li key={a} className="rounded-full bg-mint px-3 py-1.5 text-xs font-semibold text-forest">
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {tab === 'specs' && (
            <div className="max-w-3xl overflow-hidden rounded-2xl border border-line">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Technical specifications</caption>
                <tbody>
                  {[...product.specs, ...(product.sensors.length ? [{ label: 'Measures / senses', value: product.sensors.join(', ') }] : []), { label: 'Product type', value: product.productType }].map((row) => (
                    <tr key={row.label} className="border-b border-line last:border-0">
                      <th scope="row" className="w-2/5 bg-mist px-4 py-3 font-semibold">
                        {row.label}
                      </th>
                      <td className="px-4 py-3">{row.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {tab === 'installation' && <p className="max-w-3xl text-sm leading-relaxed text-slate-600">{product.installation}</p>}
          {tab === 'package' && (
            <ul className="grid max-w-2xl gap-2 sm:grid-cols-2">
              {product.packageContents.map((c) => (
                <li key={c} className="flex items-center gap-2 rounded-xl border border-line p-3 text-sm">
                  <PackageCheck size={17} className="text-brand-strong" /> {c}
                </li>
              ))}
            </ul>
          )}
          {tab === 'warranty' && <p className="max-w-3xl text-sm leading-relaxed text-slate-600">{product.warranty}</p>}
          {tab === 'reviews' && <Reviews product={product} />}
          {tab === 'faqs' && (
            <div className="max-w-3xl">
              <Accordion
                items={[
                  { id: 'f1', question: `How is the ${product.name} powered?`, answer: `${product.power}.` },
                  { id: 'f2', question: 'What connectivity does it use?', answer: product.connectivity.includes('None') ? 'It works on its own and needs no network connection.' : `${product.connectivity.join(', ')}. Check coverage at your site before ordering.` },
                  { id: 'f3', question: 'Can I install it myself?', answer: product.installation },
                  { id: 'f4', question: 'What is included?', answer: `${product.packageContents.join(', ')}.` },
                ]}
              />
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-5 text-2xl font-extrabold">Related products</h2>
          <ProductGrid products={related} />
        </section>
      )}
      {recent.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-5 text-2xl font-extrabold">Recently viewed</h2>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {recent.map((p) => (
              <ProductCard key={p.id} product={p} layout="list" />
            ))}
          </div>
        </section>
      )}

      <div className="no-print fixed inset-x-0 bottom-0 z-40 flex items-center gap-2 border-t border-line bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="mr-1 leading-tight">
          <p className="font-display text-base font-extrabold">{inr(price)}</p>
          <p className="text-[11px] text-muted">{variation?.name ?? (stock ? 'In stock' : 'Sold out')}</p>
        </div>
        {buttons(true)}
      </div>
    </div>
  )
}

export default function ProductPage() {
  const { slug } = useParams()
  const product = useStoreProducts().find((p) => p.slug === slug)
  if (!product) return <NotFoundView title="Product not found" text="This product may have been removed or is no longer available." />
  return <Details key={product.id} product={product} />
}
