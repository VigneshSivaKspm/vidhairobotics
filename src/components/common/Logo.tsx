import { Link } from 'react-router-dom'
import { useSettings } from '@/hooks/useData'
import { SmartImage } from '@/components/ui'

/** Temporary wordmark; upload an official logo in Admin → Settings to replace it. */
export function Logo({ to = '/', compact }: { to?: string; compact?: boolean }) {
  const { general } = useSettings()
  const [first, ...rest] = general.businessName.split(' ')
  return (
    <Link to={to} className="inline-flex shrink-0 items-center gap-2" aria-label={`${general.businessName} home`}>
      {general.logo ? (
        <SmartImage src={general.logo} alt={general.businessName} loading="eager" className="h-9 max-w-40 object-contain" />
      ) : (
        <>
          <img src="/favicon.svg" alt="" className="size-9" />
          {!compact && (
            <span className="font-display leading-none">
              <span className="block text-[17px] font-extrabold tracking-tight text-forest">{first}</span>
              <span className="block text-[10px] font-bold tracking-[0.22em] text-brand-strong uppercase">{rest.join(' ')}</span>
            </span>
          )}
        </>
      )}
    </Link>
  )
}
