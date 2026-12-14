/**
 * SIMULATED authentication. Everything runs in the browser and can be bypassed by
 * anyone with developer tools. Replace with Firebase Authentication for production.
 */
import { GUEST_ID } from '@/constants'
import { fail, mutate } from '@/repositories'
import { sessionRepository } from '@/repositories/session'
import type { Result } from '@/types'
import { demoDigest, uid } from '@/utils/format'
import { cartService } from './cartService'

async function startCustomerSession(result: Result<string>, remember: boolean): Promise<Result<string>> {
  if (result.ok) {
    await cartService.mergeGuest(GUEST_ID, result.data)
    sessionRepository.set('customer', result.data, remember)
  }
  return result
}

export const authService = {
  async loginCustomer(email: string, password: string, remember: boolean) {
    const result = await mutate((tx) => {
      const user = tx.get('customers').find((c) => c.email === email.trim().toLowerCase())
      if (!user || user.passwordDigest !== demoDigest(password)) fail('Incorrect email or password.')
      if (!user!.active) fail('This account has been deactivated. Please contact support.')
      return user!.id
    })
    return startCustomerSession(result, remember)
  },

  async registerCustomer(input: { name: string; email: string; phone: string; password: string }) {
    const result = await mutate((tx) => {
      const list = tx.get('customers')
      const email = input.email.trim().toLowerCase()
      if (list.some((c) => c.email === email)) fail('An account with this email already exists.')
      const id = uid('cus')
      list.unshift({ id, name: input.name.trim(), email, phone: input.phone.trim(), passwordDigest: demoDigest(input.password), active: true, addresses: [], notes: '', orderCount: 0, registeredAt: new Date().toISOString() })
      return id
    })
    return startCustomerSession(result, true)
  },

  /** Demo reset: a real system would email a signed link instead. */
  resetPassword: (email: string, password: string) =>
    mutate((tx) => {
      const user = tx.get('customers').find((c) => c.email === email.trim().toLowerCase())
      if (!user) fail('No demo account uses that email.')
      user!.passwordDigest = demoDigest(password)
    }),

  async loginAdmin(email: string, password: string, remember: boolean) {
    const result = await mutate((tx) => {
      const user = tx.get('adminUsers').find((u) => u.email === email.trim().toLowerCase())
      if (!user || user.passwordDigest !== demoDigest(password)) fail('Incorrect email or password.')
      if (!user!.active) fail('This admin account is deactivated.')
      user!.lastLogin = new Date().toISOString()
      return user!.id
    })
    if (result.ok) sessionRepository.set('admin', result.data, remember)
    return result
  },

  logoutCustomer: () => sessionRepository.clear('customer'),
  logoutAdmin: () => sessionRepository.clear('admin'),
}
