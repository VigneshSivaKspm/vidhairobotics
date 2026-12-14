import { fail, findOrFail, mutate } from '@/repositories'
import type { Address, ID } from '@/types'
import { uid } from '@/utils/format'
import { logActivity } from './shared'

export const customerService = {
  updateProfile: (id: ID, input: { name: string; email: string; phone: string }) =>
    mutate((tx) => {
      const list = tx.get('customers')
      const email = input.email.trim().toLowerCase()
      if (list.some((c) => c.id !== id && c.email === email)) fail('Another account already uses this email.')
      Object.assign(findOrFail(list, id, 'Customer'), { name: input.name.trim(), email, phone: input.phone.trim() })
    }),

  saveAddress: (customerId: ID, address: Omit<Address, 'id'>, addressId?: ID) =>
    mutate((tx) => {
      const customer = findOrFail(tx.get('customers'), customerId, 'Customer')
      const id = addressId ?? uid('addr')
      const next = { ...address, id, isDefault: address.isDefault || customer.addresses.length === 0 }
      const index = customer.addresses.findIndex((a) => a.id === id)
      if (index >= 0) customer.addresses[index] = next
      else customer.addresses.push(next)
      if (next.isDefault) customer.addresses.forEach((a) => (a.isDefault = a.id === id))
      else if (!customer.addresses.some((a) => a.isDefault)) customer.addresses[0]!.isDefault = true
    }),

  removeAddress: (customerId: ID, addressId: ID) =>
    mutate((tx) => {
      const customer = findOrFail(tx.get('customers'), customerId, 'Customer')
      customer.addresses = customer.addresses.filter((a) => a.id !== addressId)
      if (customer.addresses.length && !customer.addresses.some((a) => a.isDefault)) customer.addresses[0]!.isDefault = true
    }),

  setActive: (id: ID, active: boolean, actor: string) =>
    mutate((tx) => {
      const customer = findOrFail(tx.get('customers'), id, 'Customer')
      customer.active = active
      logActivity(tx, actor, `${active ? 'Activated' : 'Deactivated'} customer ${customer.name}`)
    }),

  setNotes: (id: ID, notes: string) =>
    mutate((tx) => {
      findOrFail(tx.get('customers'), id, 'Customer').notes = notes
    }),
}
