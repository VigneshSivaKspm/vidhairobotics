/** Categories and brands. */
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/admin/common'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { Fields } from '@/components/forms/Fields'
import { ImageInput } from '@/components/forms/ImageInput'
import { SmartImage, StatusBadge } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { useData } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { categoryService } from '@/services/categoryService'
import { confirmAction } from '@/stores/ui'
import type { Brand, Category } from '@/types'
import { slugify } from '@/utils/format'
import { notifyResult } from '@/utils/toast'

/** Deleting something that products still use asks where to move them first. */
function ReassignDialog({ kind, name, count, options, onConfirm, onClose }: { kind: string; name: string; count: number; options: { id: string; name: string }[]; onConfirm: (to: string) => void; onClose: () => void }) {
  const [to, setTo] = useState('')
  return (
    <Modal
      open
      onClose={onClose}
      title={`Delete ${kind} “${name}”`}
      size="sm"
      footer={
        <>
          <button className="btn btn-outline" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-danger" disabled={!to} onClick={() => onConfirm(to)}>
            Move and delete
          </button>
        </>
      }
    >
      <p className="mb-3 text-sm text-muted">
        {count} product(s) use this {kind}. Choose where they should move.
      </p>
      <label className="label">
        Move products to
        <select className="input mt-1" value={to} onChange={(e) => setTo(e.target.value)}>
          <option value="">Select…</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </label>
    </Modal>
  )
}

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Enter a name'),
  slug: z.string().trim(),
  parentId: z.string(),
  description: z.string().trim().max(300),
  color: z.string(),
  order: z.number({ error: 'Enter a number' }).int().min(0),
  active: z.boolean(),
})

function CategoryForm({ category, onDone }: { category: Category | null; onDone: () => void }) {
  const user = useAdminUser()
  const categories = useData('categories')
  const [image, setImage] = useState(category?.image ? [category.image] : [])
  const form = useForm<z.infer<typeof categorySchema>>({
    resolver: zodResolver(categorySchema),
    defaultValues: category ? { ...category, parentId: category.parentId ?? '' } : { name: '', slug: '', parentId: '', description: '', color: '#16A34A', order: categories.length + 1, active: true },
  })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(categoryService.save({ ...v, slug: v.slug || slugify(v.name), parentId: v.parentId || null, image: image[0] ?? '' }, user.name, category?.id), 'Category saved')
    if (result.ok) onDone()
  })
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Fields
        form={form}
        fields={[
          { name: 'name', label: 'Category name' },
          { name: 'slug', label: 'Category slug', hint: 'Leave blank to generate' },
          { name: 'parentId', label: 'Parent category', type: 'select', options: [{ value: '', label: 'None (top level)' }, ...categories.filter((c) => c.id !== category?.id).map((c) => ({ value: c.id, label: c.name }))] },
          { name: 'order', label: 'Display order', type: 'number' },
          { name: 'color', label: 'Card colour', type: 'color' },
          { name: 'active', label: 'Active', type: 'checkbox' },
          { name: 'description', label: 'Description', type: 'textarea', rows: 3 },
        ]}
      />
      <ImageInput label="Category image" value={image} onChange={setImage} />
      <button className="btn btn-primary w-full">Save category</button>
    </form>
  )
}

export function Categories() {
  const user = useAdminUser()
  const categories = useData('categories')
  const products = useData('products')
  const [editing, setEditing] = useState<Category | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Category | null>(null)
  useSeo('Categories')
  const count = (id: string) => products.filter((p) => p.categoryId === id).length

  async function remove(c: Category) {
    if (count(c.id)) return setDeleting(c)
    if (await confirmAction({ title: 'Delete category?', message: `“${c.name}” will be removed.`, confirmText: 'Delete', danger: true })) await notifyResult(categoryService.remove(c.id, user.name), 'Category deleted')
  }

  const columns: Column<Category>[] = [
    {
      key: 'name',
      header: 'Category',
      value: (c) => c.name,
      cell: (c) => (
        <div className="flex min-w-56 items-center gap-3">
          <SmartImage src={c.image} alt="" className="size-11 rounded-lg bg-mist object-cover" />
          <span>
            <strong className="block">{c.name}</strong>
            <span className="text-xs text-muted">/{c.slug}</span>
          </span>
        </div>
      ),
    },
    { key: 'parent', header: 'Parent', value: (c) => categories.find((p) => p.id === c.parentId)?.name ?? '', cell: (c) => categories.find((p) => p.id === c.parentId)?.name ?? '—' },
    { key: 'order', header: 'Order', align: 'right', value: (c) => c.order, cell: (c) => c.order },
    { key: 'count', header: 'Products', align: 'right', value: (c) => count(c.id), cell: (c) => count(c.id) },
    { key: 'status', header: 'Status', value: (c) => (c.active ? 'Active' : 'Inactive'), cell: (c) => <StatusBadge status={c.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (c) => (
        <div className="flex justify-end">
          <button className="icon-btn size-9" aria-label={`Edit ${c.name}`} onClick={() => setEditing(c)}>
            <Pencil size={15} />
          </button>
          <button className="icon-btn size-9 text-red-600" aria-label={`Delete ${c.name}`} onClick={() => remove(c)}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Categories" description="Changes appear on the storefront immediately." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add category</button>} />
      <DataTable rows={[...categories].sort((a, b) => a.order - b.order)} columns={columns} rowId={(c) => c.id} search={(c) => c.name} exportName="categories" pageSize={15} />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add category' : 'Edit category'}>
        {editing && <CategoryForm category={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
      {deleting && (
        <ReassignDialog
          kind="category"
          name={deleting.name}
          count={count(deleting.id)}
          options={categories.filter((c) => c.id !== deleting.id)}
          onClose={() => setDeleting(null)}
          onConfirm={async (to) => {
            const result = await notifyResult(categoryService.remove(deleting.id, user.name, to), 'Category deleted and products moved')
            if (result.ok) setDeleting(null)
          }}
        />
      )}
    </>
  )
}

const brandSchema = z.object({ name: z.string().trim().min(2, 'Enter a name'), description: z.string().trim().max(300), active: z.boolean() })

function BrandForm({ brand, onDone }: { brand: Brand | null; onDone: () => void }) {
  const user = useAdminUser()
  const [logo, setLogo] = useState(brand?.logo ? [brand.logo] : [])
  const form = useForm<z.infer<typeof brandSchema>>({ resolver: zodResolver(brandSchema), defaultValues: brand ?? { name: '', description: '', active: true } })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(categoryService.saveBrand({ ...v, logo: logo[0] ?? '' }, user.name, brand?.id), 'Brand saved')
    if (result.ok) onDone()
  })
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Fields form={form} columns={1} fields={[{ name: 'name', label: 'Brand name' }, { name: 'description', label: 'Description', type: 'textarea', rows: 3 }, { name: 'active', label: 'Active', type: 'checkbox', hint: 'Inactive brands and their products are hidden' }]} />
      <ImageInput label="Brand logo" value={logo} onChange={setLogo} />
      <button className="btn btn-primary w-full">Save brand</button>
    </form>
  )
}

export function Brands() {
  const user = useAdminUser()
  const brands = useData('brands')
  const products = useData('products')
  const [editing, setEditing] = useState<Brand | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Brand | null>(null)
  useSeo('Brands')
  const count = (id: string) => products.filter((p) => p.brandId === id).length

  async function remove(b: Brand) {
    if (count(b.id)) return setDeleting(b)
    if (await confirmAction({ title: 'Delete brand?', message: `“${b.name}” will be removed.`, confirmText: 'Delete', danger: true })) await notifyResult(categoryService.removeBrand(b.id, user.name), 'Brand deleted')
  }

  const columns: Column<Brand>[] = [
    { key: 'logo', header: 'Logo', cell: (b) => <SmartImage src={b.logo} alt={`${b.name} logo`} className="h-10 w-28 object-contain" /> },
    { key: 'name', header: 'Brand name', value: (b) => b.name, cell: (b) => <strong>{b.name}</strong> },
    { key: 'description', header: 'Description', value: (b) => b.description, cell: (b) => <span className="text-muted">{b.description}</span> },
    { key: 'count', header: 'Products', align: 'right', value: (b) => count(b.id), cell: (b) => count(b.id) },
    { key: 'status', header: 'Status', value: (b) => (b.active ? 'Active' : 'Inactive'), cell: (b) => <StatusBadge status={b.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (b) => (
        <div className="flex justify-end">
          <button className="icon-btn size-9" aria-label={`Edit ${b.name}`} onClick={() => setEditing(b)}>
            <Pencil size={15} />
          </button>
          <button className="icon-btn size-9 text-red-600" aria-label={`Delete ${b.name}`} onClick={() => remove(b)}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Brands" description="Demo brands used by the sample catalogue." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add brand</button>} />
      <DataTable rows={brands} columns={columns} rowId={(b) => b.id} search={(b) => b.name} exportName="brands" />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add brand' : 'Edit brand'} size="sm">
        {editing && <BrandForm brand={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
      {deleting && (
        <ReassignDialog
          kind="brand"
          name={deleting.name}
          count={count(deleting.id)}
          options={brands.filter((b) => b.id !== deleting.id)}
          onClose={() => setDeleting(null)}
          onConfirm={async (to) => {
            const result = await notifyResult(categoryService.removeBrand(deleting.id, user.name, to), 'Brand deleted and products moved')
            if (result.ok) setDeleting(null)
          }}
        />
      )}
    </>
  )
}
