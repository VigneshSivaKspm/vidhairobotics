/** Simulated admin users and notifications. Real authorisation needs server-side security rules. */
import { fail, findOrFail, mutate, type Transaction } from '@/repositories'
import type { AdminUser, ID } from '@/types'
import { demoDigest, uid } from '@/utils/format'
import { logActivity } from './shared'

export type AdminUserInput = Pick<AdminUser, 'name' | 'email' | 'role' | 'permissions' | 'active'> & { password: string }

function assertSuperAdminRemains(tx: Transaction) {
  if (!tx.get('adminUsers').some((u) => u.active && u.role === 'Super Admin')) fail('At least one active Super Admin is required.')
}

export const adminService = {
  saveUser: (input: AdminUserInput, actorId: ID, actor: string, id?: ID) =>
    mutate((tx) => {
      const list = tx.get('adminUsers')
      const email = input.email.trim().toLowerCase()
      if (list.some((u) => u.id !== id && u.email === email)) fail('An admin with this email already exists.')
      if (id === actorId && !input.active) fail('You cannot deactivate your own account.')
      const { password, ...data } = { ...input, email }
      if (data.role === 'Super Admin') data.permissions = [...new Set([...data.permissions, 'users' as const, 'settings' as const])]
      if (id) {
        const user = findOrFail(list, id, 'Admin user')
        Object.assign(user, data)
        if (password) user.passwordDigest = demoDigest(password)
      } else {
        if (password.length < 6) fail('Set a demo password of at least 6 characters.')
        list.push({ ...data, id: uid('adm'), passwordDigest: demoDigest(password), createdAt: new Date().toISOString(), lastLogin: null })
      }
      assertSuperAdminRemains(tx)
      logActivity(tx, actor, `Saved admin user ${email}`)
    }),

  setActive: (id: ID, active: boolean, actorId: ID, actor: string) =>
    mutate((tx) => {
      if (id === actorId && !active) fail('You cannot deactivate your own account.')
      const user = findOrFail(tx.get('adminUsers'), id, 'Admin user')
      user.active = active
      assertSuperAdminRemains(tx)
      logActivity(tx, actor, `${active ? 'Activated' : 'Deactivated'} ${user.email}`)
    }),

  updateProfile: (id: ID, name: string, password?: { current: string; next: string }) =>
    mutate((tx) => {
      const user = findOrFail(tx.get('adminUsers'), id, 'Admin user')
      if (!name.trim()) fail('Name is required.')
      user.name = name.trim()
      if (password) {
        if (user.passwordDigest !== demoDigest(password.current)) fail('Current password is incorrect.')
        user.passwordDigest = demoDigest(password.next)
      }
    }),

  markNotification: (id: ID | 'all') =>
    mutate((tx) => {
      tx.get('notifications').forEach((n) => {
        if (id === 'all' || n.id === id) n.read = true
      })
    }),

  removeNotification: (id: ID | 'all') =>
    mutate((tx) => {
      tx.set('notifications', id === 'all' ? [] : tx.get('notifications').filter((n) => n.id !== id))
    }),
}
