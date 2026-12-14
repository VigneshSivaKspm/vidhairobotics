/**
 * Repository layer. Reads are exposed as snapshot + subscribe (the same shape as a
 * Firestore onSnapshot listener); writes go through `mutate`, which services wrap.
 */
import { getDatabase, subscribe, transaction, type Transaction } from '@/data/database'
import type { Database, Result } from '@/types'

export type { Transaction }

export const repository = {
  subscribe,
  snapshot: <K extends keyof Database>(key: K): Database[K] => getDatabase()[key],
}

/** An expected business-rule failure whose message is safe to show to the user. */
export class DomainError extends Error {}

export function fail(message: string): never {
  throw new DomainError(message)
}

export async function mutate<T>(work: (tx: Transaction) => T): Promise<Result<T>> {
  try {
    return { ok: true, data: transaction(work) }
  } catch (error) {
    if (!(error instanceof DomainError)) console.error(error)
    return { ok: false, error: error instanceof Error ? error.message : 'Something went wrong. Please try again.' }
  }
}

export function findOrFail<T extends { id: string }>(list: T[], id: string, what: string): T {
  return list.find((x) => x.id === id) ?? fail(`${what} was not found.`)
}

/** Runs service logic against throw-away copies: nothing is written or announced. */
export async function dryRun<T>(work: (tx: Transaction) => T): Promise<Result<T>> {
  const scratch = new Map<keyof Database, unknown>()
  const tx: Transaction = {
    get: <K extends keyof Database>(key: K) => {
      if (!scratch.has(key)) scratch.set(key, structuredClone(repository.snapshot(key)))
      return scratch.get(key) as Database[K]
    },
    set: (key, value) => {
      scratch.set(key, value)
    },
  }
  try {
    return { ok: true, data: work(tx) }
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Something went wrong. Please try again." }
  }
}
