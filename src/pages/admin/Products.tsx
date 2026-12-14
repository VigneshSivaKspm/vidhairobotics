import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Copy, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/admin/common'
import { DataTable, FilterSelect, type Column } from '@/components/admin/DataTable'
import { Badge, SmartImage, StatusBadge } from '@/components/ui'
import { useAdminUser } from '@/hooks/useAdminUser'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { productService } from '@/services/productService'
import { confirmAction } from '@/stores/ui'
import type { Product } from '@/types'
import { stockState } from '@/utils/analytics'
import { inr } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

export default function Products() {
  const user = useAdminUser()
  const products = useData('products')
  const categories = useData('categories')
  const brands = useData('brands')
  const navigate = useNavigate()
  const [category, setCategory] = useState('')
  const [stock, setStock] = useState('')
  const [status, setStatus] = useState('')
  useSeo('Products')

  const categoryName = (id: string) => categories.find((c) => c.id === id)?.name ?? '—'
  const rows = products.filter((p) => (!category || p.categoryId === category) && (!stock || stockState(p) === stock) && (!status || (status === 'Active') === p.active))

  async function remove(ids: string[], done?: () => void) {
    const what = ids.length === 1 ? `“${products.find((p) => p.id === ids[0])?.name}”` : `${ids.length} products`
    if (!(await confirmAction({ title: 'Delete product(s)?', message: `${what} will be removed from the store, along with reviews and cart or wishlist entries. Past orders keep their own copy.`, confirmText: 'Delete', danger: true }))) return
    const result = await notifyResult(productService.remove(ids, user.name), 'Deleted')
    if (result.ok) done?.()
  }

  const columns: Column<Product>[] = [
    {
      key: 'name',
      header: 'Product',
      value: (p) => p.name,
      cell: (p) => (
        <div className="flex min-w-60 items-center gap-3">
          <SmartImage src={p.images[0]} alt="" className="size-11 rounded-lg object-cover" />
          <div>
            <Link to={`/admin/products/${p.id}/edit`} className="font-bold hover:text-brand-strong">
              {p.name}
            </Link>
            <div className="mt-0.5 flex gap-1">
              {p.featured && <Badge tone="violet">Featured</Badge>}
              {p.bestSeller && <Badge tone="amber">Best seller</Badge>}
            </div>
          </div>
        </div>
      ),
    },
    { key: 'sku', header: 'SKU', value: (p) => p.sku, cell: (p) => <span className="whitespace-nowrap text-muted">{p.sku}</span> },
    { key: 'category', header: 'Category', value: (p) => categoryName(p.categoryId), cell: (p) => categoryName(p.categoryId) },
    { key: 'brand', header: 'Brand', value: (p) => brands.find((b) => b.id === p.brandId)?.name ?? '', cell: (p) => brands.find((b) => b.id === p.brandId)?.name },
    { key: 'price', header: 'Price', align: 'right', value: (p) => p.price, cell: (p) => <strong>{inr(p.price)}</strong> },
    {
      key: 'stock',
      header: 'Stock',
      align: 'right',
      value: (p) => p.stock,
      cell: (p) => <span className={`font-bold ${p.stock === 0 ? 'text-red-600' : p.stock <= p.lowStockThreshold ? 'text-amber-700' : ''}`}>{p.stock}</span>,
    },
    {
      key: 'active',
      header: 'Status',
      value: (p) => (p.active ? 'Active' : 'Inactive'),
      cell: (p) => (
        <button onClick={() => notifyResult(productService.update([p.id], { active: !p.active }, user.name), p.active ? 'Product deactivated' : 'Product activated')} aria-label={`${p.active ? 'Deactivate' : 'Activate'} ${p.name}`}>
          <StatusBadge status={p.active ? 'Active' : 'Inactive'} />
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (p) => (
        <div className="flex justify-end">
          {p.active && (
            <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" className="icon-btn size-9" aria-label={`View ${p.name} in store`}>
              <ExternalLink size={15} />
            </a>
          )}
          <Link to={`/admin/products/${p.id}/edit`} className="icon-btn size-9" aria-label={`Edit ${p.name}`}>
            <Pencil size={15} />
          </Link>
          <button
            className="icon-btn size-9"
            aria-label={`Duplicate ${p.name}`}
            onClick={async () => {
              const result = await notifyResult(productService.duplicate(p.id, user.name), 'Duplicated as an inactive copy')
              if (result.ok) navigate(`/admin/products/${result.data}/edit`)
            }}
          >
            <Copy size={15} />
          </button>
          <button className="icon-btn size-9 text-red-600" aria-label={`Delete ${p.name}`} onClick={() => remove([p.id])}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} products in the catalogue`}
        actions={
          <Link to="/admin/products/add" className="btn btn-primary">
            <Plus size={16} /> Add product
          </Link>
        }
      />
      <DataTable
        rows={rows}
        columns={columns}
        rowId={(p) => p.id}
        search={(p) => `${p.name} ${p.sku} ${p.tags.join(' ')}`}
        searchPlaceholder="Search by name, SKU or tag"
        exportName="products"
        filters={
          <>
            <FilterSelect label="Category" value={category} onChange={setCategory} options={categories.map((c) => ({ value: c.id, label: c.name }))} />
            <FilterSelect label="Stock" value={stock} onChange={setStock} options={['In stock', 'Low stock', 'Out of stock']} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={['Active', 'Inactive']} />
          </>
        }
        bulk={(ids, clear) => (
          <>
            {(
              [
                ['Activate', { active: true }],
                ['Deactivate', { active: false }],
                ['Mark featured', { featured: true }],
                ['Unfeature', { featured: false }],
              ] as const
            ).map(([label, patch]) => (
              <button
                key={label}
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  const result = await notifyResult(productService.update(ids, patch, user.name), `${ids.length} product(s) updated`)
                  if (result.ok) clear()
                }}
              >
                {label}
              </button>
            ))}
            <button className="btn btn-danger btn-sm" onClick={() => remove(ids, clear)}>
              Delete
            </button>
          </>
        )}
      />
    </>
  )
}
