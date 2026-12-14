import type { useRange } from '@/hooks/useRange'
import { RANGE_OPTIONS, type RangeKey } from '@/utils/analytics'

export function RangePicker({ state }: { state: ReturnType<typeof useRange> }) {
  const { key, setKey, custom, setCustom } = state
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select className="input min-h-10 w-auto py-1" aria-label="Date range" value={key} onChange={(e) => setKey(e.target.value as RangeKey)}>
        {RANGE_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {key === 'custom' && (
        <>
          <input type="date" className="input min-h-10 w-auto py-1" aria-label="From date" value={custom.from} max={custom.to} onChange={(e) => setCustom({ ...custom, from: e.target.value })} />
          <span className="text-sm text-muted">to</span>
          <input type="date" className="input min-h-10 w-auto py-1" aria-label="To date" value={custom.to} min={custom.from} onChange={(e) => setCustom({ ...custom, to: e.target.value })} />
        </>
      )}
    </div>
  )
}
