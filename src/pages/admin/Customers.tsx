import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Eye } from 'lucide-react'
import { PageHeader, Panel, StatCard } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { Badge, StatusBadge } from '@/components/ui'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { customerService } from '@/services/customerService'
import { confirmAction } from '@/stores/ui'
import type { Customer, Order } from '@/types'
import { countsAsSale, revenue } from '@/utils/analytics'
import { fmtDate, inr, initials } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import { NotFoundView } from '../NotFound'

export default function Customers() {
  const customers = useData('customers')
  const orders = useData('orders')
  const [status, setStatus] = useState('')
  useSeo('Customers')

  const byCustomer = new Map<string, Order[]>()
  orders.forEach((o) => byCustomer.set(o.customerId, [...(byCustomer.get(o.customerId) ?? []), o]))
  const spent = (c: Customer) => revenue(byCustomer.get(c.id) ?? [])
  const city = (c: Customer) => c.addresses.find((a) => a.isDefault)?.city ?? ''

  const columns: Column<Customer>[] = [
    {
      key: 'name',
      header: 'Customer',
      value: (c) => c.name,
      cell: (c) => (
        <div className="flex min-w-52 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-forest">{initials(c.name)}</span>
          <Link to={`/admin/customers/${c.id}`} className="font-bold hover:text-brand-strong">
            {c.name}
          </Link>
        </div>
      ),
    },
    { key: 'email', header: 'Email', value: (c) => c.email, cell: (c) => <span className="text-muted">{c.email}</span> },
    { key: 'phone', header: 'Mobile', value: (c) => c.phone, cell: (c) => <span className="whitespace-nowrap">{c.phone}</span> },
    { key: 'city', header: 'City', value: city, cell: (c) => city(c) || '—' },
    { key: 'orders', header: 'Orders', align: 'right', value: (c) => c.orderCount, cell: (c) => c.orderCount },
    { key: 'spent', header: 'Total spending', align: 'right', value: spent, cell: (c) => <strong>{inr(spent(c))}</strong> },
    { key: 'registered', header: 'Registered', value: (c) => c.registeredAt, cell: (c) => <span className="whitespace-nowrap">{fmtDate(c.registeredAt)}</span> },
    { key: 'status', header: 'Status', value: (c) => (c.active ? 'Active' : 'Inactive'), cell: (c) => <StatusBadge status={c.active ? 'Active' : 'Inactive'} /> },
    { key: 'view', header: '', align: 'right', cell: (c) => <Link to={`/admin/customers/${c.id}`} className="icon-btn size-9" aria-label={`View ${c.name}`}><Eye size={15} /></Link> },
  ]

  return (
    <>
      <PageHeader title="Customers" description={`${customers.length} fictional demo customers`} />
      <DataTable
        rows={customers.filter((c) => !status || (status === 'Active') === c.active)}
        columns={columns}
        rowId={(c) => c.id}
        search={(c) => `${c.name} ${c.email} ${c.phone} ${city(c)}`}
        searchPlaceholder="Search name, email, mobile or city"
        exportName="customers"
        filters={<FilterSelect label="Status" value={status} onChange={setStatus} options={['Active', 'Inactive']} />}
      />
    </>
  )
}

function Notes({ customer }: { customer: Customer }) {
  const [notes, setNotes] = useState(customer.notes)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void notifyResult(customerService.setNotes(customer.id, notes.trim()), 'Notes saved')
      }}
    >
      <textarea className="input" rows={4} aria-label="Customer notes" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={800} />
      <button className="btn btn-outline btn-sm mt-2" disabled={notes === customer.notes}>
        Save notes
      </button>
    </form>
  )
}

export function CustomerDetail() {
  const { id } = useParams()
  const user = useAdminUser()
  const customer = useData('customers').find((c) => c.id === id)
  const orders = useData('orders').filter((o) => o.customerId === id)
  const tickets = useData('tickets').filter((t) => t.customerId === id)
  useSeo(customer?.name ?? 'Customer')
  if (!customer) return <NotFoundView title="Customer not found" text="There is no customer with that ID." home="/admin/dashboard" />

  async function toggle() {
    const next = !customer!.active
    if (!next && !(await confirmAction({ title: 'Deactivate customer?', message: `${customer!.name} will be signed out and unable to log in or order.`, confirmText: 'Deactivate', danger: true }))) return
    await notifyResult(customerService.setActive(customer!.id, next, user.name), next ? 'Customer activated' : 'Customer deactivated')
  }

  return (
    <>
      <PageHeader
        title={customer.name}
        description={`Customer since ${fmtDate(customer.registeredAt)}`}
        actions={
          <>
            <StatusBadge status={customer.active ? 'Active' : 'Inactive'} />
            <button className={`btn btn-sm ${customer.active ? 'btn-outline text-red-600' : 'btn-primary'}`} onClick={toggle}>
              {customer.active ? 'Deactivate' : 'Activate'}
            </button>
          </>
        }
      />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total spending" value={inr(revenue(orders))} />
        <StatCard label="Orders" value={orders.length} tone="blue" />
        <StatCard label="Average order" value={inr(revenue(orders) / Math.max(1, orders.filter(countsAsSale).length))} />
        <StatCard label="Support tickets" value={tickets.length} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[340px_1fr]">
        <div className="space-y-4">
          <Panel title="Contact information">
            <p className="text-sm break-words text-muted">
              {customer.email}
              <br />
              {customer.phone}
            </p>
          </Panel>
          <Panel title="Saved addresses">
            {customer.addresses.length === 0 && <p className="text-sm text-muted">No saved addresses.</p>}
            <ul className="space-y-3 text-sm">
              {customer.addresses.map((a) => (
                <li key={a.id}>
                  <Badge tone="blue">{a.label}</Badge> {a.isDefault && <Badge tone="green">Default</Badge>}
                  <p className="mt-1 text-muted">
                    {a.fullName}, {[a.line1, a.line2, a.city, a.district, a.state].filter(Boolean).join(', ')} {a.pincode}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Customer notes">
            <Notes key={customer.id} customer={customer} />
          </Panel>
        </div>
        <Panel title="Order history">
          {orders.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted">No orders yet.</p>
          ) : (
            <div className="-mx-4 overflow-x-auto sm:-mx-5">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Date</th>
                    <th>Items</th>
                    <th>Status</th>
                    <th className="!text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <Link className="link whitespace-nowrap" to={`/admin/orders/${o.id}`}>
                          {o.id}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap">{fmtDate(o.createdAt)}</td>
                      <td className="max-w-64 truncate text-muted">{o.items.map((i) => i.name).join(', ')}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td className="text-right font-semibold">{inr(o.pricing.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  )
}
