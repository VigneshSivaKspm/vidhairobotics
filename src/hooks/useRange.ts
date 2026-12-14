import { useState } from 'react'
import { defaultCustomRange, resolveRange, type RangeKey } from '@/utils/analytics'

export function useRange(initial: RangeKey = '30d') {
  const [key, setKey] = useState<RangeKey>(initial)
  const [custom, setCustom] = useState(defaultCustomRange)
  return { key, setKey, custom, setCustom, range: resolveRange(key, custom.from, custom.to) }
}
