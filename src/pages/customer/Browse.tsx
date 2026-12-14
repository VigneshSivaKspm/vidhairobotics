/** Category index and solution-led landing page. */
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { ProductCard } from '@/components/customer/ProductCard'
import { Breadcrumbs, SmartImage } from '@/components/ui'
import { SOLUTIONS } from '@/constants/solutions'
import { useData, useStoreProducts } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'

export function Categories() {
  const categories = useData('categories').filter((c) => c.active).sort((a, b) => a.order - b.order)
  const products = useStoreProducts()
  useSeo('Categories', 'Browse smart farming categories: irrigation, soil, weather, motor control, automation and more.')
  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Categories' }]} />
      <h1 className="h-section mt-4">Shop by category</h1>
      <p className="mt-2 text-muted">Everything from a single moisture probe to a complete monitoring network.</p>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {categories.map((c) => (
          <Link key={c.id} to={`/category/${c.slug}`} className="group flex items-center gap-4 overflow-hidden rounded-3xl p-4 transition hover:-translate-y-1 hover:shadow-lift sm:flex-col sm:items-stretch sm:p-5" style={{ background: `linear-gradient(150deg, color-mix(in srgb, ${c.color} 8%, white), color-mix(in srgb, ${c.color} 20%, white))` }}>
            <SmartImage src={c.image} alt={c.name} className="size-24 shrink-0 object-contain transition duration-500 group-hover:scale-110 sm:mx-auto sm:size-40" />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold">{c.name}</h2>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">{c.description}</p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-bold">
                {products.filter((p) => p.categoryId === c.id).length} products <ArrowRight size={13} />
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export function Solutions() {
  const categories = useData('categories')
  const products = useStoreProducts()
  useSeo('Smart Farming Solutions', 'Solutions for irrigation, soil health, weather, motor control, water saving and greenhouses.')
  return (
    <div className="container-x py-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Smart Farming Solutions' }]} />
      <h1 className="h-section mt-4">Smart farming solutions</h1>
      <p className="mt-2 max-w-2xl text-muted">Start from the job you need done, then choose the devices that fit your farm.</p>
      <div className="mt-10 space-y-16">
        {SOLUTIONS.map((s, i) => {
          const ids = categories.filter((c) => (s.categories as readonly string[]).includes(c.slug)).map((c) => c.id)
          const picks = products.filter((p) => ids.includes(p.categoryId)).slice(0, 3)
          return (
            <section key={s.slug} aria-labelledby={s.slug} className={`rounded-[2rem] bg-gradient-to-br p-4 sm:p-6 ${s.tint}`}>
              <div className="grid items-center gap-6 lg:grid-cols-2">
                <SmartImage src={s.image} alt={s.title} className={`aspect-[16/9] w-full rounded-2xl object-cover object-right ${i % 2 ? 'lg:order-2' : ''}`} />
                <div className="lg:px-4">
                  <h2 id={s.slug} className="text-2xl font-extrabold sm:text-3xl">
                    {s.title}
                  </h2>
                  <p className="mt-2 text-slate-600">{s.text}</p>
                  <Link to={`/shop?solution=${s.slug}`} className="btn btn-dark mt-5">
                    Explore Solutions <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
              {picks.length > 0 && (
                <div className="mt-6 grid gap-3 md:grid-cols-3">
                  {picks.map((p) => (
                    <ProductCard key={p.id} product={p} layout="list" />
                  ))}
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
