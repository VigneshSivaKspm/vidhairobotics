import { useState, type FormEvent } from 'react'
import { AlertTriangle, Boxes, IndianRupee, PackageCheck, PackageX, SlidersHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, StatCard } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { Badge, SmartImage, StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { inventoryService, type AdjustInput } from '@/services/inventoryService'
import type { InventoryTransaction, Product } from '@/types'
import { stockState } from '@/utils/analytics'
import { fmtDateTime, inr, uid } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

interface StockRow {
  id: string
  product: Product
  variationId: string | null
  variation: string
  sku: string
  stock: number
}

const TYPE_LABEL: Record<InventoryTransaction['type'], string> = {
  opening: 'Opening', 'stock-in': 'Stock in', 'stock-out': 'Stock out', adjustment: 'Adjustment', sale: 'Sale', 'cancel-restock': 'Cancellation restock', 'return-restock': 'Return restock',
}

function AdjustForm({ row, onDone }: { row: StockRow; onDone: () => void }) {
  const user = useAdminUser()
  // One id per open form: a double submit is rejected by the service.
  const [requestId] = useState(() => uid('adj'))
  const [mode, setMode] = useState<AdjustInput['mode']>('stock-in')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const n = Number(quantity)
  const after = quantity === '' ? row.stock : mode === 'adjustment' ? n : mode === 'stock-in' ? row.stock + n : row.stock - n

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (quantity === '') return void toast.error('Enter a quantity.')
    if (!note.trim()) return void toast.error('Add a short reason for the history.')
    setBusy(true)
    const result = await notifyResult(inventoryService.adjust({ requestId, productId: row.product.id, variationId: row.variationId, mode, quantity: n, note: note.trim(), actor: user.name }), 'Stock updated')
    setBusy(false)
    if (result.ok) onDone()
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <p className="rounded-xl bg-mist p-3 text-sm">
        <strong>{row.product.name}</strong> {row.variation && `· ${row.variation}`}
        <span className="block text-muted">Current stock: {row.stock}</span>
      </p>
      <label className="label">
        Movement
        <select className="input mt-1" value={mode} onChange={(e) => setMode(e.target.value as AdjustInput['mode'])}>
          <option value="stock-in">Stock In (add units)</option>
          <option value="stock-out">Stock Out (remove units)</option>
          <option value="adjustment">Adjustment (set counted quantity)</option>
        </select>
      </label>
      <label className="label">
        {mode === 'adjustment' ? 'Counted quantity' : 'Units'}
        <input className="input mt-1" type="number" min="0" step="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
      </label>
      <label className="label">
        Reason
        <input className="input mt-1" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. New shipment received" maxLength={120} />
      </label>
      <p className={`text-sm font-semibold ${after < 0 ? 'text-red-600' : ''}`}>
        New stock level: {after} {after < 0 && '— cannot be negative'}
      </p>
      <button className="btn btn-primary w-full" disabled={busy || after < 0}>
        Apply
      </button>
    </form>
  )
}

export default function Inventory() {
  const products = useData('products')
  const history = useData('inventory')
  const [tab, setTab] = useState<'levels' | 'history' | 'report'>('levels')
  const [state, setState] = useState('')
  const [type, setType] = useState('')
  const [adjusting, setAdjusting] = useState<StockRow | null>(null)
  useSeo('Inventory')

  const rows: StockRow[] = products.flatMap((p): StockRow[] =>
    p.variations.length
      ? p.variations.map((v) => ({ id: v.id, product: p, variationId: v.id, variation: v.name, sku: v.sku, stock: v.stock }))
      : [{ id: p.id, product: p, variationId: null, variation: '', sku: p.sku, stock: p.stock }],
  )
  const nameOf = (t: InventoryTransaction) => {
    const p = products.find((x) => x.id === t.productId)
    const v = p?.variations.find((x) => x.id === t.variationId)
    return p ? `${p.name}${v ? ` (${v.name})` : ''}` : 'Deleted product'
  }

  const levels: Column<StockRow>[] = [
    {
      key: 'name',
      header: 'Product',
      value: (r) => r.product.name,
      cell: (r) => (
        <div className="flex min-w-56 items-center gap-3">
          <SmartImage src={r.product.images[0]} alt="" className="size-10 rounded-lg object-cover" />
          <strong>{r.product.name}</strong>
        </div>
      ),
    },
    { key: 'variation', header: 'Variation', value: (r) => r.variation, cell: (r) => r.variation || '—' },
    { key: 'sku', header: 'SKU', value: (r) => r.sku, cell: (r) => <span className="whitespace-nowrap text-muted">{r.sku}</span> },
    { key: 'stock', header: 'Available', align: 'right', value: (r) => r.stock, cell: (r) => <strong>{r.stock}</strong> },
    { key: 'total', header: 'Product total', align: 'right', value: (r) => r.product.stock, cell: (r) => r.product.stock },
    { key: 'threshold', header: 'Alert at', align: 'right', value: (r) => r.product.lowStockThreshold, cell: (r) => r.product.lowStockThreshold },
    {
      key: 'state',
      header: 'Product state',
      value: (r) => stockState(r.product),
      cell: (r) => <Badge tone={r.product.stock === 0 ? 'red' : r.product.stock <= r.product.lowStockThreshold ? 'amber' : 'green'}>{stockState(r.product)}</Badge>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (r) => (
        <button className="btn btn-outline btn-sm" onClick={() => setAdjusting(r)} aria-label={`Adjust stock for ${r.product.name} ${r.variation}`}>
          <SlidersHorizontal size={13} /> Adjust
        </button>
      ),
    },
  ]

  const movements: Column<InventoryTransaction>[] = [
    { key: 'date', header: 'Date', value: (t) => t.createdAt, cell: (t) => <span className="whitespace-nowrap">{fmtDateTime(t.createdAt)}</span> },
    { key: 'product', header: 'Product', value: nameOf, cell: (t) => <span className="block min-w-48 font-semibold">{nameOf(t)}</span> },
    { key: 'type', header: 'Movement', value: (t) => TYPE_LABEL[t.type], cell: (t) => <StatusBadge status={TYPE_LABEL[t.type]} /> },
    { key: 'qty', header: 'Change', align: 'right', value: (t) => t.quantity, cell: (t) => <strong className={t.quantity < 0 ? 'text-red-600' : 'text-brand-strong'}>{t.quantity > 0 ? `+${t.quantity}` : t.quantity}</strong> },
    { key: 'balance', header: 'Balance', align: 'right', value: (t) => t.balanceAfter, cell: (t) => t.balanceAfter },
    { key: 'ref', header: 'Reference', value: (t) => `${t.reference} ${t.note}`.trim(), cell: (t) => <span className="text-muted">{[t.reference, t.note].filter(Boolean).join(' · ')}</span> },
    { key: 'actor', header: 'By', value: (t) => t.actor, cell: (t) => t.actor },
  ]

  interface Summary { id: string; name: string; units: number; value: number; received: number; sold: number; restocked: number }
  const report: Summary[] = products.map((p) => {
    const moves = history.filter((t) => t.productId === p.id)
    const sum = (...types: InventoryTransaction['type'][]) => moves.filter((t) => types.includes(t.type)).reduce((s, t) => s + Math.abs(t.quantity), 0)
    return { id: p.id, name: p.name, units: p.stock, value: p.stock * p.price, received: sum('stock-in'), sold: sum('sale'), restocked: sum('cancel-restock', 'return-restock') }
  })
  const reportColumns: Column<Summary>[] = [
    { key: 'name', header: 'Product', value: (r) => r.name, cell: (r) => <strong className="block min-w-48">{r.name}</strong> },
    { key: 'units', header: 'In stock', align: 'right', value: (r) => r.units, cell: (r) => r.units },
    { key: 'sold', header: 'Units sold', align: 'right', value: (r) => r.sold, cell: (r) => r.sold },
    { key: 'received', header: 'Stock in', align: 'right', value: (r) => r.received, cell: (r) => r.received },
    { key: 'restocked', header: 'Restocked', align: 'right', value: (r) => r.restocked, cell: (r) => r.restocked },
    { key: 'value', header: 'Retail value', align: 'right', value: (r) => r.value, cell: (r) => inr(r.value) },
  ]

  return (
    <>
      <PageHeader title="Inventory" description="Stock changes from orders, cancellations, returns and manual adjustments." />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Total Stock (units)" value={products.reduce((s, p) => s + p.stock, 0)} icon={Boxes} tone="blue" />
        <StatCard label="Available Products" value={products.filter((p) => p.stock > 0).length} icon={PackageCheck} />
        <StatCard label="Low Stock" value={products.filter((p) => stockState(p) === 'Low stock').length} icon={AlertTriangle} tone="amber" />
        <StatCard label="Out of Stock" value={products.filter((p) => p.stock === 0).length} icon={PackageX} tone="red" />
        <StatCard label="Retail Value" value={inr(report.reduce((s, r) => s + r.value, 0))} icon={IndianRupee} tone="violet" />
      </div>
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={[{ value: 'levels', label: 'Stock levels' }, { value: 'history', label: 'Movement history' }, { value: 'report', label: 'Inventory report' }]} />
      </div>
      {tab === 'levels' && (
        <DataTable
          key="levels"
          rows={rows.filter((r) => !state || stockState(r.product) === state)}
          columns={levels}
          rowId={(r) => r.id}
          search={(r) => `${r.product.name} ${r.sku}`}
          exportName="stock-levels"
          pageSize={12}
          filters={<FilterSelect label="State" value={state} onChange={setState} options={['In stock', 'Low stock', 'Out of stock']} />}
        />
      )}
      {tab === 'history' && (
        <DataTable
          key="history"
          rows={history.filter((t) => !type || t.type === type)}
          columns={movements}
          rowId={(t) => t.id}
          search={(t) => `${nameOf(t)} ${t.reference} ${t.note}`}
          exportName="stock-movements"
          pageSize={15}
          filters={<FilterSelect label="Movement" value={type} onChange={setType} options={Object.entries(TYPE_LABEL).map(([value, label]) => ({ value, label }))} />}
        />
      )}
      {tab === 'report' && <DataTable key="report" rows={report} columns={reportColumns} rowId={(r) => r.id} search={(r) => r.name} exportName="inventory-report" pageSize={12} />}
      <Modal open={!!adjusting} onClose={() => setAdjusting(null)} title="Stock adjustment" size="sm">
        {adjusting && <AdjustForm row={adjusting} onDone={() => setAdjusting(null)} />}
      </Modal>
    </>
  )
}
