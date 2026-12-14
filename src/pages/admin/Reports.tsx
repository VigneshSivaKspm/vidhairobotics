import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, Panel, StatCard } from '@/components/admin/common'
import { DonutChart, RankBars, TrendChart } from '@/components/admin/Charts'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { RangePicker } from '@/components/admin/RangePicker'
import { useRange } from '@/hooks/useRange'
import { Tabs } from '@/components/ui'
import { PAYMENT_LABELS } from '@/constants'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { countsAsSale, productSales, revenue, stockState, tally, timeSeries, within } from '@/utils/analytics'
import { downloadCsv, type CsvValue } from '@/utils/csv'
import { fmtDate, inr } from '@/utils/format'

const REPORTS = ['Sales', 'Revenue', 'Product Performance', 'Category-Wise', 'Inventory', 'Customer', 'Order', 'Payment', 'Discount', 'Return & Refund'] as const
type ReportName = (typeof REPORTS)[number]

interface Report {
  headers: string[]
  rows: CsvValue[][]
  /** Columns holding rupee amounts, formatted on screen but raw in CSV. */
  money: number[]
  summary: [string, string | number][]
  chart: { title: string; kind: 'trend' | 'donut' | 'rank'; data: { name: string; value: number }[]; money?: boolean }
}

export default function Reports() {
  const picker = useRange('year')
  const { range } = picker
  const data = {
    orders: useData('orders'),
    products: useData('products'),
    categories: useData('categories'),
    customers: useData('customers'),
    payments: useData('payments'),
    returns: useData('returns'),
  }
  const [name, setName] = useState<ReportName>('Sales')
  const [category, setCategory] = useState('')
  const [product, setProduct] = useState('')
  const [payment, setPayment] = useState('')
  useSeo('Reports')

  // Category and product filters keep orders containing a matching item, counting only those items.
  const lineMatch = (i: { categoryId: string; productId: string }) => (!category || i.categoryId === category) && (!product || i.productId === product)
  const orders = data.orders
    .filter((o) => within(o.createdAt, range) && (!payment || o.paymentStatus === payment) && o.items.some(lineMatch))
    .map((o) => {
      if (!category && !product) return o
      const items = o.items.filter(lineMatch)
      const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0)
      const share = subtotal / o.pricing.subtotal
      return { ...o, items, pricing: { ...o.pricing, subtotal, discount: Math.round(o.pricing.discount * share), shipping: 0, tax: Math.round(o.pricing.tax * share), total: Math.round(subtotal - o.pricing.discount * share) } }
    })
  const orderIds = new Set(orders.map((o) => o.id))
  const sales = orders.filter(countsAsSale)
  const series = timeSeries(orders, data.customers, range)
  const catName = (id: string) => data.categories.find((c) => c.id === id)?.name ?? 'Removed'
  const units = (list: typeof orders) => list.reduce((s, o) => s + o.items.reduce((t, i) => t + i.quantity, 0), 0)
  const sum = (list: typeof orders, key: 'subtotal' | 'discount' | 'shipping' | 'tax' | 'total') => list.reduce((s, o) => s + o.pricing[key], 0)
  const trend = (key: 'revenue' | 'orders' | 'units') => series.map((b) => ({ name: b.label, value: b[key] }))
  const paymentLabel = (m: keyof typeof PAYMENT_LABELS) => PAYMENT_LABELS[m].replace(' (simulated)', '')
  const stockProducts = data.products.filter((p) => (!category || p.categoryId === category) && (!product || p.id === product))

  const build: Record<ReportName, () => Report> = {
    Sales: () => ({
      headers: ['Period', 'Orders', 'Units sold', 'Sales value'],
      rows: series.filter((b) => b.orders).map((b) => [b.label, b.orders, b.units, b.revenue]),
      money: [3],
      summary: [['Orders', orders.length], ['Units sold', units(sales)], ['Sales value', inr(revenue(orders))], ['Average order', inr(revenue(orders) / Math.max(1, sales.length))]],
      chart: { title: 'Units sold over time', kind: 'trend', data: trend('units') },
    }),
    Revenue: () => ({
      headers: ['Order', 'Date', 'Subtotal', 'Discount', 'Shipping', 'Tax', 'Total'],
      rows: sales.map((o) => [o.id, fmtDate(o.createdAt), o.pricing.subtotal, o.pricing.discount, o.pricing.shipping, o.pricing.tax, o.pricing.total]),
      money: [2, 3, 4, 5, 6],
      summary: [['Revenue', inr(revenue(orders))], ['Gross subtotal', inr(sum(sales, 'subtotal'))], ['Shipping collected', inr(sum(sales, 'shipping'))], ['Tax component', inr(sum(sales, 'tax'))]],
      chart: { title: 'Revenue over time', kind: 'trend', data: trend('revenue'), money: true },
    }),
    'Product Performance': () => {
      const rows = productSales(orders)
      return {
        headers: ['Product', 'Category', 'Units sold', 'Sales value', 'Current stock'],
        rows: rows.map((r) => [r.name, catName(r.categoryId), r.units, r.revenue, data.products.find((p) => p.id === r.id)?.stock ?? 0]),
        money: [3],
        summary: [['Products sold', rows.length], ['Units', rows.reduce((s, r) => s + r.units, 0)], ['Best seller', rows[0]?.name ?? '—']],
        chart: { title: 'Top products by units', kind: 'rank', data: rows.slice(0, 8).map((r) => ({ name: r.name, value: r.units })) },
      }
    },
    'Category-Wise': () => {
      const lines = sales.flatMap((o) => o.items)
      const value = tally(lines, (i) => catName(i.categoryId), (i) => i.unitPrice * i.quantity)
      const qty = new Map(tally(lines, (i) => catName(i.categoryId), (i) => i.quantity).map((x) => [x.name, x.value]))
      return {
        headers: ['Category', 'Units sold', 'Sales value'],
        rows: value.map((v) => [v.name, qty.get(v.name) ?? 0, v.value]),
        money: [2],
        summary: [['Categories with sales', value.length], ['Top category', value[0]?.name ?? '—']],
        chart: { title: 'Sales by category', kind: 'donut', data: value.slice(0, 8), money: true },
      }
    },
    Inventory: () => ({
      headers: ['Product', 'SKU', 'Category', 'Stock', 'State', 'Retail value'],
      rows: stockProducts.map((p) => [p.name, p.sku, catName(p.categoryId), p.stock, stockState(p), p.stock * p.price]),
      money: [5],
      summary: [['Products', stockProducts.length], ['Units on hand', stockProducts.reduce((s, p) => s + p.stock, 0)], ['Retail value', inr(stockProducts.reduce((s, p) => s + p.stock * p.price, 0))], ['Note', 'Current snapshot']],
      chart: { title: 'Stock state', kind: 'donut', data: tally(stockProducts, stockState) },
    }),
    Customer: () => {
      const rows = data.customers
        .map((c) => {
          const list = orders.filter((o) => o.customerId === c.id)
          return { c, orders: list.length, spent: revenue(list) }
        })
        .filter((r) => r.orders || within(r.c.registeredAt, range))
        .sort((a, b) => b.spent - a.spent)
      return {
        headers: ['Customer', 'Email', 'Registered', 'Orders', 'Spending'],
        rows: rows.map((r) => [r.c.name, r.c.email, fmtDate(r.c.registeredAt), r.orders, r.spent]),
        money: [4],
        summary: [['Buying customers', rows.filter((r) => r.orders).length], ['New registrations', data.customers.filter((c) => within(c.registeredAt, range)).length], ['Top customer', rows[0]?.c.name ?? '—']],
        chart: { title: 'Top customers by spending', kind: 'rank', data: rows.slice(0, 8).map((r) => ({ name: r.c.name, value: r.spent })), money: true },
      }
    },
    Order: () => ({
      headers: ['Order', 'Date', 'Customer', 'Items', 'Status', 'Payment', 'Total'],
      rows: orders.map((o) => [o.id, fmtDate(o.createdAt), o.customer.name, units([o]), o.status, o.paymentStatus, o.pricing.total]),
      money: [6],
      summary: [['Orders', orders.length], ['Delivered', orders.filter((o) => o.status === 'Delivered').length], ['Cancelled', orders.filter((o) => o.status === 'Cancelled').length], ['Returned', orders.filter((o) => o.status === 'Returned').length]],
      chart: { title: 'Orders by status', kind: 'donut', data: tally(orders, (o) => o.status) },
    }),
    Payment: () => {
      const list = data.payments.filter((p) => within(p.createdAt, range) && (!payment || p.status === ({ Paid: 'Success' }[payment] ?? payment)) && (!(category || product) || (p.orderId && orderIds.has(p.orderId))))
      return {
        headers: ['Transaction', 'Order', 'Customer', 'Method', 'Type', 'Status', 'Date', 'Amount'],
        rows: list.map((p) => [p.id, p.orderId ?? '—', p.customerName, paymentLabel(p.method), p.type, p.status, fmtDate(p.createdAt), p.amount]),
        money: [7],
        summary: [['Transactions', list.length], ['Successful', inr(list.filter((p) => p.status === 'Success').reduce((s, p) => s + p.amount, 0))], ['Pending', inr(list.filter((p) => p.status === 'Pending').reduce((s, p) => s + p.amount, 0))], ['Failed', list.filter((p) => p.status === 'Failed').length]],
        chart: { title: 'Transactions by method', kind: 'donut', data: tally(list, (p) => paymentLabel(p.method)) },
      }
    },
    Discount: () => {
      const used = sales.filter((o) => o.pricing.discount > 0 || o.couponCode)
      return {
        headers: ['Order', 'Date', 'Coupon', 'Subtotal', 'Discount', 'Total'],
        rows: used.map((o) => [o.id, fmtDate(o.createdAt), o.couponCode ?? '—', o.pricing.subtotal, o.pricing.discount, o.pricing.total]),
        money: [3, 4, 5],
        summary: [['Orders with coupons', used.length], ['Discount given', inr(sum(used, 'discount'))], ['Value of discounted orders', inr(sum(used, 'total'))]],
        chart: { title: 'Coupon usage', kind: 'rank', data: tally(used, (o) => o.couponCode ?? 'Other') },
      }
    },
    'Return & Refund': () => {
      const list = data.returns.filter((r) => within(r.createdAt, range) && (!(category || product || payment) || orderIds.has(r.orderId) || r.items.some((i) => i.productId === product)))
      return {
        headers: ['Request', 'Type', 'Order', 'Customer', 'Reason', 'Approval', 'Refund status', 'Amount'],
        rows: list.map((r) => [r.id, r.type, r.orderId, r.customerName, r.reason, r.status, r.refundStatus, r.refundAmount]),
        money: [7],
        summary: [['Requests', list.length], ['Approved', list.filter((r) => r.status === 'Approved').length], ['Pending', list.filter((r) => r.status === 'Pending').length], ['Refunded', inr(list.filter((r) => r.refundStatus === 'Completed').reduce((s, r) => s + r.refundAmount, 0))]],
        chart: { title: 'Requests by reason', kind: 'rank', data: tally(list, (r) => r.reason) },
      }
    },
  }

  const report = build[name]()
  type Row = { id: string; cells: CsvValue[] }
  const rows: Row[] = report.rows.map((cells, i) => ({ id: `${i}`, cells }))
  const columns: Column<Row>[] = report.headers.map((header, i) => ({
    key: header,
    header,
    align: typeof report.rows[0]?.[i] === 'number' ? 'right' : undefined,
    value: (r) => (r.cells[i] as string | number) ?? '',
    cell: (r) => <span className="whitespace-nowrap">{report.money.includes(i) ? inr(Number(r.cells[i])) : r.cells[i]}</span>,
  }))

  function exportCsv() {
    downloadCsv(`${name.toLowerCase().replace(/[^a-z]+/g, '-')}-report-${new Date().toISOString().slice(0, 10)}`, report.headers, report.rows)
    toast.success(`${name} report exported (${report.rows.length} rows)`)
  }

  const period = `${fmtDate(range.from.toISOString())} – ${fmtDate(range.to.toISOString())}`

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description={`${name} report · ${period} · demo data`}
        actions={
          <>
            <button className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={15} /> Print
            </button>
            <button className="btn btn-primary" onClick={exportCsv} disabled={!report.rows.length}>
              <Download size={15} /> Export CSV
            </button>
          </>
        }
      />
      <Tabs tabs={REPORTS} value={name} onChange={setName} />
      <div className="no-print my-4 flex flex-wrap gap-2">
        <RangePicker state={picker} />
        <FilterSelect label="Category" value={category} onChange={(v) => { setCategory(v); setProduct('') }} options={data.categories.map((c) => ({ value: c.id, label: c.name }))} />
        <FilterSelect label="Product" value={product} onChange={setProduct} options={data.products.filter((p) => !category || p.categoryId === category).map((p) => ({ value: p.id, label: p.name }))} />
        <FilterSelect label="Payment status" value={payment} onChange={setPayment} options={['Paid', 'Pending', 'Failed', 'Refunded']} />
      </div>
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {report.summary.map(([label, value]) => (
          <StatCard key={label} label={label} value={<span className={typeof value === 'string' && value.length > 14 ? 'text-base' : ''}>{value}</span>} />
        ))}
      </div>
      <Panel title={report.chart.title} className="mb-4 print:hidden">
        {report.chart.kind === 'trend' ? (
          <TrendChart data={report.chart.data.map((d) => ({ label: d.name, value: d.value }))} dataKey="value" name={report.chart.title} money={report.chart.money} height={250} />
        ) : report.chart.kind === 'donut' ? (
          <DonutChart data={report.chart.data} money={report.chart.money} label={report.chart.title} />
        ) : (
          <RankBars data={report.chart.data} money={report.chart.money} />
        )}
      </Panel>
      <div className="print:hidden">
        <DataTable key={name} rows={rows} columns={columns} rowId={(r) => r.id} search={(r) => r.cells.join(' ')} pageSize={12} />
      </div>
      {/* The printed version lists every row, not just the visible page. */}
      <table className="hidden w-full border-collapse text-left text-[11px] print:table">
        <thead>
          <tr>
            {report.headers.map((h) => (
              <th key={h} className="border-b-2 border-ink p-1">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {report.rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, k) => (
                <td key={k} className="border-b border-line p-1">
                  {report.money.includes(k) ? inr(Number(c)) : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
