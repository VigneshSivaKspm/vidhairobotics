/** Account dashboard, profile and saved addresses. */
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { Heart, IndianRupee, LifeBuoy, MapPin, Package, Pencil, Plus, Trash2, Truck } from 'lucide-react'
import { Fields, type FieldDef } from '@/components/forms/Fields'
import { Badge, EmptyState, StatusBadge } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { INDIAN_STATES } from '@/constants'
import { useData, useList } from '@/hooks/useData'
import { customerService } from '@/services/customerService'
import { confirmAction } from '@/stores/ui'
import type { Address } from '@/types'
import { fmtDate, inr } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import * as rules from '@/utils/schemas'
import { useAccount } from '@/hooks/useAccount'

export function Dashboard() {
  const customer = useAccount()
  const orders = useData('orders').filter((o) => o.customerId === customer.id)
  const tickets = useData('tickets').filter((t) => t.customerId === customer.id && (t.status === 'Open' || t.status === 'In Progress'))
  const wishlist = useList('wishlists')
  const spent = orders.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned').reduce((s, o) => s + o.pricing.total, 0)
  const active = orders.filter((o) => !['Delivered', 'Cancelled', 'Returned'].includes(o.status))

  const stats = [
    { label: 'Total orders', value: orders.length, icon: Package, tone: 'bg-blue-50 text-tech', to: '/account/orders' },
    { label: 'In progress', value: active.length, icon: Truck, tone: 'bg-amber-50 text-amber-700', to: '/account/orders' },
    { label: 'Total spent', value: inr(spent), icon: IndianRupee, tone: 'bg-mint text-brand-strong', to: '/account/orders' },
    { label: 'Wishlist', value: wishlist.length, icon: Heart, tone: 'bg-red-50 text-red-600', to: '/wishlist' },
    { label: 'Open tickets', value: tickets.length, icon: LifeBuoy, tone: 'bg-violet-50 text-violet-700', to: '/account/support' },
    { label: 'Saved addresses', value: customer.addresses.length, icon: MapPin, tone: 'bg-teal-50 text-teal-700', to: '/account/addresses' },
  ]

  return (
    <>
      <h1 className="text-2xl font-extrabold">Hello, {customer.name.split(' ')[0]}</h1>
      <p className="text-sm text-muted">Customer since {fmtDate(customer.registeredAt)}</p>
      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        {stats.map(({ label, value, icon: Icon, tone, to }) => (
          <Link key={label} to={to} className="card p-4 transition hover:shadow-soft">
            <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
              <Icon size={19} />
            </span>
            <p className="mt-3 font-display text-2xl font-extrabold">{value}</p>
            <p className="text-xs text-muted">{label}</p>
          </Link>
        ))}
      </div>
      <section className="card mt-6">
        <div className="flex items-center justify-between p-4">
          <h2 className="font-extrabold">Recent orders</h2>
          <Link to="/account/orders" className="link text-sm">
            View all
          </Link>
        </div>
        {orders.length === 0 ? (
          <EmptyState icon={Package} title="No orders yet" action={<Link to="/shop" className="btn btn-primary">Start shopping</Link>} />
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {orders.slice(0, 4).map((o) => (
              <li key={o.id}>
                <Link to={`/account/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm hover:bg-mist">
                  <span>
                    <strong>{o.id}</strong>
                    <span className="block text-xs text-muted">
                      {fmtDate(o.createdAt)} · {o.items.length} item{o.items.length > 1 ? 's' : ''}
                    </span>
                  </span>
                  <StatusBadge status={o.status} />
                  <strong>{inr(o.pricing.total)}</strong>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

export function Profile() {
  const customer = useAccount()
  const schema = rules.contactSchema
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), values: { name: customer.name, email: customer.email, phone: customer.phone } })
  const submit = form.handleSubmit(async (v) => {
    await notifyResult(customerService.updateProfile(customer.id, v), 'Profile updated')
  })
  return (
    <>
      <h1 className="text-2xl font-extrabold">Personal profile</h1>
      <form onSubmit={submit} noValidate className="card mt-5 max-w-2xl p-5">
        <Fields form={form} fields={[{ name: 'name', label: 'Full name', wide: true }, { name: 'email', label: 'Email', type: 'email' }, { name: 'phone', label: 'Mobile number', type: 'tel' }]} />
        <div className="mt-5 flex gap-2">
          <button className="btn btn-primary" disabled={!form.formState.isDirty}>
            Save changes
          </button>
          <button type="button" className="btn btn-outline" disabled={!form.formState.isDirty} onClick={() => form.reset()}>
            Discard
          </button>
        </div>
      </form>
    </>
  )
}

const addressSchema = rules.addressSchema.extend({ isDefault: z.boolean() })
type AddressForm = z.infer<typeof addressSchema>

function AddressEditor({ address, onClose }: { address: Address | 'new'; onClose: () => void }) {
  const customer = useAccount()
  const editing = address === 'new' ? null : address
  const form = useForm<AddressForm>({ resolver: zodResolver(addressSchema), defaultValues: editing ?? { ...rules.emptyAddress, fullName: customer.name, phone: customer.phone, isDefault: false } })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(customerService.saveAddress(customer.id, v, editing?.id), 'Address saved')
    if (result.ok) onClose()
  })
  return (
    <form onSubmit={submit} noValidate>
      <Fields form={form} fields={[...(rules.addressFields(INDIAN_STATES) as unknown as FieldDef<AddressForm>[]), { name: 'isDefault', label: 'Use as default address', type: 'checkbox' }]} />
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-primary">Save address</button>
      </div>
    </form>
  )
}

export function Addresses() {
  const customer = useAccount()
  const [editing, setEditing] = useState<Address | 'new' | null>(null)

  async function remove(a: Address) {
    if (await confirmAction({ title: 'Delete address?', message: `${a.line1}, ${a.city} will be removed.`, confirmText: 'Delete', danger: true })) {
      await notifyResult(customerService.removeAddress(customer.id, a.id), 'Address deleted')
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">Saved addresses</h1>
        <button className="btn btn-primary" onClick={() => setEditing('new')}>
          <Plus size={16} /> Add address
        </button>
      </div>
      {customer.addresses.length === 0 ? (
        <EmptyState icon={MapPin} title="No saved addresses" text="Add one to check out faster." />
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2">
          {customer.addresses.map((a) => (
            <li key={a.id} className="card p-4 text-sm">
              <div className="flex gap-2">
                <Badge tone="blue">{a.label}</Badge>
                {a.isDefault && <Badge tone="green">Default</Badge>}
              </div>
              <p className="mt-2 font-bold">{a.fullName}</p>
              <p className="text-muted">
                {[a.line1, a.line2].filter(Boolean).join(', ')}
                <br />
                {a.city}, {a.district}, {a.state} {a.pincode}
                <br />
                {a.phone}
              </p>
              <div className="mt-3 flex gap-2">
                <button className="btn btn-outline btn-sm" onClick={() => setEditing(a)}>
                  <Pencil size={13} /> Edit
                </button>
                <button className="btn btn-ghost btn-sm text-red-600" onClick={() => remove(a)}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add address' : 'Edit address'} size="md">
        {editing && <AddressEditor address={editing} onClose={() => setEditing(null)} />}
      </Modal>
    </>
  )
}
