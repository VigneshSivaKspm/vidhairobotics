import { Link } from 'react-router-dom'
import { Banknote, CreditCard, Landmark, Mail, MapPin, Phone, Smartphone } from 'lucide-react'
import { Logo } from '@/components/common/Logo'
import { DemoTag } from '@/components/ui'
import { useData, useSettings } from '@/hooks/useData'

const ICONS = {
  facebook: 'M14 8h3V4h-3c-2.800 0-5 2.200-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.400-1 1-1Z',
  instagram: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7Zm5-2a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  youtube: 'M22 12c0 3-.3 4.700-.6 5.300-.3.600-.9 1-1.500 1.200C18 19 12 19 12 19s-6 0-7.900-.5a2.400 2.400 0 0 1-1.500-1.200C2.300 16.700 2 15 2 12s.3-4.700.6-5.300c.3-.6.900-1 1.500-1.200C6 5 12 5 12 5s6 0 7.900.5c.6.200 1.200.6 1.500 1.200.3.6.600 2.300.6 5.300ZM10 9v6l5-3-5-3Z',
  linkedin: 'M4 9h4v12H4V9Zm2-6a2.300 2.300 0 1 1 0 4.600A2.300 2.300 0 0 1 6 3Zm4 6h4v1.800c.8-1.300 2.200-2.100 4-2.100 3 0 3.900 2 3.900 5V21h-4v-6.400c0-1.500-.3-2.600-1.800-2.600S14 13 14 14.700V21h-4V9Z',
  twitter: 'M4 3h4.500l4 5.500L17 3h3l-6 7.200L21 21h-4.500l-4.400-6L7 21H4l6.500-7.700L4 3Z',
}

const Column = ({ title, links }: { title: string; links: [string, string][] }) => (
  <div>
    <h2 className="mb-3 text-sm font-bold">{title}</h2>
    <ul className="space-y-2">
      {links.map(([to, label]) => (
        <li key={label}>
          <Link to={to} className="text-sm text-muted hover:text-brand-strong">
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
)

export function Footer() {
  const { general, social, footer } = useSettings()
  const categories = useData('categories').filter((c) => c.active).slice(0, 7)

  return (
    <footer className="no-print mt-20 border-t border-line bg-mist pb-20 lg:pb-0">
      <div className="h-1 bg-gradient-to-r from-brand via-leaf to-tech" />
      <div className="container-x grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.2fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="text-sm font-semibold text-forest">{general.tagline}</p>
          <p className="max-w-xs text-sm leading-relaxed text-muted">{footer.about}</p>
          <div className="flex gap-1.5">
            {(Object.keys(ICONS) as (keyof typeof ICONS)[]).map((key) =>
              social[key] ? (
                <a key={key} href={social[key]} target="_blank" rel="noreferrer noopener" className="icon-btn border border-line bg-white" aria-label={key === 'twitter' ? 'X (Twitter)' : key}>
                  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden>
                    <path d={ICONS[key]} fillRule="evenodd" />
                  </svg>
                </a>
              ) : null,
            )}
          </div>
        </div>
        <Column title="Quick links" links={[['/shop', 'Shop all'], ['/solutions', 'Smart farming solutions'], ['/compare', 'Compare'], ['/about', 'About us'], ['/contact', 'Contact us']]} />
        <Column title="Categories" links={categories.map((c) => [`/category/${c.slug}`, c.name])} />
        <Column title="Customer support" links={[['/account/orders', 'Track order'], ['/account/support', 'Support tickets'], ['/faq', 'FAQs'], ['/contact', 'Send an enquiry']]} />
        <Column title="Policies" links={[['/privacy-policy', 'Privacy policy'], ['/terms-and-conditions', 'Terms & conditions'], ['/shipping-policy', 'Shipping policy'], ['/cancellation-policy', 'Cancellation policy'], ['/return-policy', 'Returns & refunds']]} />
      </div>
      <div className="container-x grid gap-4 border-t border-line py-6 text-sm text-muted md:grid-cols-[1fr_auto]">
        <ul className="flex flex-wrap gap-x-6 gap-y-2">
          <li className="flex items-center gap-2">
            <Phone size={15} /> {general.phone}
          </li>
          <li className="flex items-center gap-2">
            <Mail size={15} /> {general.email}
          </li>
          <li className="flex items-center gap-2">
            <MapPin size={15} /> {general.address}
          </li>
        </ul>
        <ul className="flex flex-wrap gap-2" aria-label="Demo payment methods">
          {[[Banknote, 'COD'], [Smartphone, 'UPI'], [CreditCard, 'Card'], [Landmark, 'Net banking']].map(([Icon, label]) => {
            const I = Icon as typeof Banknote
            return (
              <li key={label as string} className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold">
                <I size={14} /> {label as string}
              </li>
            )
          })}
        </ul>
      </div>
      <div className="container-x flex flex-wrap items-center justify-between gap-3 border-t border-line py-5 text-xs text-muted">
        <p>
          © {new Date().getFullYear()} {footer.copyright}
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <a href="/images/photos/CREDITS.md" target="_blank" rel="noreferrer" className="hover:underline">
            Photo credits
          </a>
          <Link to="/admin/login" className="hover:underline">
            Admin demo
          </Link>
          <DemoTag>Demo store · no real transactions</DemoTag>
        </div>
      </div>
    </footer>
  )
}
