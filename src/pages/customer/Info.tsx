/** About, contact, FAQ and policy pages — all content is editable in the admin panel. */
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { CheckCircle2, Mail, MapPin, Phone, Search } from 'lucide-react'
import { Fields } from '@/components/forms/Fields'
import { Accordion, Breadcrumbs, EmptyState } from '@/components/ui'
import { ENQUIRY_SUBJECTS } from '@/constants'
import { useCustomer, useData, useSettings } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { supportService } from '@/services/supportService'
import type { PageSlug } from '@/types'
import { fmtDate } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import * as rules from '@/utils/schemas'
import { NotFoundView } from '../NotFound'

/** Renders the plain-text page format: "## " headings, "- " bullets, "> " notices. */
export function RichText({ content }: { content: string }) {
  return (
    <div className="space-y-4 leading-relaxed text-slate-600">
      {content.split(/\n{2,}/).map((block, i) => {
        const lines = block.split('\n')
        const heading = lines[0]!.startsWith('## ') ? lines.shift()!.slice(3) : null
        const bullets = lines.filter((l) => l.startsWith('- '))
        const rest = lines.filter((l) => !l.startsWith('- ')).join(' ')
        return (
          <div key={i}>
            {heading && <h2 className="mb-2 text-xl font-extrabold text-ink">{heading}</h2>}
            {rest.startsWith('> ') ? <p className="rounded-xl border-l-4 border-sun bg-amber-50 p-4 text-sm text-amber-900">{rest.slice(2)}</p> : rest && <p>{rest}</p>}
            {bullets.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-brand">
                {bullets.map((b) => (
                  <li key={b}>{b.slice(2)}</li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function Policy() {
  const slug = useLocation().pathname.slice(1) as PageSlug
  const page = useData('pages').find((p) => p.slug === slug)
  useSeo(page?.title)
  if (!page) return <NotFoundView />
  const about = slug === 'about'

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: page.title }]} />
      <header className="mt-4 overflow-hidden rounded-[2rem] bg-gradient-to-br from-mint via-lime-50 to-blue-50">
        <div className={about ? 'grid items-center gap-6 lg:grid-cols-2' : ''}>
          <div className="p-6 sm:p-10">
            <p className="eyebrow">{about ? 'Our story' : 'Customer information'}</p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{page.title}</h1>
            <p className="mt-2 text-sm text-muted">Last updated {fmtDate(page.updatedAt)}</p>
          </div>
          {about && <img src="/images/photos/farmer-ploughing.jpg" alt="A farmer ploughing a flooded paddy field" className="h-64 w-full object-cover lg:h-80" />}
        </div>
      </header>
      <div className="mx-auto max-w-3xl py-10">
        <RichText content={page.content} />
        {about && (
          <div className="mt-8 flex flex-wrap gap-2">
            <Link to="/shop" className="btn btn-primary">
              Explore products
            </Link>
            <Link to="/contact" className="btn btn-outline">
              Contact us
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}

export function Faq() {
  const faqs = useData('faqs').filter((f) => f.active).sort((a, b) => a.order - b.order)
  const [query, setQuery] = useState('')
  const shown = faqs.filter((f) => `${f.question} ${f.answer}`.toLowerCase().includes(query.toLowerCase()))
  const groups = [...new Set(shown.map((f) => f.category))]
  useSeo('Frequently Asked Questions')

  return (
    <div className="container-x max-w-4xl py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'FAQs' }]} />
      <h1 className="h-section mt-4">Frequently asked questions</h1>
      <div className="relative mt-5">
        <Search size={17} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
        <input className="input pl-10" type="search" placeholder="Search questions…" aria-label="Search questions" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      {groups.length === 0 && <EmptyState title="No matching questions" text="Try different words, or send us an enquiry." action={<Link to="/contact" className="btn btn-primary">Contact us</Link>} />}
      {groups.map((g) => (
        <section key={g} className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold">{g}</h2>
          <Accordion items={shown.filter((f) => f.category === g)} />
        </section>
      ))}
    </div>
  )
}

const schema = z.object({
  name: rules.name,
  email: rules.email,
  phone: rules.phone,
  subject: z.string().min(1, 'Choose a subject'),
  message: z.string().trim().min(10, 'Write at least 10 characters').max(1500),
})

export function Contact() {
  const { general } = useSettings()
  const customer = useCustomer()
  const [sent, setSent] = useState('')
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { name: customer?.name ?? '', email: customer?.email ?? '', phone: customer?.phone ?? '', subject: '', message: '' } })
  useSeo('Contact Us', 'Send an enquiry to Vidhai Robotics.')

  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(supportService.submitEnquiry(v), 'Enquiry sent')
    if (result.ok) {
      setSent(result.data)
      form.reset()
    }
  })

  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />
      <h1 className="h-section mt-4">Talk to us about your farm</h1>
      <p className="mt-2 text-muted">Questions about products, installation or group orders.</p>
      <div className="mt-8 grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-3">
          {([[Phone, 'Phone', general.phone, 'bg-mint text-brand-strong'], [Mail, 'Email', general.email, 'bg-blue-50 text-tech'], [MapPin, 'Address', general.address, 'bg-amber-50 text-amber-700']] as const).map(([Icon, label, value, tone]) => (
            <div key={label} className="card flex items-start gap-3 p-4">
              <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}>
                <Icon size={19} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold">{label}</h2>
                <p className="text-sm break-words text-muted">{value}</p>
              </div>
            </div>
          ))}
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">Placeholder contact details for demonstration. Enquiries are saved to the demo database and appear in the admin panel.</p>
          <img src="/images/banners/water.svg" alt="" className="hidden aspect-[16/9] w-full rounded-2xl object-cover object-right lg:block" />
        </div>
        <div className="card p-5 sm:p-7">
          {sent ? (
            <EmptyState
              icon={CheckCircle2}
              title="Thank you, we have your enquiry"
              text={`Your reference is ${sent}.`}
              action={
                <button className="btn btn-outline" onClick={() => setSent('')}>
                  Send another
                </button>
              }
            />
          ) : (
            <form onSubmit={submit} noValidate>
              <Fields
                form={form}
                fields={[
                  { name: 'name', label: 'Name', autoComplete: 'name' },
                  { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
                  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
                  { name: 'subject', label: 'Subject', type: 'select', options: [{ value: '', label: 'Select a subject' }, ...ENQUIRY_SUBJECTS] },
                  { name: 'message', label: 'Message', type: 'textarea', rows: 6 },
                ]}
              />
              <button className="btn btn-primary mt-5" disabled={form.formState.isSubmitting}>
                Send enquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
