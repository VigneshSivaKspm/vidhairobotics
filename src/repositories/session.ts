/** Demo session storage. "Remember me" uses localStorage, otherwise the tab's sessionStorage. */
import { ADMIN_SESSION_KEY, CUSTOMER_SESSION_KEY } from '@/constants'

export type SessionKind = 'customer' | 'admin'
type Listener = () => void

const keys: Record<SessionKind, string> = { customer: CUSTOMER_SESSION_KEY, admin: ADMIN_SESSION_KEY }
const memory: Partial<Record<SessionKind, string>> = {}
const listeners = new Set<Listener>()
const emit = () => listeners.forEach((l) => l())

export const sessionRepository = {
  get(kind: SessionKind): string | null {
    try {
      return sessionStorage.getItem(keys[kind]) ?? localStorage.getItem(keys[kind])
    } catch {
      return memory[kind] ?? null
    }
  },
  set(kind: SessionKind, userId: string, remember: boolean) {
    this.clear(kind, false)
    memory[kind] = userId
    try {
      ;(remember ? localStorage : sessionStorage).setItem(keys[kind], userId)
    } catch {
      /* memory fallback already set */
    }
    emit()
  },
  clear(kind: SessionKind, notify = true) {
    delete memory[kind]
    try {
      sessionStorage.removeItem(keys[kind])
      localStorage.removeItem(keys[kind])
    } catch {
      /* nothing to clear */
    }
    if (notify) emit()
  },
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  },
}

if (typeof window !== 'undefined') window.addEventListener('storage', emit)
