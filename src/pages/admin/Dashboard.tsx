import { Link } from 'react-router-dom'
import { AlertTriangle, Ban, CheckCircle2, Clock, IndianRupee, Mail, Package, PackageX, ShoppingBag, Undo2, Users } from 'lucide-react'
import { PageHeader, Panel, PanelLink, StatCard } from '@/components/admin/common'
import { DonutChart, RankBars, TrendChart } from '@/components/admin/Charts'
import { PALETTE } from '@/constants/chart'
import { RangePicker } from '@/components/admin/RangePicker'
import { useRange } from '@/hooks/useRange'
import { Badge, SmartImage, StatusBadge } from '@/components/ui'
import { PAYMENT_LABELS } from '@/constants'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { categorySales, productSales, revenue, stockState, tally, timeSeries, within } from '@/utils/analytics'
import { fmtDate, fmtDateTime, inr } from '@/utils/format'

export default function Dashboard() {
  const picker = useRange('30d')
  const { range } = picker
  const orders = useData('orders')
  const products = useData('products')
  const customers = useData('customers')
  const categories = useData('categories')
  const returns = useData('returns')
  const enquiries = useData('enquiries')
  const activity = useData('activity')
  useSeo('Admin dashboard')

  const inRange = orders.filter((o) => within(o.createdAt, range))
  const series = timeSeries(orders, customers, range)
  const newCustomers = customers.filter((c) => within(c.registeredAt, range)).length
  const low = products.filter((p) => stockState(p) === 'Low stock')
  const out = products.filter((p) => stockState(p) === 'Out of stock')
  const top = productSales(inRange).slice(0, 6)
  const pendingReturns = returns.filter((r) => r.status === 'Pending')
  const pendingRefunds = returns.filter((r) => r.status === 'Approved' && r.refundStatus === 'Pending').length
  const newEnquiries = enquiries.filter((e) => e.status === 'New').length

  return (
    <>
      <PageHeader title="Dashboard" description={`${fmtDate(range.from.toISOString())} – ${fmtDate(range.to.toISOString())} · calculated from demo data`} actions={<RangePicker state={picker} />} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Total Revenue" value={inr(revenue(inRange))} icon={IndianRupee} hint="Excludes cancelled and returned" />
        <StatCard label="Total Orders" value={inRange.length} icon={ShoppingBag} tone="blue" hint="In selected period" to="/admin/orders" />
        <StatCard label="Total Products" value={products.length} icon={Package} tone="violet" hint={`${products.filter((p) => p.active).length} active`} to="/admin/products" />
        <StatCard label="Total Customers" value={customers.length} icon={Users} tone="teal" hint={`${newCustomers} new in period`} to="/admin/customers" />
        <StatCard label="Pending Orders" value={inRange.filter((o) => !['Delivered', 'Cancelled', 'Returned'].includes(o.status)).length} icon={Clock} tone="amber" hint="Not yet delivered" />
        <StatCard label="Completed Orders" value={inRange.filter((o) => o.status === 'Delivered').length} icon={CheckCircle2} />
        <StatCard label="Cancelled Orders" value={inRange.filter((o) => o.status === 'Cancelled').length} icon={Ban} tone="red" />
        <StatCard label="Low Stock Products" value={low.length} icon={AlertTriangle} tone="amber" to="/admin/inventory" />
        <StatCard label="Out-of-Stock Products" value={out.length} icon={PackageX} tone="red" to="/admin/inventory" />
        <StatCard label="Pending Refunds" value={pendingRefunds} icon={Undo2} tone="violet" hint={`${pendingReturns.length} requests awaiting review`} to="/admin/refunds" />
        <StatCard label="New Enquiries" value={newEnquiries} icon={Mail} tone="blue" to="/admin/enquiries" />
        <StatCard label="Average Order Value" value={inr(revenue(inRange) / Math.max(1, inRange.filter((o) => o.status !== 'Cancelled' && o.status !== 'Returned').length))} icon={IndianRupee} tone="teal" />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Panel title="Revenue Overview" className="xl:col-span-2">
          <TrendChart data={series as never} dataKey="revenue" name="Revenue" money height={280} />
        </Panel>
        <Panel title="Order Status Distribution">
          <DonutChart data={tally(inRange, (o) => o.status)} label="Order status" />
        </Panel>
        <Panel title="Sales Trend (units sold)">
          <TrendChart data={series as never} dataKey="units" name="Units" type="line" color={PALETTE[1]} />
        </Panel>
        <Panel title="Orders Over Time">
          <TrendChart data={series as never} dataKey="orders" name="Orders" type="bar" color={PALETTE[3]} />
        </Panel>
        <Panel title="New Customer Growth">
          <TrendChart data={series as never} dataKey="customers" name="New customers" color={PALETTE[4]} />
        </Panel>
        <Panel title="Category-Wise Sales">
          <RankBars data={categorySales(inRange, categories).slice(0, 7)} money />
        </Panel>
        <Panel title="Payment Method Distribution">
          <DonutChart data={tally(inRange, (o) => PAYMENT_LABELS[o.paymentMethod].replace(' (simulated)', ''))} label="Payment methods" />
        </Panel>
        <Panel title="Top-Selling Products">
          <RankBars data={top.map((p) => ({ name: p.name, value: p.units }))} />
        </Panel>

        <Panel title="Recent Orders" action={<PanelLink to="/admin/orders" />} className="xl:col-span-2">
          <div className="-mx-4 overflow-x-auto sm:-mx-5">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th className="!text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 7).map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link className="link" to={`/admin/orders/${o.id}`}>
                        {o.id}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">{o.customer.name}</td>
                    <td className="whitespace-nowrap text-muted">{fmtDateTime(o.createdAt)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="text-right font-semibold">{inr(o.pricing.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Low Stock Alerts" action={<PanelLink to="/admin/inventory" />}>
          <ul className="space-y-2">
            {[...out, ...low].slice(0, 6).map((p) => (
              <li key={p.id} className="flex items-center gap-3 text-sm">
                <SmartImage src={p.images[0]} alt="" className="size-10 rounded-lg object-cover" />
                <Link to={`/admin/products/${p.id}/edit`} className="min-w-0 flex-1 truncate font-semibold hover:underline">
                  {p.name}
                </Link>
                <Badge tone={p.stock === 0 ? 'red' : 'amber'}>{p.stock === 0 ? 'Out' : 'Low'}</Badge>
                <span className="w-6 text-right font-bold">{p.stock}</span>
              </li>
            ))}
            {!out.length && !low.length && <li className="py-6 text-center text-sm text-muted">Stock levels look healthy.</li>}
          </ul>
        </Panel>

        <Panel title="Recent Customers" action={<PanelLink to="/admin/customers" />}>
          <ul className="space-y-2.5">
            {[...customers]
              .sort((a, b) => b.registeredAt.localeCompare(a.registeredAt))
              .slice(0, 5)
              .map((c) => (
                <li key={c.id} className="flex justify-between gap-2 text-sm">
                  <Link to={`/admin/customers/${c.id}`} className="truncate font-semibold hover:underline">
                    {c.name}
                  </Link>
                  <span className="shrink-0 text-xs text-muted">{fmtDate(c.registeredAt)}</span>
                </li>
              ))}
          </ul>
        </Panel>
        <Panel title="Recent Enquiries" action={<PanelLink to="/admin/enquiries" />}>
          <ul className="space-y-2.5">
            {enquiries.slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0">
                  <strong className="block truncate">{e.name}</strong>
                  <span className="block truncate text-xs text-muted">{e.subject}</span>
                </span>
                <StatusBadge status={e.status} />
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Pending Return Requests" action={<PanelLink to="/admin/refunds" />}>
          <ul className="space-y-2.5">
            {pendingReturns.slice(0, 5).map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0">
                  <strong className="block truncate">{r.customerName}</strong>
                  <span className="block truncate text-xs text-muted capitalize">
                    {r.type} · {r.orderId}
                  </span>
                </span>
                <span className="font-semibold">{inr(r.refundAmount)}</span>
              </li>
            ))}
            {!pendingReturns.length && <li className="py-6 text-center text-sm text-muted">Nothing waiting.</li>}
          </ul>
        </Panel>
        <Panel title="Top Products (revenue)">
          <RankBars data={[...productSales(inRange)].sort((a, b) => b.revenue - a.revenue).slice(0, 5).map((p) => ({ name: p.name, value: p.revenue }))} money />
        </Panel>
        <Panel title="Recent Admin Activity" className="xl:col-span-2">
          <ul className="divide-y divide-line">
            {activity.slice(0, 7).map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
                <span>
                  <strong>{a.actor}</strong> <span className="text-muted">{a.action}</span>
                </span>
                <span className="text-xs text-muted">{fmtDateTime(a.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}
