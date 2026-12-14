/** Cross-service helpers that run inside a transaction. */
import type { Transaction } from '@/repositories'
import type { AdminNotification, Settings } from '@/types'
import { uid } from '@/utils/format'

const enabledBy: Partial<Record<AdminNotification['type'], keyof Settings['notifications']>> = {
  order: 'newOrder',
  stock: 'lowStock',
  enquiry: 'enquiry',
  return: 'returns',
}

export function notify(tx: Transaction, type: AdminNotification['type'], title: string, message: string, link: string) {
  const flag = enabledBy[type]
  if (flag && !tx.get('settings').notifications[flag]) return
  const list = tx.get('notifications')
  list.unshift({ id: uid('ntf'), type, title, message, link, read: false, createdAt: new Date().toISOString() })
  list.splice(60)
}

export function logActivity(tx: Transaction, actor: string, action: string) {
  const list = tx.get('activity')
  list.unshift({ id: uid('act'), actor, action, createdAt: new Date().toISOString() })
  list.splice(100)
}

/** Next number after the highest existing one, e.g. ("VR-10100", …) → "VR-10101". */
export function nextCode(prefix: string, existing: string[], start: number) {
  const max = existing.reduce((m, id) => Math.max(m, Number(id.match(/(\d+)$/)?.[1] ?? 0)), start - 1)
  return `${prefix}-${max + 1}`
}

export const nextTxnId = (payments: { id: string }[]) => nextCode('TXN', payments.map((p) => p.id), 900001).replace('-', '')
