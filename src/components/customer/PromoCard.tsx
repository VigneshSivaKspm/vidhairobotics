import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { SmartImage } from '@/components/ui'
import type { Banner } from '@/types'

const themes: Record<Banner['theme'], string> = {
  green: 'from-green-100 to-emerald-50',
  blue: 'from-blue-100 to-cyan-50',
  amber: 'from-amber-100 to-orange-50',
  lime: 'from-lime-100 to-green-50',
  teal: 'from-teal-100 to-sky-50',
  violet: 'from-violet-100 to-indigo-50',
}

/** Three layouts: image beside text, full-bleed image with overlay, or a compact tile. */
export function PromoCard({ banner, preview }: { banner: Banner; preview?: boolean }) {
  const cutout = banner.image.includes('-cut.')
  const cta = (
    <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold">
      {banner.buttonText}
      <span className="grid size-8 place-items-center rounded-full bg-ink text-white transition group-hover:translate-x-1">
        <ArrowRight size={15} />
      </span>
    </span>
  )
  const copy = (
    <div className="relative z-10">
      <p className="text-xs font-bold tracking-widest uppercase opacity-70">{banner.eyebrow}</p>
      <h3 className="mt-2 text-xl leading-tight font-extrabold text-balance sm:text-2xl">{banner.title}</h3>
      <p className="mt-2 text-sm opacity-75">{banner.subtitle}</p>
      {banner.buttonText && cta}
    </div>
  )
  const box = `group relative flex min-h-60 overflow-hidden rounded-3xl bg-gradient-to-br p-6 transition hover:shadow-lift ${themes[banner.theme]}`

  const inner =
    banner.layout === 'overlay' ? (
      <>
        <SmartImage src={banner.image} alt="" className="absolute inset-0 size-full object-cover object-right transition duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent" />
        <div className="max-w-xs self-center">{copy}</div>
      </>
    ) : banner.layout === 'compact' ? (
      <div className="flex w-full flex-col justify-between">
        {copy}
        <SmartImage src={banner.image} alt="" className={`mt-2 ml-auto transition duration-500 group-hover:scale-110 ${cutout ? '-mr-3 -mb-6 size-36' : 'h-28 w-full rounded-xl object-cover'}`} />
      </div>
    ) : (
      <div className="flex w-full flex-col items-center gap-3 sm:flex-row">
        <div className="flex-1">{copy}</div>
        <SmartImage src={banner.image} alt="" className={`shrink-0 transition duration-500 group-hover:scale-110 ${cutout ? 'size-40 sm:size-48' : 'h-40 w-full rounded-2xl object-cover sm:size-44'}`} />
      </div>
    )

  return preview ? (
    <div className={box}>{inner}</div>
  ) : (
    <Link to={banner.buttonLink || '/shop'} className={`${box} h-full`}>
      {inner}
    </Link>
  )
}
