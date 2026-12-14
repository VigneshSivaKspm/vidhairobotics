import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Header } from '@/components/customer/Header'
import { Footer } from '@/components/customer/Footer'
import { CartDrawer, MobileNav, QuickView } from '@/components/customer/Overlays'
import { ErrorBoundary } from '@/components/common/ErrorBoundary'
import { PageSkeleton } from '@/components/ui'

export default function CustomerLayout() {
  const { pathname } = useLocation()
  // Block body on purpose: newer browsers return a Promise from scrollTo, which React would treat as a cleanup.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <>
      <a href="#main" className="sr-only z-[100] rounded-lg bg-ink px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      <Header />
      <main id="main" className="min-h-[60vh]">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <MobileNav />
      <CartDrawer />
      <QuickView />
    </>
  )
}
