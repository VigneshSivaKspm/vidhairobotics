/** Homepage content, website pages and FAQs. */
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader, Panel } from '@/components/admin/common'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { Fields } from '@/components/forms/Fields'
import { StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useData, useSettings } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { contentService } from '@/services/contentService'
import { productService } from '@/services/productService'
import { settingsService } from '@/services/settingsService'
import { confirmAction } from '@/stores/ui'
import type { Announcement, Faq, HomeSection, PageSlug, Testimonial } from '@/types'
import { fmtDate, uid } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import { RichText } from '../customer/Info'

function Sections() {
  const user = useAdminUser()
  const saved = useData('home').sections
  const [sections, setSections] = useState<HomeSection[]>(() => [...saved].sort((a, b) => a.order - b.order))
  const set = (i: number, patch: Partial<HomeSection>) => setSections((s) => s.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const move = (i: number, by: number) =>
    setSections((s) => {
      const next = [...s]
      ;[next[i], next[i + by]] = [next[i + by]!, next[i]!]
      return next
    })
  const save = () => notifyResult(contentService.saveHome({ sections: sections.map((s, i) => ({ ...s, order: i + 1 })) }, user.name), 'Homepage sections saved')

  return (
    <Panel title="Homepage sections" action={<button className="btn btn-primary btn-sm" onClick={save}>Save sections</button>}>
      <ul className="space-y-2">
        {sections.map((s, i) => (
          <li key={s.id} className="rounded-xl border border-line">
            <div className="flex items-center gap-2 p-2.5">
              <label className="flex flex-1 items-center gap-2.5 text-sm font-bold">
                <input type="checkbox" checked={s.visible} onChange={(e) => set(i, { visible: e.target.checked })} aria-label={`Show ${s.title}`} />
                <span className="capitalize">{s.id.replace(/([A-Z])/g, ' $1')}</span>
              </label>
              <button className="icon-btn size-8" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${s.id} up`}>
                <ArrowUp size={14} />
              </button>
              <button className="icon-btn size-8" disabled={i === sections.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${s.id} down`}>
                <ArrowDown size={14} />
              </button>
            </div>
            {!['hero', 'highlights'].includes(s.id) && (
              <details className="border-t border-line px-3 py-2">
                <summary className="text-xs font-semibold text-muted">Edit titles and button</summary>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {(
                    [
                      ['title', 'Section title'],
                      ['description', 'Section description'],
                      ['buttonText', 'Button text'],
                      ['buttonLink', 'Button link'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="text-xs font-semibold">
                      {label}
                      <input className="input mt-1" value={s[key]} onChange={(e) => set(i, { [key]: e.target.value })} />
                    </label>
                  ))}
                </div>
              </details>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  )
}

function Announcements() {
  const user = useAdminUser()
  const saved = useData('home').announcements
  const [list, setList] = useState<Announcement[]>(saved)
  const set = (id: string, patch: Partial<Announcement>) => setList((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  return (
    <Panel title="Announcement bar" action={<button className="btn btn-primary btn-sm" onClick={() => notifyResult(contentService.saveHome({ announcements: list.filter((a) => a.text.trim()) }, user.name), 'Announcements saved')}>Save</button>}>
      <ul className="space-y-2">
        {list.map((a, i) => (
          <li key={a.id} className="flex items-center gap-2">
            <input type="checkbox" checked={a.active} onChange={(e) => set(a.id, { active: e.target.checked })} aria-label={`Show announcement ${i + 1}`} />
            <input className="input" value={a.text} maxLength={90} onChange={(e) => set(a.id, { text: e.target.value })} aria-label={`Announcement ${i + 1}`} />
            <button className="icon-btn text-red-600" onClick={() => setList(list.filter((x) => x.id !== a.id))} aria-label={`Delete announcement ${i + 1}`}>
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      <button className="btn btn-outline btn-sm mt-2" onClick={() => setList([...list, { id: uid('an'), text: '', active: true }])}>
        <Plus size={14} /> Add message
      </button>
    </Panel>
  )
}

function Featured() {
  const user = useAdminUser()
  const home = useData('home')
  const categories = useData('categories')
  const products = useData('products')
  const toggleCategory = (id: string) => {
    const ids = home.featuredCategoryIds
    void notifyResult(contentService.saveHome({ featuredCategoryIds: ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id] }, user.name), 'Featured categories updated')
  }
  const picker = (title: string, key: 'featured' | 'bestSeller') => (
    <Panel title={`${title} (${products.filter((p) => p[key]).length})`}>
      <ul className="max-h-72 space-y-1 overflow-y-auto">
        {products.map((p) => (
          <li key={p.id}>
            <label className="flex min-h-9 items-center gap-2.5 text-sm">
              <input type="checkbox" checked={p[key]} onChange={(e) => notifyResult(productService.update([p.id], { [key]: e.target.checked }, user.name), `${title} updated`)} />
              <span className="flex-1">{p.name}</span>
              {!p.active && <StatusBadge status="Inactive" />}
            </label>
          </li>
        ))}
      </ul>
    </Panel>
  )
  return (
    <div className="space-y-4">
      <Panel title="Featured categories">
        <p className="mb-2 text-xs text-muted">The first eight selected appear in the homepage grid, in the order selected.</p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const i = home.featuredCategoryIds.indexOf(c.id)
            return (
              <button key={c.id} className={`btn btn-sm ${i >= 0 ? 'btn-dark' : 'btn-outline'}`} aria-pressed={i >= 0} onClick={() => toggleCategory(c.id)}>
                {i >= 0 && <span className="text-[10px] opacity-70">{i + 1}</span>}
                {c.name}
              </button>
            )
          })}
        </div>
      </Panel>
      <div className="grid gap-4 md:grid-cols-2">
        {picker('Featured products', 'featured')}
        {picker('Best-selling products', 'bestSeller')}
      </div>
    </div>
  )
}

function Testimonials() {
  const user = useAdminUser()
  const saved = useData('home').testimonials
  const [list, setList] = useState<Testimonial[]>(saved)
  const set = (id: string, patch: Partial<Testimonial>) => setList((l) => l.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  return (
    <Panel title="Sample testimonials" action={<button className="btn btn-primary btn-sm" onClick={() => notifyResult(contentService.saveHome({ testimonials: list }, user.name), 'Testimonials saved')}>Save</button>}>
      <p className="mb-3 text-xs text-muted">Shown with a “Sample testimonial” label until real farmer feedback is supplied.</p>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((t) => (
          <div key={t.id} className="space-y-2 rounded-xl bg-mist p-3">
            <input className="input" aria-label="Name" value={t.name} onChange={(e) => set(t.id, { name: e.target.value })} />
            <input className="input" aria-label="Location" value={t.location} onChange={(e) => set(t.id, { location: e.target.value })} />
            <textarea className="input" rows={3} aria-label="Quote" value={t.quote} onChange={(e) => set(t.id, { quote: e.target.value })} />
            <div className="flex justify-between">
              <select className="input w-auto" aria-label="Rating" value={t.rating} onChange={(e) => set(t.id, { rating: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} stars
                  </option>
                ))}
              </select>
              <button className="icon-btn text-red-600" aria-label={`Delete testimonial by ${t.name}`} onClick={() => setList(list.filter((x) => x.id !== t.id))}>
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <button className="btn btn-outline btn-sm mt-3" onClick={() => setList([...list, { id: uid('t'), name: 'Sample name', location: 'Village, State', rating: 5, quote: 'Sample quote.' }])}>
        <Plus size={14} /> Add testimonial
      </button>
    </Panel>
  )
}

export function HomepageContent() {
  const [tab, setTab] = useState<'sections' | 'featured' | 'testimonials'>('sections')
  useSeo('Homepage content')
  return (
    <>
      <PageHeader
        title="Homepage Content"
        description="Saved changes appear on the customer homepage immediately."
        actions={
          <>
            <Link to="/admin/banners" className="btn btn-outline">
              Manage banners
            </Link>
            <a href="/" target="_blank" rel="noreferrer" className="btn btn-outline">
              <ExternalLink size={15} /> Preview homepage
            </a>
          </>
        }
      />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'sections', label: 'Sections & announcements' }, { value: 'featured', label: 'Featured content' }, { value: 'testimonials', label: 'Testimonials' }]} />
      </div>
      {tab === 'sections' && (
        <div className="grid items-start gap-4 xl:grid-cols-[1fr_420px]">
          <Sections />
          <Announcements />
        </div>
      )}
      {tab === 'featured' && <Featured />}
      {tab === 'testimonials' && <Testimonials />}
    </>
  )
}

function PageEditor({ slug }: { slug: PageSlug }) {
  const user = useAdminUser()
  const page = useData('pages').find((p) => p.slug === slug)!
  const [title, setTitle] = useState(page.title)
  const [content, setContent] = useState(page.content)
  const save = (e: FormEvent) => {
    e.preventDefault()
    void notifyResult(contentService.savePage(slug, title.trim(), content.trim(), user.name), 'Page published')
  }
  return (
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Panel title="Edit" action={<a href={`/${slug}`} target="_blank" rel="noreferrer" className="link text-xs">View page</a>}>
        <form onSubmit={save} className="space-y-3">
          <label className="label">
            Page title
            <input className="input mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="label">
            Content
            <textarea className="input mt-1 font-mono text-[13px]" rows={20} value={content} onChange={(e) => setContent(e.target.value)} />
          </label>
          <p className="text-xs text-muted">Blank line between blocks. “## ” heading, “- ” bullet, “&gt; ” notice. Last updated {fmtDate(page.updatedAt)}.</p>
          <button className="btn btn-primary">Save and publish</button>
        </form>
      </Panel>
      <Panel title="Preview">
        <h2 className="mb-4 text-2xl font-extrabold">{title}</h2>
        <RichText content={content} />
      </Panel>
    </div>
  )
}

const siteSchema = z.object({
  tagline: z.string().trim().min(2),
  email: z.string().trim().email('Enter a valid email'),
  phone: z.string().trim().min(5),
  address: z.string().trim().min(5),
  about: z.string().trim().min(10),
  copyright: z.string().trim().min(3),
  seoTitle: z.string().trim().min(5).max(70),
  seoDescription: z.string().trim().min(10).max(170),
  facebook: z.string().trim(),
  instagram: z.string().trim(),
  youtube: z.string().trim(),
  linkedin: z.string().trim(),
  twitter: z.string().trim(),
})

function SiteDetails() {
  const user = useAdminUser()
  const s = useSettings()
  const form = useForm<z.infer<typeof siteSchema>>({
    resolver: zodResolver(siteSchema),
    defaultValues: { tagline: s.general.tagline, email: s.general.email, phone: s.general.phone, address: s.general.address, ...s.footer, seoTitle: s.seo.title, seoDescription: s.seo.description, ...s.social },
  })
  const submit = form.handleSubmit(async (v) => {
    await notifyResult(
      settingsService.save(
        {
          general: { ...s.general, tagline: v.tagline, email: v.email, phone: v.phone, address: v.address },
          footer: { about: v.about, copyright: v.copyright },
          seo: { title: v.seoTitle, description: v.seoDescription },
          social: { facebook: v.facebook, instagram: v.instagram, youtube: v.youtube, linkedin: v.linkedin, twitter: v.twitter },
        },
        user.name,
      ),
      'Website details saved',
    )
  })
  return (
    <form onSubmit={submit} noValidate className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title="Company & contact">
        <Fields form={form} columns={1} fields={[{ name: 'tagline', label: 'Company tagline' }, { name: 'email', label: 'Contact email' }, { name: 'phone', label: 'Contact number' }, { name: 'address', label: 'Business address', type: 'textarea', rows: 2 }, { name: 'about', label: 'Footer introduction', type: 'textarea', rows: 3 }, { name: 'copyright', label: 'Copyright line' }]} />
      </Panel>
      <div className="space-y-4">
        <Panel title="Search metadata">
          <Fields form={form} columns={1} fields={[{ name: 'seoTitle', label: 'Website SEO title' }, { name: 'seoDescription', label: 'Website meta description', type: 'textarea', rows: 3 }]} />
        </Panel>
        <Panel title="Social media links">
          <Fields form={form} columns={1} fields={(['facebook', 'instagram', 'youtube', 'linkedin', 'twitter'] as const).map((n) => ({ name: n, label: n === 'twitter' ? 'X (Twitter)' : n[0]!.toUpperCase() + n.slice(1), type: 'url' as const, hint: n === 'twitter' ? 'Leave blank to hide an icon' : undefined }))} />
        </Panel>
        <button className="btn btn-primary w-full">Save website details</button>
      </div>
    </form>
  )
}

const PAGE_TABS = [
  { value: 'about', label: 'About Us' },
  { value: 'privacy-policy', label: 'Privacy' },
  { value: 'terms-and-conditions', label: 'Terms' },
  { value: 'shipping-policy', label: 'Shipping' },
  { value: 'cancellation-policy', label: 'Cancellation' },
  { value: 'return-policy', label: 'Returns' },
  { value: 'details', label: 'Contact, footer & SEO' },
] as const

export function WebsitePages() {
  const [tab, setTab] = useState<(typeof PAGE_TABS)[number]['value']>('about')
  useSeo('Website pages')
  return (
    <>
      <PageHeader title="Website Pages" description="Policy pages are draft placeholders until approved by the business." />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={PAGE_TABS} />
      </div>
      {tab === 'details' ? <SiteDetails /> : <PageEditor key={tab} slug={tab} />}
    </>
  )
}

const faqSchema = z.object({
  question: z.string().trim().min(8, 'Write the question'),
  answer: z.string().trim().min(10, 'Write the answer'),
  category: z.string().trim().min(2, 'Enter a group name'),
  order: z.number({ error: 'Enter a number' }).int().min(0),
  onHomepage: z.boolean(),
  active: z.boolean(),
})

function FaqForm({ faq, onDone }: { faq: Faq | null; onDone: () => void }) {
  const user = useAdminUser()
  const count = useData('faqs').length
  const form = useForm<z.infer<typeof faqSchema>>({ resolver: zodResolver(faqSchema), defaultValues: faq ?? { question: '', answer: '', category: 'Basics', order: count + 1, onHomepage: false, active: true } })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(contentService.saveFaq(v, user.name, faq?.id), 'FAQ saved')
    if (result.ok) onDone()
  })
  return (
    <form onSubmit={submit} noValidate>
      <Fields form={form} fields={[{ name: 'question', label: 'Question', wide: true }, { name: 'answer', label: 'Answer', type: 'textarea' }, { name: 'category', label: 'Group' }, { name: 'order', label: 'Display order', type: 'number' }, { name: 'onHomepage', label: 'Show on homepage', type: 'checkbox' }, { name: 'active', label: 'Active', type: 'checkbox' }]} />
      <button className="btn btn-primary mt-5 w-full">Save FAQ</button>
    </form>
  )
}

export function Faqs() {
  const user = useAdminUser()
  const faqs = useData('faqs')
  const [editing, setEditing] = useState<Faq | 'new' | null>(null)
  useSeo('FAQs')

  async function remove(f: Faq) {
    if (await confirmAction({ title: 'Delete FAQ?', message: f.question, confirmText: 'Delete', danger: true })) await notifyResult(contentService.removeFaq(f.id, user.name), 'FAQ deleted')
  }

  const columns: Column<Faq>[] = [
    { key: 'order', header: '#', align: 'right', value: (f) => f.order, cell: (f) => f.order },
    { key: 'question', header: 'Question', value: (f) => f.question, cell: (f) => <div className="min-w-64"><strong>{f.question}</strong><p className="line-clamp-2 text-muted">{f.answer}</p></div> },
    { key: 'category', header: 'Group', value: (f) => f.category, cell: (f) => f.category },
    { key: 'home', header: 'Homepage', value: (f) => (f.onHomepage ? 'Yes' : 'No'), cell: (f) => (f.onHomepage ? 'Yes' : 'No') },
    { key: 'status', header: 'Status', value: (f) => (f.active ? 'Active' : 'Inactive'), cell: (f) => <StatusBadge status={f.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (f) => (
        <div className="flex justify-end">
          <button className="icon-btn size-9" aria-label={`Edit FAQ ${f.question}`} onClick={() => setEditing(f)}>
            <Pencil size={15} />
          </button>
          <button className="icon-btn size-9 text-red-600" aria-label={`Delete FAQ ${f.question}`} onClick={() => remove(f)}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="FAQs" actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add FAQ</button>} />
      <DataTable rows={[...faqs].sort((a, b) => a.order - b.order)} columns={columns} rowId={(f) => f.id} search={(f) => `${f.question} ${f.answer}`} exportName="faqs" pageSize={15} />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add FAQ' : 'Edit FAQ'}>
        {editing && <FaqForm faq={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}
