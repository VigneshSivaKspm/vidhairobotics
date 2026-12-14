/** Export, import and reset of the whole demo database. */
import { getDatabase, replaceDatabase, validateDatabase } from '@/data/database'
import { createSeedDatabase } from '@/data/seed'
import { DB_VERSION } from '@/constants'
import { sessionRepository } from '@/repositories/session'
import type { Database, Result } from '@/types'

function replace(db: Database, message: string): Result<string> {
  try {
    replaceDatabase(db)
    return { ok: true, data: message }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : 'The database could not be saved.' }
  }
}

export const demoDataService = {
  exportJson: () => JSON.stringify({ app: 'vidhai-robotics-demo', version: DB_VERSION, exportedAt: new Date().toISOString(), data: getDatabase() }, null, 2),

  async importJson(text: string): Promise<Result<string>> {
    let parsed: { app?: string; version?: number; data?: unknown }
    try {
      parsed = JSON.parse(text)
    } catch {
      return { ok: false, error: 'That file is not valid JSON.' }
    }
    if (parsed?.app !== 'vidhai-robotics-demo') return { ok: false, error: 'This is not a Vidhai Robotics demo export.' }
    if (parsed.version !== DB_VERSION) return { ok: false, error: `Version ${parsed.version} is not compatible with version ${DB_VERSION}.` }
    const problem = validateDatabase(parsed.data)
    if (problem) return { ok: false, error: problem }
    return replace(parsed.data as Database, 'Database imported.')
  },

  /** Removes orders and other activity but keeps the current catalogue, content and settings. */
  async clearTransactions(): Promise<Result<string>> {
    const db = structuredClone(getDatabase())
    for (const key of ['orders', 'payments', 'returns', 'tickets', 'enquiries', 'reviews', 'notifications', 'activity', 'carts', 'wishlists', 'compareLists', 'recentlyViewed', 'subscribers', 'inventory'] as const) {
      db[key] = []
    }
    db.coupons.forEach((c) => (c.usedCount = 0))
    db.customers.forEach((c) => (c.orderCount = 0))
    db.products.forEach((p) => Object.assign(p, { rating: 0, reviewCount: 0 }))
    return replace(db, 'Demo transactions cleared.')
  },

  /** Replaces everything with a fresh copy of the sample data and signs out. */
  async restoreSample(): Promise<Result<string>> {
    const result = replace(createSeedDatabase(), 'Sample data restored.')
    if (result.ok) sessionRepository.clear('customer')
    return result
  },
}
