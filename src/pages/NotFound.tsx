import { Link } from 'react-router-dom'
import { useSeo } from '@/hooks/useSeo'

export function NotFoundView({ title = 'This field is empty', text = 'The page you were looking for does not exist or has moved.', home = '/' }: { title?: string; text?: string; home?: string }) {
  return (
    <div className="container-x flex flex-col items-center py-16 text-center">
      <p className="bg-gradient-to-r from-brand via-leaf to-tech bg-clip-text font-display text-8xl font-extrabold text-transparent sm:text-9xl">404</p>
      <img src="/images/products/field-scouting-rover-kit-cut.svg" alt="" className="-my-4 size-56" />
      <h1 className="text-2xl font-extrabold">{title}</h1>
      <p className="mt-2 max-w-sm text-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link to={home} className="btn btn-primary">
          Back to {home === '/' ? 'home' : 'dashboard'}
        </Link>
        {home === '/' && (
          <Link to="/shop" className="btn btn-outline">
            Browse products
          </Link>
        )}
      </div>
    </div>
  )
}

export default function NotFound() {
  useSeo('Page not found')
  return <NotFoundView />
}
