import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Heart, LayoutDashboard, LifeBuoy, LogOut, MapPin, Package, Undo2, UserRound } from 'lucide-react'
import { DemoTag } from '@/components/ui'
import { useCustomer } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { authService } from '@/services/authService'
import { initials } from '@/utils/format'

/** Gate for routes that need a signed-in (demo) customer. */
export function RequireCustomer() {
  const customer = useCustomer()
  const location = useLocation()
  if (!customer) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  return <Outlet />
}

const LINKS = [
  { to: '/account', label: 'Overview', icon: LayoutDashboard },
  { to: '/account/profile', label: 'Profile', icon: UserRound },
  { to: '/account/addresses', label: 'Addresses', icon: MapPin },
  { to: '/account/orders', label: 'My orders', icon: Package },
  { to: '/account/returns', label: 'Returns & refunds', icon: Undo2 },
  { to: '/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/support', label: 'Support tickets', icon: LifeBuoy },
]

export default function AccountLayout() {
  const customer = useCustomer()
  const navigate = useNavigate()
  useSeo('My account')
  if (!customer) return null

  return (
    <div className="container-x py-6">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="no-print min-w-0 lg:sticky lg:top-36 lg:self-start">
          <div className="flex items-center gap-3 rounded-2xl bg-gradient-to-br from-mint to-blue-50 p-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-strong font-bold text-white" aria-hidden>
              {initials(customer.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold">{customer.name}</p>
              <p className="truncate text-xs text-muted">{customer.email}</p>
            </div>
          </div>
          <nav className="no-scrollbar mt-3 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Account">
            {LINKS.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/account'} className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold ${isActive ? 'bg-ink text-white' : 'text-slate-700 hover:bg-mist'}`}>
                <Icon size={17} /> {label}
              </NavLink>
            ))}
            <button
              className="flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold text-red-600 hover:bg-red-50"
              onClick={() => {
                navigate('/')
                authService.logoutCustomer()
              }}
            >
              <LogOut size={17} /> Logout
            </button>
          </nav>
          <div className="mt-3 hidden lg:block">
            <DemoTag>Demo account area</DemoTag>
          </div>
        </aside>
        <div className="min-w-0">
          <Outlet context={customer} />
        </div>
      </div>
    </div>
  )
}
