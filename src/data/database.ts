/**
 * Demo persistence engine: one versioned JSON document in localStorage.
 * Only repositories talk to this module. To move to Firebase, replace the
 * repository/service layer — UI code never reads localStorage directly.
 */
import { DB_KEY, DB_VERSION } from '@/constants'
import type { Database } from '@/types'
import { createSeedDatabase } from './seed'

type Listener = () => void

export interface StorageHealth {
  /** True when localStorage cannot be used and data lives only in memory. */
  volatile: boolean
  /** True when unreadable data was found and the sample data was restored. */
  recovered: boolean
}

const BACKUP_KEY = `${DB_KEY}.corrupt-backup`
const listeners = new Set<Listener>()
export const health: StorageHealth = { volatile: false, recovered: false }

let cache: Database | null = null
let lastRaw: string | null = null

const ARRAY_KEYS = [
  'products', 'categories', 'brands', 'customers', 'orders', 'payments', 'coupons', 'reviews', 'wishlists', 'compareLists',
  'recentlyViewed', 'carts', 'inventory', 'returns', 'tickets', 'enquiries', 'banners', 'faqs', 'pages', 'adminUsers',
  'notifications', 'activity', 'subscribers',
] as const

/** Fields each record must carry for the app to render it safely. */
const REQUIRED: Partial<Record<(typeof ARRAY_KEYS)[number], Record<string, 'string' | 'number' | 'array' | 'object'>>> = {
  products: { id: 'string', name: 'string', slug: 'string', sku: 'string', price: 'number', originalPrice: 'number', stock: 'number', images: 'array', variations: 'array', specs: 'array', connectivity: 'array', sensors: 'array', applications: 'array', tags: 'array', highlights: 'array', packageContents: 'array' },
  categories: { id: 'string', name: 'string', slug: 'string' },
  brands: { id: 'string', name: 'string' },
  customers: { id: 'string', name: 'string', email: 'string', addresses: 'array' },
  orders: { id: 'string', customerId: 'string', status: 'string', items: 'array', pricing: 'object', timeline: 'array', customer: 'object', shippingAddress: 'object', billingAddress: 'object', adminNotes: 'array', createdAt: 'string' },
  payments: { id: 'string', amount: 'number', status: 'string', createdAt: 'string' },
  coupons: { id: 'string', code: 'string', type: 'string' },
  banners: { id: 'string', title: 'string', placement: 'string', image: 'string' },
  adminUsers: { id: 'string', email: 'string', role: 'string', permissions: 'array' },
  tickets: { id: 'string', messages: 'array' },
  carts: { ownerId: 'string', items: 'array' },
  wishlists: { ownerId: 'string', productIds: 'array' },
  returns: { id: 'string', items: 'array' },
}

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Returns a description of the first problem found, or null when the data is usable. */
export function validateDatabase(data: unknown): string | null {
  if (!isObject(data)) return 'The file does not contain a database object.'
  for (const key of ARRAY_KEYS) {
    const list = data[key]
    if (!Array.isArray(list)) return `Missing collection “${key}”.`
    const rules = REQUIRED[key]
    for (const [i, record] of list.entries()) {
      if (!isObject(record)) return `Invalid record in “${key}” at position ${i + 1}.`
      for (const [field, type] of Object.entries(rules ?? {})) {
        const v = record[field]
        const ok = type === 'array' ? Array.isArray(v) : type === 'object' ? isObject(v) : typeof v === type
        if (!ok) return `“${key}” record ${i + 1} has a missing or invalid “${field}”.`
      }
    }
  }
  const settings = data.settings
  if (!isObject(settings)) return 'Missing settings.'
  for (const s of ['general', 'social', 'footer', 'seo', 'store', 'shipping', 'payment', 'notifications', 'appearance']) {
    if (!isObject(settings[s])) return `Settings section “${s}” is missing.`
  }
  const home = data.home
  if (!isObject(home) || !Array.isArray(home.sections) || !Array.isArray(home.announcements) || !Array.isArray(home.testimonials) || !Array.isArray(home.featuredCategoryIds)) {
    return 'Homepage content is missing or invalid.'
  }
  if ((data.adminUsers as { role: string; active: boolean }[]).every((u) => u.role !== 'Super Admin' || !u.active)) {
    return 'The database must contain an active Super Admin.'
  }
  return null
}

const serialise = (db: Database) => JSON.stringify({ version: DB_VERSION, data: db })

function parseStored(raw: string): Database {
  const parsed = JSON.parse(raw) as { version?: number; data?: unknown }
  // Add stepwise migrations here when DB_VERSION is increased.
  if (parsed.version !== DB_VERSION) throw new Error('Unsupported database version')
  const problem = validateDatabase(parsed.data)
  if (problem) throw new Error(problem)
  return parsed.data as Database
}

function write(db: Database) {
  if (health.volatile) return
  const raw = serialise(db)
  try {
    localStorage.setItem(DB_KEY, raw)
    lastRaw = raw
  } catch {
    throw new Error('Browser storage is full or blocked, so the change was not saved. Try removing large uploaded images.')
  }
}

function load(): Database {
  let raw: string | null
  try {
    raw = localStorage.getItem(DB_KEY)
  } catch {
    health.volatile = true
    return createSeedDatabase()
  }
  if (raw) {
    try {
      const db = parseStored(raw)
      lastRaw = raw
      return db
    } catch (error) {
      console.warn('Stored demo data was unreadable; restoring sample data.', error)
      health.recovered = true
      try {
        localStorage.setItem(BACKUP_KEY, raw)
      } catch {
        /* backup is best effort */
      }
    }
  }
  const db = createSeedDatabase()
  try {
    write(db)
  } catch {
    health.volatile = true
  }
  return db
}

export function getDatabase(): Database {
  cache ??= load()
  return cache
}

export function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const emit = () => listeners.forEach((l) => l())

/** Picks up changes written by another tab. */
export function refreshFromStorage() {
  if (health.volatile) return
  let raw: string | null
  try {
    raw = localStorage.getItem(DB_KEY)
  } catch {
    return
  }
  if (!raw || raw === lastRaw) return
  try {
    cache = parseStored(raw)
    lastRaw = raw
    emit()
  } catch {
    /* ignore partial or foreign writes; our copy stays authoritative */
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === DB_KEY) refreshFromStorage()
  })
}

export interface Transaction {
  /** A private, mutable copy of a collection. Changes are saved when the transaction succeeds. */
  get<K extends keyof Database>(key: K): Database[K]
  set<K extends keyof Database>(key: K, value: Database[K]): void
}

/** All-or-nothing update: if `work` throws, or storage rejects the write, nothing changes. */
export function transaction<T>(work: (tx: Transaction) => T): T {
  refreshFromStorage()
  const current = getDatabase()
  const draft: Partial<Database> = {}
  const tx: Transaction = {
    get: (key) => {
      draft[key] ??= structuredClone(current[key])
      return draft[key]!
    },
    set: (key, value) => {
      draft[key] = value
    },
  }
  const result = work(tx)
  if (Object.keys(draft).length) {
    const next = { ...current, ...draft }
    write(next)
    cache = next
    emit()
  }
  return result
}

export function replaceDatabase(db: Database) {
  write(db)
  cache = db
  emit()
}
