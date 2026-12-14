import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, Droplet, Sprout, Thermometer, Waves } from 'lucide-react'
import { SmartImage } from '@/components/ui'
import { useData } from '@/hooks/useData'

const themes = {
  green: 'from-mint via-white to-lime-50',
  blue: 'from-blue-50 via-white to-cyan-50',
  amber: 'from-amber-50 via-white to-lime-50',
  lime: 'from-lime-50 via-white to-mint',
  teal: 'from-teal-50 via-white to-sky-50',
  violet: 'from-violet-50 via-white to-blue-50',
}

const INDICATORS = [
  { icon: Sprout, label: 'Soil Moisture', value: '42%', tone: 'text-brand-strong bg-mint', pos: 'left-3 top-4 sm:-left-5 sm:top-10' },
  { icon: Thermometer, label: 'Temperature', value: '29 °C', tone: 'text-amber-600 bg-amber-50', pos: 'right-3 top-4 sm:-right-4 sm:top-6' },
  { icon: Waves, label: 'Water Level', value: '76%', tone: 'text-tech bg-blue-50', pos: 'left-3 bottom-10 sm:-left-6 sm:bottom-16' },
  { icon: Droplet, label: 'Irrigation Status', value: 'Scheduled', tone: 'text-teal-600 bg-teal-50', pos: 'right-3 bottom-10 sm:-right-5 sm:bottom-24' },
]

export function Hero() {
  const slides = useData('banners')
    .filter((b) => b.placement === 'hero' && b.active)
    .sort((a, b) => a.order - b.order)
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const reduce = useReducedMotion()
  const count = slides.length
  const i = count ? index % count : 0
  const slide = slides[i]

  useEffect(() => {
    if (count < 2 || paused || reduce) return
    const t = setTimeout(() => setIndex((n) => n + 1), 7000)
    return () => clearTimeout(t)
  }, [index, count, paused, reduce])

  if (!slide) return null
  const photo = /\.jpe?g$/i.test(slide.image)

  return (
    <section
      className={`overflow-hidden bg-gradient-to-br transition-colors duration-700 ${themes[slide.theme]}`}
      aria-roledescription="carousel"
      aria-label="Highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="container-x grid items-center gap-8 py-8 sm:py-12 lg:min-h-[600px] lg:grid-cols-[1fr_1.08fr] lg:gap-14">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={slide.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35 }}>
            {slide.eyebrow && (
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-forest shadow-soft">
                <span className="size-2 rounded-full bg-leaf" /> {slide.eyebrow}
              </p>
            )}
            {i === 0 ? (
              <h1 className="text-4xl leading-[1.08] font-extrabold text-balance sm:text-5xl xl:text-6xl">{slide.title}</h1>
            ) : (
              <h2 className="text-4xl leading-[1.08] font-extrabold text-balance sm:text-5xl xl:text-6xl">{slide.title}</h2>
            )}
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">{slide.subtitle}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              {slide.buttonText && (
                <Link to={slide.buttonLink || '/shop'} className="btn btn-primary min-h-13 px-7 text-base">
                  {slide.buttonText} <ArrowRight size={18} />
                </Link>
              )}
              {slide.secondaryText && (
                <Link to={slide.secondaryLink || '/solutions'} className="btn btn-outline min-h-13 px-7 text-base">
                  {slide.secondaryText}
                </Link>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-lift ring-1 ring-black/5 sm:rounded-[2.5rem]">
            <AnimatePresence initial={false}>
              <motion.div key={slide.id} className="absolute inset-0" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }}>
                <SmartImage src={slide.image} alt={slide.title} loading="eager" fetchPriority="high" className={`size-full object-cover ${photo ? '' : 'object-[68%_center]'}`} />
                {photo && (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/35 to-transparent" />
                    <img src="/images/products/agricultural-weather-station-cut.svg" alt="" className="absolute right-[4%] bottom-0 w-[46%] drop-shadow-2xl" />
                    <img src="/images/products/smart-soil-moisture-sensor-cut.svg" alt="" className="absolute bottom-0 left-[14%] w-[30%] drop-shadow-2xl" />
                  </>
                )}
              </motion.div>
            </AnimatePresence>
            <p className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold whitespace-nowrap text-slate-600">Illustrative demo values — not live readings</p>
          </div>
          {INDICATORS.map(({ icon: Icon, label, value, tone, pos }, k) => (
            <div key={label} className={`floating absolute flex items-center gap-2 rounded-2xl bg-white/95 p-2 pr-3 shadow-lift sm:gap-2.5 sm:p-2.5 sm:pr-4 ${pos}`} style={{ animationDelay: `${k * 0.8}s` }}>
              <span className={`grid size-8 place-items-center rounded-xl sm:size-10 ${tone}`}>
                <Icon size={18} />
              </span>
              <span className="leading-tight">
                <span className="block text-[10px] font-semibold text-muted sm:text-[11px]">{label}</span>
                <span className="block font-display text-xs font-extrabold sm:text-sm">{value}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {count > 1 && (
        <div className="container-x flex items-center justify-center gap-2 pb-5 lg:-mt-6 lg:justify-start">
          <button className="icon-btn bg-white shadow-soft" onClick={() => setIndex((i - 1 + count) % count)} aria-label="Previous slide">
            <ChevronLeft size={18} />
          </button>
          {slides.map((s, k) => (
            <button key={s.id} className="grid h-8 place-items-center px-0.5" onClick={() => setIndex(k)} aria-label={`Slide ${k + 1}`} aria-current={k === i}>
              <span className={`h-2 rounded-full transition-all ${k === i ? 'w-8 bg-brand-strong' : 'w-2 bg-slate-300'}`} />
            </button>
          ))}
          <button className="icon-btn bg-white shadow-soft" onClick={() => setIndex((i + 1) % count)} aria-label="Next slide">
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  )
}
