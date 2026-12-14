import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell, ChevronDown, ExternalLink, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, ShieldAlert, UserRound } from 'lucide-react'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { Logo } from '@/components/common/Logo'
import { Breadcrumbs, DemoTag, EmptyState, PageSkeleton } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useAdmin, useData } from '@/hooks/useData'
import { adminService } from '@/services/adminService'
import { authService } from '@/services/authService'
import type { AdminUser, Permission } from '@/types'
import { fmtDateTime, initials } from '@/utils/format'
import { ADMIN_NAV } from './admin-nav'

const items = ADMIN_NAV.flatMap((s) => s.items)

function Sidebar({ user, collapsed, onNavigate }: { user: AdminUser; collapsed?: boolean; onNavigate?: () => void }) {
  return (
    <nav aria-label="Admin" className="space-y-4">
      {ADMIN_NAV.map(({ section, items: list }) => {
        const visible = list.filter((i) => !i.permission || user.permissions.includes(i.permission))
        if (!visible.length) return null
        return (
          <div key={section}>
            <p className={`mb-1 px-3 text-[10px] font-bold tracking-widest text-slate-400 uppercase ${collapsed ? 'sr-only' : ''}`}>{section}</p>
            {visible.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/admin/content'}
                onClick={onNavigate}
                title={collapsed ? label : undefined}
                aria-label={label}
                className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold transition ${collapsed ? 'justify-center' : ''} ${isActive ? 'bg-gradient-to-r from-mint to-blue-50 text-forest' : 'text-slate-600 hover:bg-mist hover:text-ink'}`}
              >
                <Icon size={17} className="shrink-0" />
                {!collapsed && <span className="truncate">{label}</span>}
              </NavLink>
            ))}
          </div>
        )
      })}
    </nav>
  )
}

function GlobalSearch({ user }: { user: AdminUser }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const products = useData('products')
  const orders = useData('orders')
  const customers = useData('customers')
  const navigate = useNavigate()
  const term = q.trim().toLowerCase()
  const has = (p: Permission) => user.permissions.includes(p)

  const results =
    term.length < 2
      ? []
      : [
          ...(has('products') ? products.filter((p) => `${p.name} ${p.sku}`.toLowerCase().includes(term)).slice(0, 4).map((p) => ({ type: 'Product', label: p.name, sub: p.sku, to: `/admin/products/${p.id}/edit` })) : []),
          ...(has('orders') ? orders.filter((o) => `${o.id} ${o.customer.name}`.toLowerCase().includes(term)).slice(0, 4).map((o) => ({ type: 'Order', label: o.id, sub: o.customer.name, to: `/admin/orders/${o.id}` })) : []),
          ...(has('customers') ? customers.filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(term)).slice(0, 4).map((c) => ({ type: 'Customer', label: c.name, sub: c.email, to: `/admin/customers/${c.id}` })) : []),
          ...items.filter((i) => (!i.permission || has(i.permission)) && i.label.toLowerCase().includes(term)).slice(0, 3).map((i) => ({ type: 'Page', label: i.label, sub: '', to: i.to })),
        ]

  function go(to: string) {
    setQ('')
    setOpen(false)
    navigate(to)
  }

  return (
    <form
      role="search"
      className="relative min-w-0 flex-1 md:max-w-md"
      onSubmit={(e) => {
        e.preventDefault()
        if (results[0]) go(results[0].to)
      }}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
    >
      <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
      <input className="input min-h-10 bg-mist pl-9" type="search" placeholder="Search…" aria-label="Search products, orders, customers and pages" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} />
      {open && term.length >= 2 && (
        <ul className="absolute top-full right-0 left-0 z-50 mt-2 max-h-96 min-w-64 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-lift">
          {results.length === 0 && <li className="p-3 text-center text-sm text-muted">No matches.</li>}
          {results.map((r) => (
            <li key={r.type + r.to}>
              <button type="button" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-mint" onClick={() => go(r.to)}>
                <span className="w-16 shrink-0 text-[10px] font-bold text-muted uppercase">{r.type}</span>
                <span className="min-w-0 flex-1 truncate font-semibold">{r.label}</span>
                <span className="max-w-28 truncate text-xs text-muted">{r.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}

function Dropdown({ label, button, children }: { label: string; button: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="relative" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)} onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button className="flex min-h-10 items-center gap-2 rounded-xl px-2 hover:bg-mist" aria-haspopup="true" aria-expanded={open} aria-label={label} onClick={() => setOpen((o) => !o)}>
        {button}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-lift sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80" tabIndex={-1}>
            {children(() => setOpen(false))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function crumbs(path: string) {
  const parts = path.split('/').filter(Boolean).slice(1)
  const root = items.find((i) => path === i.to || path.startsWith(`${i.to}/`))
  const list: { label: string; to?: string }[] = [{ label: 'Admin', to: '/admin/dashboard' }]
  const match = items.find((i) => i.to === path) ?? root
  if (match) list.push({ label: match.label, to: match.to === path ? undefined : match.to })
  if (match && match.to !== path) {
    const last = parts[parts.length - 1]!
    list.push({ label: last === 'add' ? 'Add product' : last === 'edit' ? 'Edit product' : last })
  }
  return list
}

export default function AdminLayout() {
  const user = useAdmin()
  const location = useLocation()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const notifications = useData('notifications')

  // Block body on purpose: newer browsers return a Promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])

  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  const unread = notifications.filter((n) => !n.read).length
  // The most specific nav entry decides which permission a page needs.
  const owner = [...items].sort((a, b) => b.to.length - a.to.length).find((i) => location.pathname === i.to || location.pathname.startsWith(`${i.to}/`))
  const allowed = !owner?.permission || user.permissions.includes(owner.permission)

  return (
    <div className="min-h-screen bg-mist">
      <aside className={`no-print fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-white transition-[width] duration-300 lg:flex ${collapsed ? 'w-[76px]' : 'w-64'}`}>
        <div className="flex h-16 shrink-0 items-center justify-center border-b border-line px-3">
          <Logo to="/admin/dashboard" compact={collapsed} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <Sidebar user={user} collapsed={collapsed} />
        </div>
      </aside>

      <Modal open={drawer} onClose={() => setDrawer(false)} title="Admin menu" variant="drawer-left">
        <Sidebar user={user} onNavigate={() => setDrawer(false)} />
      </Modal>

      <div className={`transition-[padding] duration-300 print:!pl-0 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <header className="no-print sticky top-0 z-30 flex h-16 items-center gap-1 border-b border-line bg-white/95 px-3 backdrop-blur sm:gap-3 sm:px-5">
          <button className="icon-btn lg:hidden" onClick={() => setDrawer(true)} aria-label="Open admin menu">
            <Menu size={20} />
          </button>
          <button className="icon-btn hidden lg:inline-grid" onClick={() => setCollapsed((c) => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-pressed={collapsed}>
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </button>
          <GlobalSearch user={user} />
          <div className="ml-auto flex items-center gap-1">
            <span className="hidden xl:block">
              <DemoTag>Demo mode</DemoTag>
            </span>
            <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm hidden md:inline-flex">
              <ExternalLink size={14} /> Store
            </a>
            <Dropdown
              label={`Notifications, ${unread} unread`}
              button={
                <span className="relative">
                  <Bell size={19} />
                  {unread > 0 && <span className="absolute -top-2 -right-2 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">{unread}</span>}
                </span>
              }
            >
              {(close) => (
                <>
                  <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                    <p className="text-sm font-bold">Notifications</p>
                    <button className="link text-xs" disabled={!unread} onClick={() => adminService.markNotification('all')}>
                      Mark all read
                    </button>
                  </div>
                  <ul className="max-h-80 overflow-y-auto">
                    {notifications.length === 0 && <li className="p-6 text-center text-sm text-muted">You are all caught up.</li>}
                    {notifications.slice(0, 6).map((n) => (
                      <li key={n.id} className="border-b border-line last:border-0">
                        <button
                          className={`w-full px-4 py-2.5 text-left hover:bg-mist ${n.read ? '' : 'bg-blue-50/60'}`}
                          onClick={() => {
                            void adminService.markNotification(n.id)
                            close()
                            navigate(n.link)
                          }}
                        >
                          <p className="text-sm font-semibold">{n.title}</p>
                          <p className="truncate text-xs text-muted">{n.message}</p>
                          <p className="text-[10px] text-muted">{fmtDateTime(n.createdAt)}</p>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <Link to="/admin/notifications" className="link block border-t border-line py-2.5 text-center text-xs" onClick={close}>
                    View all notifications
                  </Link>
                </>
              )}
            </Dropdown>
            <Dropdown
              label={`Account menu for ${user.name}`}
              button={
                <>
                  <span className="grid size-8 place-items-center rounded-full bg-gradient-to-br from-brand to-tech text-xs font-bold text-white">{initials(user.name)}</span>
                  <span className="hidden text-left leading-tight md:block">
                    <span className="block text-xs font-bold">{user.name}</span>
                    <span className="block text-[10px] text-muted">{user.role}</span>
                  </span>
                  <ChevronDown size={14} className="hidden md:block" />
                </>
              }
            >
              {(close) => (
                <div className="p-1.5 text-sm">
                  <p className="border-b border-line px-3 py-2">
                    <strong className="block">{user.email}</strong>
                    <span className="text-xs text-muted">{user.role} · simulated</span>
                  </p>
                  <Link to="/admin/profile" onClick={close} className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-mist">
                    <UserRound size={15} /> My profile
                  </Link>
                  <Link to="/" onClick={close} className="flex items-center gap-2 rounded-lg px-3 py-2.5 hover:bg-mist">
                    <ExternalLink size={15} /> View storefront
                  </Link>
                  <button
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-red-600 hover:bg-red-50"
                    onClick={() => {
                      authService.logoutAdmin()
                      navigate('/admin/login')
                    }}
                  >
                    <LogOut size={15} /> Logout
                  </button>
                </div>
              )}
            </Dropdown>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1500px] p-3 pb-16 sm:p-5 lg:p-7">
          <div className="mb-3">
            <Breadcrumbs items={crumbs(location.pathname)} />
          </div>
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<PageSkeleton />}>
              {allowed ? <Outlet context={user} /> : <EmptyState icon={ShieldAlert} title="Access restricted" text={`The ${user.role} role does not include this page. This is a simulated permission for demonstration.`} action={<Link to="/admin/profile" className="btn btn-outline">View my permissions</Link>} />}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
