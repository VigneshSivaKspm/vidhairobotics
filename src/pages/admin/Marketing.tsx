/** Coupons, banners and review moderation. */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { PageHeader } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { PromoCard } from '@/components/customer/PromoCard'
import { Fields, type FieldDef } from '@/components/forms/Fields'
import { ImageInput } from '@/components/forms/ImageInput'
import { Badge, SmartImage, Stars, StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { contentService } from '@/services/contentService'
import { couponService } from '@/services/couponService'
import { reviewService } from '@/services/reviewService'
import { confirmAction } from '@/stores/ui'
import type { Banner, Coupon, Review } from '@/types'
import { fmtDate, inr, toDateInput } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

/* ---------- coupons ---------- */
const amount = z.number({ error: 'Enter a number' }).min(0, 'Cannot be negative')
const couponSchema = z.object({
  code: z.string().trim().min(3, 'At least 3 characters').max(20),
  description: z.string().trim().min(3, 'Describe the offer'),
  type: z.enum(['percent', 'fixed', 'freeShipping']),
  value: amount,
  minOrder: amount,
  maxDiscount: amount,
  startDate: z.string().min(1, 'Required'),
  expiryDate: z.string().min(1, 'Required'),
  usageLimit: amount.int(),
  active: z.boolean(),
})

const couponState = (c: Coupon) => {
  const today = toDateInput(new Date())
  if (!c.active) return 'Inactive'
  if (c.expiryDate < today) return 'Expired'
  if (c.startDate > today) return 'Scheduled'
  if (c.usageLimit && c.usedCount >= c.usageLimit) return 'Used up'
  return 'Active'
}

function CouponForm({ coupon, onDone }: { coupon: Coupon | null; onDone: () => void }) {
  const user = useAdminUser()
  const form = useForm<z.infer<typeof couponSchema>>({
    resolver: zodResolver(couponSchema),
    defaultValues: coupon ?? { code: '', description: '', type: 'percent', value: 10, minOrder: 0, maxDiscount: 0, startDate: toDateInput(new Date()), expiryDate: toDateInput(new Date(Date.now() + 90 * 86_400_000)), usageLimit: 0, active: true },
  })
  const type = useWatch({ control: form.control, name: 'type' })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(couponService.save(v, user.name, coupon?.id), 'Coupon saved')
    if (result.ok) onDone()
  })
  return (
    <form onSubmit={submit} noValidate>
      <Fields
        form={form}
        fields={[
          { name: 'code', label: 'Coupon code' },
          { name: 'type', label: 'Coupon type', type: 'select', options: [{ value: 'percent', label: 'Percentage Discount' }, { value: 'fixed', label: 'Fixed Amount Discount' }, { value: 'freeShipping', label: 'Free Shipping' }] },
          { name: 'description', label: 'Description', wide: true },
          { name: 'value', label: type === 'percent' ? 'Discount value (%)' : 'Discount value (₹)', type: 'number', disabled: type === 'freeShipping' },
          { name: 'minOrder', label: 'Minimum order value (₹)', type: 'number' },
          { name: 'maxDiscount', label: 'Maximum discount (₹)', type: 'number', hint: '0 means no cap' },
          { name: 'usageLimit', label: 'Usage limit', type: 'number', hint: '0 means unlimited' },
          { name: 'startDate', label: 'Start date', type: 'date' },
          { name: 'expiryDate', label: 'Expiry date', type: 'date' },
          { name: 'active', label: 'Active', type: 'checkbox' },
        ]}
      />
      <button className="btn btn-primary mt-5 w-full">Save coupon</button>
    </form>
  )
}

export function Coupons() {
  const user = useAdminUser()
  const coupons = useData('coupons')
  const [editing, setEditing] = useState<Coupon | 'new' | null>(null)
  useSeo('Coupons')

  async function remove(c: Coupon) {
    if (await confirmAction({ title: 'Delete coupon?', message: `${c.code} will stop working immediately.`, confirmText: 'Delete', danger: true })) await notifyResult(couponService.remove(c.id, user.name), 'Coupon deleted')
  }
  const value = (c: Coupon) => (c.type === 'percent' ? `${c.value}%` : c.type === 'fixed' ? inr(c.value) : 'Free shipping')

  const columns: Column<Coupon>[] = [
    { key: 'code', header: 'Code', value: (c) => c.code, cell: (c) => <span className="rounded-md border border-dashed border-brand bg-mint px-2 py-1 text-xs font-bold whitespace-nowrap">{c.code}</span> },
    { key: 'description', header: 'Description', value: (c) => c.description, cell: (c) => <span className="block min-w-44">{c.description}</span> },
    { key: 'value', header: 'Discount', value, cell: (c) => <strong className="whitespace-nowrap">{value(c)}</strong> },
    { key: 'min', header: 'Min. order', align: 'right', value: (c) => c.minOrder, cell: (c) => (c.minOrder ? inr(c.minOrder) : '—') },
    { key: 'validity', header: 'Validity', value: (c) => c.expiryDate, cell: (c) => <span className="text-xs whitespace-nowrap text-muted">{fmtDate(c.startDate)} – {fmtDate(c.expiryDate)}</span> },
    { key: 'used', header: 'Used', align: 'right', value: (c) => c.usedCount, cell: (c) => `${c.usedCount}${c.usageLimit ? ` / ${c.usageLimit}` : ''}` },
    { key: 'state', header: 'State', value: couponState, cell: (c) => <Badge tone={couponState(c) === 'Active' ? 'green' : couponState(c) === 'Scheduled' ? 'blue' : 'slate'}>{couponState(c)}</Badge> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (c) => (
        <div className="flex justify-end">
          <button className="icon-btn size-9" aria-label={`Edit ${c.code}`} onClick={() => setEditing(c)}>
            <Pencil size={15} />
          </button>
          <button className="icon-btn size-9 text-red-600" aria-label={`Delete ${c.code}`} onClick={() => remove(c)}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Coupons & Discounts" description="Validated at checkout for eligibility, dates and usage limits." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Create coupon</button>} />
      <DataTable rows={coupons} columns={columns} rowId={(c) => c.id} search={(c) => `${c.code} ${c.description}`} exportName="coupons" />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Create coupon' : 'Edit coupon'}>
        {editing && <CouponForm coupon={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}

/* ---------- banners ---------- */
const bannerSchema = z.object({
  placement: z.enum(['hero', 'promo']),
  eyebrow: z.string().max(60),
  title: z.string().trim().min(3, 'Enter a title').max(90),
  subtitle: z.string().max(220),
  buttonText: z.string().max(30),
  buttonLink: z.string().trim(),
  secondaryText: z.string().max(30),
  secondaryLink: z.string().trim(),
  theme: z.enum(['green', 'blue', 'amber', 'lime', 'teal', 'violet']),
  layout: z.enum(['split', 'overlay', 'compact']),
  order: z.number({ error: 'Enter a number' }).int().min(0),
  active: z.boolean(),
})

const heroFields: FieldDef<z.infer<typeof bannerSchema>>[] = [
  { name: 'secondaryText', label: 'Second button text' },
  { name: 'secondaryLink', label: 'Second button link' },
]
const promoFields: FieldDef<z.infer<typeof bannerSchema>>[] = [{ name: 'layout', label: 'Layout', type: 'select', options: ['split', 'overlay', 'compact'] }]

function BannerForm({ banner, onDone }: { banner: Banner | null; onDone: () => void }) {
  const user = useAdminUser()
  const banners = useData('banners')
  const [image, setImage] = useState([banner?.image ?? '/images/banners/hero.svg'])
  const form = useForm<z.infer<typeof bannerSchema>>({
    resolver: zodResolver(bannerSchema),
    defaultValues: banner ?? { placement: 'promo', eyebrow: '', title: '', subtitle: '', buttonText: 'Shop now', buttonLink: '/shop', secondaryText: '', secondaryLink: '', theme: 'green', layout: 'split', order: banners.length + 1, active: true },
  })
  const values = useWatch({ control: form.control }) as z.infer<typeof bannerSchema>
  const preview: Banner = { ...values, id: 'preview', image: image[0] ?? '' }
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(contentService.saveBanner({ ...v, image: image[0] ?? '/images/placeholder.svg' }, user.name, banner?.id), 'Banner saved and live')
    if (result.ok) onDone()
  })

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div>
        <p className="label">Live preview</p>
        {values.placement === 'promo' ? (
          <PromoCard banner={preview} preview />
        ) : (
          <div className="grid items-center gap-4 rounded-2xl bg-gradient-to-br from-mint to-blue-50 p-4 sm:grid-cols-2">
            <div>
              <p className="eyebrow">{preview.eyebrow}</p>
              <p className="font-display text-2xl font-extrabold">{preview.title || 'Banner title'}</p>
              <p className="mt-1 text-sm text-muted">{preview.subtitle}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {preview.buttonText && <span className="btn btn-primary btn-sm">{preview.buttonText}</span>}
                {preview.secondaryText && <span className="btn btn-outline btn-sm">{preview.secondaryText}</span>}
              </div>
            </div>
            <SmartImage src={preview.image} alt="" className="aspect-[4/3] w-full rounded-xl object-cover object-right" />
          </div>
        )}
      </div>
      <Fields
        form={form}
        fields={[
          { name: 'placement', label: 'Placement', type: 'select', options: [{ value: 'hero', label: 'Hero carousel' }, { value: 'promo', label: 'Promotional banner' }] },
          { name: 'theme', label: 'Colour theme', type: 'select', options: ['green', 'blue', 'amber', 'lime', 'teal', 'violet'] },
          { name: 'eyebrow', label: 'Eyebrow text' },
          { name: 'title', label: 'Title' },
          { name: 'subtitle', label: 'Description', wide: true },
          { name: 'buttonText', label: 'Button text' },
          { name: 'buttonLink', label: 'Button link', hint: 'e.g. /category/smart-irrigation' },
          ...(values.placement === 'hero' ? heroFields : promoFields),
          { name: 'order', label: 'Display order', type: 'number' },
          { name: 'active', label: 'Active', type: 'checkbox' },
        ]}
      />
      <ImageInput label="Banner image" value={image.filter(Boolean)} onChange={setImage} />
      <button className="btn btn-primary w-full">Save banner</button>
    </form>
  )
}

export function Banners() {
  const user = useAdminUser()
  const banners = useData('banners')
  const [tab, setTab] = useState<'hero' | 'promo'>('hero')
  const [editing, setEditing] = useState<Banner | 'new' | null>(null)
  useSeo('Banners')
  const list = banners.filter((b) => b.placement === tab).sort((a, b) => a.order - b.order)

  async function remove(b: Banner) {
    if (await confirmAction({ title: 'Delete banner?', message: `“${b.title}” will be removed from the homepage.`, confirmText: 'Delete', danger: true })) await notifyResult(contentService.removeBanner(b.id, user.name), 'Banner deleted')
  }

  return (
    <>
      <PageHeader
        title="Promotional Banners"
        description="Hero slides and promotional banners on the homepage."
        actions={
          <>
            <Link to="/admin/content" className="btn btn-outline">
              Announcement bar & sections
            </Link>
            <button className="btn btn-primary" onClick={() => setEditing('new')}>
              <Plus size={16} /> Add banner
            </button>
          </>
        }
      />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'hero', label: 'Hero banners' }, { value: 'promo', label: 'Promotional banners' }]} />
      </div>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((b) => (
          <li key={b.id} className="card overflow-hidden">
            <SmartImage src={b.image} alt="" className={`h-40 w-full bg-mist ${b.image.includes('-cut.') ? 'object-contain' : 'object-cover object-right'}`} />
            <div className="p-4">
              <div className="flex items-center justify-between gap-2">
                <StatusBadge status={b.active ? 'Active' : 'Inactive'} />
                <span className="text-xs text-muted">Order {b.order}</span>
              </div>
              <h2 className="mt-2 font-extrabold">{b.title}</h2>
              <p className="truncate text-xs text-muted">{b.buttonLink}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn btn-outline btn-sm" onClick={() => setEditing(b)} aria-label={`Edit banner ${b.title}`}>
                  <Pencil size={13} /> Edit
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => notifyResult(contentService.saveBanner({ ...b, active: !b.active }, user.name, b.id), b.active ? 'Banner hidden' : 'Banner shown')}>
                  {b.active ? 'Deactivate' : 'Activate'}
                </button>
                <button className="btn btn-ghost btn-sm text-red-600" onClick={() => remove(b)} aria-label={`Delete banner ${b.title}`}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add banner' : 'Edit banner'} size="lg">
        {editing && <BannerForm banner={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}

/* ---------- reviews ---------- */
export function Reviews() {
  const user = useAdminUser()
  const reviews = useData('reviews')
  const products = useData('products')
  const [tab, setTab] = useState<'All' | Review['status']>(() => (reviews.some((r) => r.status === 'Pending') ? 'Pending' : 'All'))
  const [rating, setRating] = useState('')
  useSeo('Reviews')
  const name = (r: Review) => products.find((p) => p.id === r.productId)?.name ?? '—'

  async function remove(r: Review) {
    if (await confirmAction({ title: 'Remove review?', message: 'The review is deleted and the product rating recalculated.', confirmText: 'Remove', danger: true })) await notifyResult(reviewService.remove(r.id, user.name), 'Review removed')
  }

  const columns: Column<Review>[] = [
    { key: 'product', header: 'Product', value: name, cell: (r) => <Link className="block min-w-40 font-semibold hover:underline" to={`/admin/products/${r.productId}/edit`}>{name(r)}</Link> },
    { key: 'rating', header: 'Rating', value: (r) => r.rating, cell: (r) => <Stars value={r.rating} /> },
    { key: 'content', header: 'Review', value: (r) => `${r.title}: ${r.comment}`, cell: (r) => <div className="min-w-60"><strong>{r.title}</strong><p className="text-muted">{r.comment}</p></div> },
    { key: 'customer', header: 'Customer', value: (r) => r.customerName, cell: (r) => <Link className="whitespace-nowrap hover:underline" to={`/admin/customers/${r.customerId}`}>{r.customerName}</Link> },
    { key: 'date', header: 'Date', value: (r) => r.createdAt, cell: (r) => <span className="whitespace-nowrap">{fmtDate(r.createdAt)}</span> },
    { key: 'status', header: 'Status', value: (r) => r.status, cell: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => (
        <div className="flex justify-end">
          {r.status !== 'Approved' && (
            <button className="icon-btn size-9 text-brand-strong" aria-label={`Approve review by ${r.customerName}`} title="Approve" onClick={() => notifyResult(reviewService.moderate(r.id, 'Approved', user.name), 'Review approved and published')}>
              <Check size={17} />
            </button>
          )}
          {r.status !== 'Rejected' && (
            <button className="icon-btn size-9 text-amber-700" aria-label={`Reject review by ${r.customerName}`} title="Reject" onClick={() => notifyResult(reviewService.moderate(r.id, 'Rejected', user.name), 'Review rejected')}>
              <X size={17} />
            </button>
          )}
          <button className="icon-btn size-9 text-red-600" aria-label={`Remove review by ${r.customerName}`} title="Remove" onClick={() => remove(r)}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Reviews & Ratings" description="Only approved reviews appear on product pages and count towards ratings." />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={(['All', 'Pending', 'Approved', 'Rejected'] as const).map((s) => ({ value: s, label: `${s} (${s === 'All' ? reviews.length : reviews.filter((r) => r.status === s).length})` }))} />
      </div>
      <DataTable
        key={tab}
        rows={reviews.filter((r) => (tab === 'All' || r.status === tab) && (!rating || r.rating === Number(rating)))}
        columns={columns}
        rowId={(r) => r.id}
        search={(r) => `${name(r)} ${r.customerName} ${r.title} ${r.comment}`}
        exportName="reviews"
        filters={<FilterSelect label="Rating" value={rating} onChange={setRating} options={['5', '4', '3', '2', '1'].map((n) => ({ value: n, label: `${n} stars` }))} />}
      />
    </>
  )
}
