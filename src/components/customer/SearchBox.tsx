import { useId, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { SmartImage } from '@/components/ui'
import { useData, useStoreProducts } from '@/hooks/useData'
import { inr } from '@/utils/format'
import { searchProducts } from '@/utils/search'

export function SearchBox({ autoFocus, onDone }: { autoFocus?: boolean; onDone?: () => void }) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const [active, setActive] = useState(-1)
  const products = useStoreProducts()
  const categories = useData('categories')
  const navigate = useNavigate()
  const listId = useId()
  const matches = useMemo(() => (query.trim().length < 2 ? [] : searchProducts(products, categories, query).slice(0, 6)), [products, categories, query])
  const open = focused && query.trim().length >= 2

  function go(to: string) {
    setQuery('')
    setFocused(false)
    onDone?.()
    navigate(to)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (matches[active]) go(`/product/${matches[active]!.slug}`)
    else if (query.trim()) go(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  function onKey(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, matches.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, -1))
    } else if (e.key === 'Escape') setFocused(false)
  }

  return (
    <form role="search" onSubmit={submit} className="relative w-full" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setFocused(false)}>
      <Search size={17} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted" />
      <input
        className="input bg-mist pl-10"
        type="search"
        placeholder="Search sensors, controllers, kits…"
        aria-label="Search products"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={query}
        autoFocus={autoFocus}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(-1)
          setFocused(true)
        }}
        onFocus={() => setFocused(true)}
        onKeyDown={onKey}
      />
      {open && (
        <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
          <ul id={listId} role="listbox" aria-label="Suggestions">
            {matches.map((p, i) => (
              <li key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                <button type="button" className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-mint ${i === active ? 'bg-mint' : ''}`} onClick={() => go(`/product/${p.slug}`)}>
                  <SmartImage src={p.images[0]} alt="" className="size-11 rounded-lg object-cover" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{p.name}</span>
                  <span className="text-sm font-bold">{inr(p.price)}</span>
                </button>
              </li>
            ))}
          </ul>
          {matches.length ? (
            <button type="submit" className="link w-full border-t border-line py-3 text-sm">
              See all results for “{query.trim()}”
            </button>
          ) : (
            <p className="p-4 text-center text-sm text-muted">No products match “{query.trim()}”.</p>
          )}
        </div>
      )}
    </form>
  )
}
