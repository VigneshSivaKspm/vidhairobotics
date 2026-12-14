import { fail, mutate } from '@/repositories'
import type { Settings } from '@/types'
import { isSafeLink } from '@/utils/links'
import { logActivity } from './shared'

export const settingsService = {
  save: (patch: Partial<Settings>, actor: string) =>
    mutate((tx) => {
      const next: Settings = { ...tx.get('settings'), ...patch }
      const { standardFee, expressFee, freeThreshold } = next.shipping
      if ([standardFee, expressFee, freeThreshold].some((n) => !(n >= 0))) fail('Shipping amounts must be zero or more.')
      if (!(next.store.defaultTaxPercent >= 0 && next.store.defaultTaxPercent <= 50)) fail('Tax percentage must be between 0 and 50.')
      if (!Number.isInteger(next.store.lowStockThreshold) || next.store.lowStockThreshold < 0) fail('Low stock threshold must be a whole number.')
      if (![next.store.orderPrefix, next.store.invoicePrefix].every((p) => /^[A-Z]{2,6}$/.test(p))) fail('Prefixes must be 2–6 capital letters.')
      if (!next.general.businessName.trim()) fail('Business name is required.')
      if (Object.values(next.social).some((l) => l && !isSafeLink(l))) fail('Social links must start with “https://”.')
      const pay = next.payment
      if (!pay.codEnabled && !(pay.onlineEnabled && (pay.upi || pay.card || pay.netbanking))) fail('Keep at least one payment method enabled.')
      if (Object.values(next.appearance).some((c) => !/^#[0-9a-f]{6}$/i.test(c))) fail('Colours must be 6-digit hex values.')

      const previous = tx.get('settings').store.lowStockThreshold
      if (next.store.lowStockThreshold !== previous) {
        // Products still on the old default follow the new one; custom thresholds are kept.
        tx.get('products').forEach((p) => {
          if (p.lowStockThreshold === previous) p.lowStockThreshold = next.store.lowStockThreshold
        })
      }
      tx.set('settings', next)
      logActivity(tx, actor, 'Updated store settings')
    }),
}
