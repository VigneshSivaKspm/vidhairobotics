import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bot, ChevronDown, CloudSun, Cpu, Droplets, Gauge, Heart, Menu, Plug, Search, ShoppingCart, Sprout, SunMedium, User, Waves, Workflow, type LucideIcon } from 'lucide-react'
import { Logo } from '@/components/common/Logo'
import { Modal } from '@/components/ui/Modal'
import { useCart, useCustomer, useData } from '@/hooks/useData'
import { useShopActions } from '@/hooks/useShopActions'
import { useUi } from '@/stores/ui'
import { SearchBox } from './SearchBox'

const MENU: { label: string; slug: string; icon: LucideIcon }[] = [
  { label: 'Smart Irrigation', slug: 'smart-irrigation', icon: Droplets },
  { label: 'Soil Monitoring', slug: 'soil-moisture-sensors', icon: Sprout },
  { label: 'Weather Monitoring', slug: 'weather-monitoring', icon: CloudSun },
  { label: 'Farm Automation', slug: 'farm-automation', icon: Workflow },
  { label: 'Water Management', slug: 'water-level-monitoring', icon: Waves },
  { label: 'IoT Controllers', slug: 'iot-controllers-gateways', icon: Cpu },
  { label: 'Smart Sensors', slug: 'soil-health-monitoring', icon: Gauge },
  { label: 'Agricultural Robotics', slug: 'agricultural-robotics', icon: Bot },
  { label: 'Solar Solutions', slug: 'solar-farm-devices', icon: SunMedium },
  { label: 'Accessories', slug: 'iot-accessories', icon: Plug },
]

const LINKS = [
  { to: '/', label: 'Home' },
  { to: '/shop', label: 'Shop' },
  { to: '/solutions', label: 'Smart Farming Solutions' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
]

/** The named shortcuts first, followed by any other active category. */
function useMenu() {
  const categories = useData("categories").filter((c) => c.active)
  const shortcuts = MENU.filter((m) => categories.some((c) => c.slug === m.slug))
  const others = categories
    .filter((c) => !MENU.some((m) => m.slug === c.slug))
    .map((c) => ({ label: c.name, slug: c.slug, icon: Sprout }))
  return [...shortcuts, ...others]
}

function Announcements() {
  const messages = useData('home').announcements.filter((a) => a.active)
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (messages.length < 2) return
    const timer = setInterval(() => setIndex((i) => i + 1), 4000)
    return () => clearInterval(timer)
  }, [messages.length])
  const message = messages[index % (messages.length || 1)]
  if (!message) return null
  return (
    <div className="bg-gradient-to-r from-forest via-emerald-700 to-blue-700 text-white">
      <div className="container-x flex h-9 items-center justify-center overflow-hidden text-center text-xs font-semibold tracking-wide">
        <AnimatePresence mode="wait">
          <motion.p key={message.id} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} className="truncate">
            {message.text}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  )
}

const Count = ({ n }: { n: number }) =>
  n > 0 ? (
    <motion.span key={n} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="absolute top-0.5 right-0 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand-strong px-1 text-[10px] font-bold text-white">
      {n}
    </motion.span>
  ) : null

export function Header() {
  const [mega, setMega] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)
  const location = useLocation()
  const [seen, setSeen] = useState(location.key)
  const cart = useCart()
  const { wishCount } = useShopActions()
  const customer = useCustomer()
  const menu = useMenu()
  const setCartOpen = useUi((s) => s.setCartOpen)

  // Close menus on navigation.
  if (seen !== location.key) {
    setSeen(location.key)
    setMega(false)
    setDrawer(false)
    setSearch(false)
  }

  const linkClass = ({ isActive }: { isActive: boolean }) => `rounded-lg px-3 py-2 text-sm font-semibold transition hover:text-brand-strong ${isActive ? 'text-brand-strong' : 'text-slate-700'}`

  return (
    <>
      <Announcements />
      <header className="no-print sticky top-0 z-50 border-b border-line bg-white/92 backdrop-blur-lg" onMouseLeave={() => setMega(false)} onKeyDown={(e) => e.key === 'Escape' && setMega(false)}>
        <div className="container-x flex h-16 items-center gap-2 lg:h-[72px]">
          <button className="icon-btn -ml-2 lg:hidden" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Menu size={22} />
          </button>
          <Logo />
          <div className="mx-auto hidden w-full max-w-xl px-6 lg:block">
            <SearchBox />
          </div>
          <div className="ml-auto flex items-center">
            <button className="icon-btn lg:hidden" onClick={() => setSearch(true)} aria-label="Search">
              <Search size={20} />
            </button>
            <Link to={customer ? '/account' : '/login'} className="icon-btn hidden sm:inline-grid" aria-label={customer ? `Account: ${customer.name}` : 'Log in'}>
              <User size={20} />
            </Link>
            <Link to="/wishlist" className="icon-btn" aria-label={`Wishlist, ${wishCount} items`}>
              <Heart size={20} />
              <Count n={wishCount} />
            </Link>
            <button className="icon-btn" onClick={() => setCartOpen(true)} aria-label={`Shopping cart, ${cart.count} items`}>
              <ShoppingCart size={20} />
              <Count n={cart.count} />
            </button>
          </div>
        </div>

        <nav className="container-x hidden h-12 items-center gap-1 lg:flex" aria-label="Main">
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/shop" className={linkClass}>
            Shop
          </NavLink>
          <button className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:text-brand-strong" aria-expanded={mega} aria-controls="mega-menu" onClick={() => setMega((v) => !v)} onMouseEnter={() => setMega(true)}>
            Categories <ChevronDown size={15} className={`transition-transform ${mega ? 'rotate-180' : ''}`} />
          </button>
          {LINKS.slice(2).map((l) => (
            <NavLink key={l.to} to={l.to} className={linkClass} onMouseEnter={() => setMega(false)}>
              {l.label}
            </NavLink>
          ))}
          <Link to="/compare" className="ml-auto text-sm font-semibold text-muted hover:text-brand-strong">
            Compare products
          </Link>
        </nav>

        <AnimatePresence>
          {mega && (
            <motion.div id="mega-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="absolute inset-x-0 top-full hidden border-b border-line bg-white shadow-lift lg:block">
              <div className="container-x grid grid-cols-[1fr_280px] gap-8 py-6">
                <ul className="grid grid-cols-3 gap-1">
                  {menu.map(({ label, slug, icon: Icon }) => (
                    <li key={slug}>
                      <Link to={`/category/${slug}`} className="group flex items-center gap-3 rounded-xl p-2.5 text-sm font-semibold hover:bg-mint">
                        <span className="grid size-10 place-items-center rounded-xl bg-mist text-brand-strong group-hover:bg-white">
                          <Icon size={19} />
                        </span>
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link to="/categories" className="flex flex-col justify-end rounded-2xl bg-gradient-to-br from-mint via-lime-50 to-blue-50 p-5">
                  <img src="/images/products/agricultural-iot-starter-kit-cut.svg" alt="" className="mx-auto size-36" />
                  <span className="eyebrow">Browse everything</span>
                  <span className="font-display text-lg font-extrabold">All categories →</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <Modal open={drawer} onClose={() => setDrawer(false)} title="Menu" variant="drawer-left">
        <nav aria-label="Mobile" className="flex flex-col">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkClass}>
              <span className="block py-1">{l.label}</span>
            </NavLink>
          ))}
          <p className="eyebrow mt-4 mb-2 px-3">Categories</p>
          {menu.map(({ label, slug, icon: Icon }) => (
            <Link key={slug} to={`/category/${slug}`} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium hover:bg-mint">
              <Icon size={17} className="text-brand-strong" /> {label}
            </Link>
          ))}
          <hr className="my-3 border-line" />
          {[['/categories', 'All categories'], ['/compare', 'Compare products'], [customer ? '/account' : '/login', customer ? 'My account' : 'Log in / Register'], ['/faq', 'Help & FAQs']].map(([to, label]) => (
            <Link key={label} to={to!} className="flex min-h-11 items-center px-3 text-sm font-semibold">
              {label}
            </Link>
          ))}
        </nav>
      </Modal>

      <Modal open={search} onClose={() => setSearch(false)} title="Search products">
        <div className="min-h-[60dvh]">
          <SearchBox autoFocus onDone={() => setSearch(false)} />
          <p className="mt-4 text-xs text-muted">Try “pump”, “soil” or “solar”.</p>
        </div>
      </Modal>
    </>
  )
}
