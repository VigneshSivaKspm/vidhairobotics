import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Activity, ArrowRight, BarChart3, ChevronLeft, ChevronRight, Cpu, Droplets, Headset, Leaf, Lightbulb, Lock, MonitorSmartphone, Quote, Radio, Recycle, Send, ShieldCheck, Sprout, Tractor, Wrench } from 'lucide-react'
import { toast } from 'sonner'
import { Hero } from '@/components/customer/Hero'
import { PromoCard } from '@/components/customer/PromoCard'
import { ProductCard, ProductGrid } from '@/components/customer/ProductCard'
import { Accordion, SmartImage, Stars } from '@/components/ui'
import { SOLUTIONS } from '@/constants/solutions'
import { useData, useStoreProducts } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { contentService } from '@/services/contentService'
import type { HomeSection, SectionKey } from '@/types'
import { initials } from '@/utils/format'

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.08 }} transition={{ duration: 0.5 }}>
      {children}
    </motion.div>
  )
}

function Heading({ section, center }: { section: HomeSection; center?: boolean }) {
  return (
    <div className={`mb-7 flex flex-wrap items-end gap-4 ${center ? 'justify-center text-center' : 'justify-between'}`}>
      <div className="max-w-2xl">
        <h2 className="h-section">{section.title}</h2>
        {section.description && <p className="mt-2 text-muted">{section.description}</p>}
      </div>
      {!center && section.buttonText && section.buttonLink && (
        <Link to={section.buttonLink} className="btn btn-outline">
          {section.buttonText} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

const HIGHLIGHTS = [
  { icon: Cpu, title: 'Smart Farming Technology', text: 'Sensors and controllers for the field', tone: 'bg-mint text-brand-strong' },
  { icon: Tractor, title: 'Farmer-Friendly Solutions', text: 'Practical and easy to use', tone: 'bg-lime-50 text-lime-700' },
  { icon: Lock, title: 'Secure Shopping', text: 'Demo checkout, no card data', tone: 'bg-blue-50 text-tech' },
  { icon: Headset, title: 'Technical Assistance', text: 'Tickets and enquiries', tone: 'bg-violet-50 text-violet-700' },
  { icon: Wrench, title: 'Easy Installation', text: 'Guides on every product', tone: 'bg-amber-50 text-amber-700' },
  { icon: ShieldCheck, title: 'Quality Products', text: 'Clear specs before you buy', tone: 'bg-teal-50 text-teal-700' },
]

const TECH = [
  { icon: MonitorSmartphone, title: 'Remote Farm Monitoring', text: 'Check tank, soil and weather readings without visiting every plot.' },
  { icon: Droplets, title: 'Intelligent Irrigation', text: 'Water by schedule and soil condition rather than by habit.' },
  { icon: BarChart3, title: 'Sensor-Based Decisions', text: 'Use observations from your own field to plan the next step.' },
  { icon: Radio, title: 'Farm Automation', text: 'Let controllers handle repetitive switching and alert you to faults.' },
  { icon: Recycle, title: 'Efficient Resource Management', text: 'Keep an eye on water and power use across the season.' },
]

const STEPS = [
  { icon: Wrench, title: 'Install Smart Devices', text: 'Place sensors in the field and controllers at the pump or valve.', tone: 'from-blue-500 to-cyan-500' },
  { icon: Activity, title: 'Collect Farm Data', text: 'Devices record moisture, weather and water levels.', tone: 'from-teal-500 to-emerald-500' },
  { icon: MonitorSmartphone, title: 'Monitor Conditions', text: 'View readings and alerts on a phone or display.', tone: 'from-green-600 to-lime-500' },
  { icon: Lightbulb, title: 'Make Informed Decisions', text: 'Irrigate, spray or wait — with better information.', tone: 'from-amber-500 to-orange-500' },
]

function Categories({ section }: { section: HomeSection }) {
  const categories = useData('categories')
  const ids = useData('home').featuredCategoryIds
  const products = useStoreProducts()
  const list = ids.map((id) => categories.find((c) => c.id === id && c.active)).filter((c) => !!c).slice(0, 8)
  // Bento rhythm on large screens: two large tiles, then smaller ones.
  const spans = ['lg:col-span-2 lg:row-span-2', 'lg:col-span-2', '', '', '', '', 'lg:col-span-2', 'lg:col-span-2']
  return (
    <>
      <Heading section={section} />
      <div className="grid auto-rows-[190px] grid-cols-2 gap-3 sm:gap-4 lg:auto-rows-[200px] lg:grid-cols-4">
        {list.map((c, k) => (
          <Link key={c.id} to={`/category/${c.slug}`} className={`group relative overflow-hidden rounded-3xl p-4 transition hover:shadow-lift sm:p-5 ${spans[k] ?? ''}`} style={{ background: `linear-gradient(140deg, color-mix(in srgb, ${c.color} 9%, white), color-mix(in srgb, ${c.color} 22%, white))` }}>
            <h3 className="relative z-10 max-w-[13rem] text-sm leading-tight font-extrabold sm:text-lg">{c.name}</h3>
            <p className="relative z-10 mt-1 text-xs font-semibold text-slate-600">{products.filter((p) => p.categoryId === c.id).length} products</p>
            <SmartImage src={c.image} alt={c.name} className={`absolute right-0 bottom-0 object-contain transition duration-500 group-hover:scale-110 ${k === 0 ? 'size-36 lg:size-[85%] lg:right-[5%]' : 'size-32 sm:size-36'}`} />
          </Link>
        ))}
      </div>
    </>
  )
}

function Carousel({ section }: { section: HomeSection }) {
  const products = [...useStoreProducts()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10)
  const track = useRef<HTMLDivElement>(null)
  const scroll = (dir: number) => track.current?.scrollBy({ left: dir * track.current.clientWidth * 0.8, behavior: 'smooth' })
  return (
    <>
      <Heading section={section} />
      <div ref={track} className="no-scrollbar -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-6">
        {products.map((p) => (
          <div key={p.id} className="w-[62vw] max-w-72 shrink-0 snap-start sm:w-72">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-2">
        <button className="icon-btn border border-line" onClick={() => scroll(-1)} aria-label="Scroll left">
          <ChevronLeft size={18} />
        </button>
        <button className="icon-btn border border-line" onClick={() => scroll(1)} aria-label="Scroll right">
          <ChevronRight size={18} />
        </button>
      </div>
    </>
  )
}

function Newsletter({ section }: { section: HomeSection }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setError('Enter a valid email address.')
    const result = await contentService.subscribe(email)
    if (!result.ok) return setError(result.error)
    setEmail('')
    setError('')
    toast.success('You are subscribed (demo)', { description: 'Your email was saved in this browser only.' })
  }
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-forest via-emerald-700 to-blue-700 p-6 text-white sm:p-12">
      <Leaf className="absolute -top-6 -right-6 size-48 rotate-12 opacity-10" aria-hidden />
      <div className="relative grid items-center gap-6 lg:grid-cols-2">
        <div>
          <h2 className="h-section">{section.title}</h2>
          <p className="mt-2 text-white/85">{section.description}</p>
        </div>
        <form onSubmit={submit} noValidate>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input className="input min-h-13" type="email" placeholder="you@example.com" aria-label="Email address" aria-invalid={!!error} value={email} onChange={(e) => setEmail(e.target.value)} />
            <button className="btn min-h-13 bg-sun text-ink hover:brightness-105">
              {section.buttonText || 'Subscribe'} <Send size={16} />
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm font-semibold text-amber-200">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  )
}

export default function Home() {
  const home = useData('home')
  const products = useStoreProducts()
  const banners = useData('banners')
  const faqs = useData('faqs')
  useSeo()

  const promos = banners.filter((b) => b.placement === 'promo' && b.active).sort((a, b) => a.order - b.order)
  const featured = products.filter((p) => p.featured).slice(0, 8)
  const best = products.filter((p) => p.bestSeller).slice(0, 8)
  const questions = faqs.filter((f) => f.active && f.onHomepage).sort((a, b) => a.order - b.order)

  const render: Record<SectionKey, (s: HomeSection) => ReactNode> = {
    hero: () => <Hero />,
    highlights: (s) => (
      <div className="container-x pt-8">
        <h2 className="sr-only">{s.title}</h2>
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {HIGHLIGHTS.map(({ icon: Icon, title, text, tone }) => (
            <li key={title} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
              <span className={`mb-3 grid size-11 place-items-center rounded-xl ${tone}`}>
                <Icon size={22} />
              </span>
              <h3 className="text-sm leading-snug font-bold">{title}</h3>
              <p className="mt-1 text-xs text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    ),
    categories: (s) => (
      <div className="container-x pt-16 sm:pt-20">
        <Categories section={s} />
      </div>
    ),
    featured: (s) =>
      featured.length > 0 && (
        <div className="container-x pt-16 sm:pt-20">
          <Heading section={s} />
          <ProductGrid products={featured} />
        </div>
      ),
    solutions: (s) => (
      <div className="mt-16 bg-gradient-to-b from-mist to-white py-16 sm:mt-20">
        <div className="container-x">
          <Heading section={s} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SOLUTIONS.map((x) => (
              <article key={x.slug} className={`group flex flex-col overflow-hidden rounded-3xl bg-gradient-to-br ${x.tint}`}>
                <div className="m-3 aspect-[16/9] overflow-hidden rounded-2xl">
                  <SmartImage src={x.image} alt={x.title} className="size-full object-cover object-right transition duration-500 group-hover:scale-108" />
                </div>
                <div className="flex flex-1 flex-col px-5 pt-1 pb-5">
                  <h3 className="text-lg font-extrabold">{x.title}</h3>
                  <p className="mt-1 mb-4 text-sm text-slate-600">{x.text}</p>
                  <Link to={`/shop?solution=${x.slug}`} className="btn btn-sm mt-auto self-start bg-white text-ink shadow-soft hover:bg-ink hover:text-white">
                    Explore Solutions <ArrowRight size={14} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    ),
    newArrivals: (s) => (
      <div className="container-x pt-12 sm:pt-16">
        <Carousel section={s} />
      </div>
    ),
    technology: (s) => (
      <div className="container-x grid items-center gap-10 pt-16 sm:pt-24 lg:grid-cols-2 lg:gap-16">
        <div className="relative pb-14 sm:pb-16">
          <SmartImage src="/images/photos/paddy-grid.jpg" alt="Irrigated paddy field plots in India" className="aspect-[4/3] w-full rounded-3xl object-cover" />
          <SmartImage src="/images/photos/farmer-ploughing.jpg" alt="A farmer preparing a flooded field with a pair of bullocks" className="absolute bottom-0 left-4 aspect-[4/3] w-[52%] rounded-2xl border-4 border-white object-cover shadow-lift" />
          <div className="absolute right-2 bottom-2 w-[38%] rounded-2xl bg-white p-2 shadow-lift sm:right-4">
            <SmartImage src="/images/products/iot-farm-monitoring-gateway-1.svg" alt="IoT farm monitoring gateway" className="w-full rounded-xl" />
          </div>
        </div>
        <div>
          <p className="eyebrow mb-3">Precision farming</p>
          <h2 className="h-section">{s.title}</h2>
          <p className="mt-3 text-muted">{s.description}</p>
          <ul className="mt-7 space-y-5">
            {TECH.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-mint to-blue-50 text-brand-strong">
                  <Icon size={20} />
                </span>
                <div>
                  <h3 className="font-bold">{title}</h3>
                  <p className="text-sm text-muted">{text}</p>
                </div>
              </li>
            ))}
          </ul>
          {s.buttonText && (
            <Link to={s.buttonLink} className="btn btn-dark mt-8">
              {s.buttonText} <ArrowRight size={16} />
            </Link>
          )}
        </div>
      </div>
    ),
    howItWorks: (s) => (
      <div className="container-x pt-16 sm:pt-24">
        <Heading section={s} center />
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ icon: Icon, title, text, tone }, k) => (
            <li key={title} className="card relative overflow-hidden p-6">
              <span className="absolute -top-3 right-3 font-display text-7xl font-extrabold text-slate-100" aria-hidden>
                {k + 1}
              </span>
              <span className={`relative grid size-14 place-items-center rounded-2xl bg-gradient-to-br text-white ${tone}`}>
                <Icon size={26} />
              </span>
              <h3 className="relative mt-5 text-lg font-extrabold">{title}</h3>
              <p className="relative mt-1.5 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    ),
    promos: (s) =>
      promos.length > 0 && (
        <div className="container-x pt-16 sm:pt-24">
          <h2 className="sr-only">{s.title}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {promos.map((b) => (
              <div key={b.id} className={b.layout === 'compact' ? '' : 'md:col-span-2'}>
                <PromoCard banner={b} />
              </div>
            ))}
          </div>
        </div>
      ),
    bestSellers: (s) =>
      best.length > 0 && (
        <div className="container-x pt-16 sm:pt-24">
          <Heading section={s} />
          <ProductGrid products={best} />
        </div>
      ),
    testimonials: (s) => (
      <div className="mt-16 bg-gradient-to-br from-amber-50/60 via-white to-mint py-16 sm:mt-24">
        <div className="container-x">
          <Heading section={s} center />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {home.testimonials.map((t, k) => (
              <figure key={t.id} className="card flex flex-col p-6 shadow-soft">
                <Quote className="mb-3 text-leaf" size={28} aria-hidden />
                <Stars value={t.rating} />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed">“{t.quote}”</blockquote>
                <figcaption className="mt-5 flex items-center gap-3">
                  <span className={`grid size-11 place-items-center rounded-full text-sm font-bold text-white ${['bg-brand-strong', 'bg-tech', 'bg-amber-600', 'bg-violet-600'][k % 4]}`} aria-hidden>
                    {initials(t.name)}
                  </span>
                  <span className="text-sm">
                    <span className="block font-bold">{t.name}</span>
                    <span className="block text-xs text-muted">{t.location}</span>
                  </span>
                </figcaption>
                <span className="mt-3 self-start rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-muted uppercase">Sample testimonial</span>
              </figure>
            ))}
          </div>
        </div>
      </div>
    ),
    faq: (s) =>
      questions.length > 0 && (
        <div className="container-x grid gap-8 pt-16 sm:pt-24 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-mint text-brand-strong">
              <Sprout size={28} />
            </span>
            <h2 className="h-section">{s.title}</h2>
            <p className="mt-2 text-muted">{s.description}</p>
            {s.buttonText && (
              <Link to={s.buttonLink} className="btn btn-outline mt-5">
                {s.buttonText}
              </Link>
            )}
          </div>
          <Accordion items={questions} />
        </div>
      ),
    newsletter: (s) => (
      <div className="container-x pt-16 sm:pt-24">
        <Newsletter section={s} />
      </div>
    ),
  }

  return (
    <>
      {[...home.sections]
        .filter((s) => s.visible)
        .sort((a, b) => a.order - b.order)
        .map((s) => (s.id === 'hero' || s.id === 'highlights' ? <div key={s.id}>{render[s.id](s)}</div> : <Reveal key={s.id}>{render[s.id](s)}</Reveal>))}
    </>
  )
}
