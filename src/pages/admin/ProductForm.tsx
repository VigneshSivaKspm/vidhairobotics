import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, Panel } from '@/components/admin/common'
import { Field, Fields } from '@/components/forms/Fields'
import { ImageInput } from '@/components/forms/ImageInput'
import { CONNECTIVITY_OPTIONS, SENSOR_OPTIONS } from '@/constants'
import { useData, useSettings } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { productService, type ProductInput } from '@/services/productService'
import type { Product } from '@/types'
import { slugify, uid } from '@/utils/format'
import { NotFoundView } from '../NotFound'

const num = (label: string) => z.number({ error: `Enter ${label}` })
const whole = (label: string) => num(label).int('Whole numbers only').min(0, 'Cannot be negative')

const schema = z
  .object({
    name: z.string().trim().min(3, 'Enter a product name'),
    slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens'),
    sku: z.string().trim().min(3, 'Enter a SKU'),
    categoryId: z.string().min(1, 'Select a category'),
    brandId: z.string().min(1, 'Select a brand'),
    productType: z.enum(['Sensor', 'Controller', 'Kit', 'Gateway', 'Robot', 'Accessory']),
    shortDescription: z.string().trim().min(10, 'At least 10 characters').max(220),
    description: z.string().trim().min(20, 'At least 20 characters'),
    originalPrice: num('the original price').positive('Must be above zero'),
    price: num('the selling price').positive('Must be above zero'),
    taxPercent: num('a tax percentage').min(0).max(50, 'Maximum 50%'),
    stock: whole('stock quantity'),
    lowStockThreshold: whole('a threshold'),
    variations: z.array(z.object({ id: z.string(), name: z.string().trim().min(1, 'Name'), sku: z.string().trim().min(1, 'SKU'), priceDelta: num('a number'), stock: whole('stock') })),
    specs: z.array(z.object({ label: z.string().trim().min(1, 'Label'), value: z.string().trim().min(1, 'Value') })),
    highlights: z.string(),
    connectivity: z.array(z.string()).min(1, 'Choose at least one (or “None”)'),
    sensors: z.array(z.string()),
    power: z.string().trim().min(2, 'Describe the power supply'),
    applications: z.string(),
    installation: z.string(),
    packageContents: z.string(),
    warranty: z.string(),
    seoTitle: z.string().max(70, 'Keep under 70 characters'),
    seoDescription: z.string().max(170, 'Keep under 170 characters'),
    tags: z.string(),
    featured: z.boolean(),
    bestSeller: z.boolean(),
    active: z.boolean(),
  })
  .refine((v) => v.originalPrice >= v.price, { path: ['originalPrice'], message: 'Cannot be lower than the selling price' })

type Form = z.infer<typeof schema>

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
const commas = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean)

function Editor({ product }: { product: Product | null }) {
  const user = useAdminUser()
  const categories = useData('categories')
  const brands = useData('brands')
  const { store } = useSettings()
  const navigate = useNavigate()
  const [images, setImages] = useState(product?.images ?? [])
  const [slugTouched, setSlugTouched] = useState(!!product)

  const form = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: product
      ? { ...product, productType: product.productType as Form['productType'], highlights: product.highlights.join('\n'), applications: product.applications.join(', '), packageContents: product.packageContents.join('\n'), tags: product.tags.join(', ') }
      : {
          name: '', slug: '', sku: '', categoryId: '', brandId: '', productType: 'Sensor', shortDescription: '', description: '', taxPercent: store.defaultTaxPercent, stock: 0,
          lowStockThreshold: store.lowStockThreshold, variations: [], specs: [{ label: '', value: '' }], highlights: '', connectivity: [], sensors: [], power: '', applications: '',
          installation: '', packageContents: '', warranty: '', seoTitle: '', seoDescription: '', tags: '', featured: false, bestSeller: false, active: true,
        },
  })
  const variations = useFieldArray({ control: form.control, name: 'variations', keyName: 'rowKey' })
  const specs = useFieldArray({ control: form.control, name: 'specs' })
  const watched = useWatch({ control: form.control, name: 'variations' })
  const totalVariationStock = watched.reduce((s, v) => s + (Number(v.stock) || 0), 0)
  const errors = form.formState.errors

  const submit = form.handleSubmit(
    async (v) => {
      if (!images.length) return void toast.error('Add at least one product image.')
      const input: ProductInput = {
        ...v,
        specs: v.specs,
        highlights: lines(v.highlights),
        applications: commas(v.applications),
        packageContents: lines(v.packageContents),
        tags: commas(v.tags.toLowerCase()),
        images,
      }
      const result = await productService.save(input, user.name, product?.id)
      if (!result.ok) return void toast.error(result.error)
      toast.success(product ? 'Product updated' : 'Product created', { description: v.active ? 'It is live on the store.' : 'It is inactive and hidden from the store.' })
      navigate('/admin/products')
    },
    () => toast.error('Please correct the highlighted fields.'),
  )

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title={product ? 'Edit product' : 'Add product'}
        description={product?.name}
        actions={
          <>
            <Link to="/admin/products" className="btn btn-outline">
              Cancel
            </Link>
            <button className="btn btn-primary" disabled={form.formState.isSubmitting}>
              Save product
            </button>
          </>
        }
      />
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-4">
          <Panel title="Basics">
            <div
              onChange={(e) => {
                const target = e.target as HTMLInputElement
                if (target.name === 'slug') setSlugTouched(true)
                if (target.name === 'name' && !slugTouched) form.setValue('slug', slugify(target.value), { shouldValidate: form.formState.isSubmitted })
              }}
            >
              <Fields
                form={form}
                fields={[
                  { name: 'name', label: 'Product name', wide: true },
                  { name: 'slug', label: 'Slug', hint: 'Used in the product URL' },
                  { name: 'sku', label: 'SKU' },
                  { name: 'categoryId', label: 'Category', type: 'select', options: [{ value: '', label: 'Select category' }, ...categories.map((c) => ({ value: c.id, label: c.name }))] },
                  { name: 'brandId', label: 'Brand', type: 'select', options: [{ value: '', label: 'Select brand' }, ...brands.map((b) => ({ value: b.id, label: b.name }))] },
                  { name: 'productType', label: 'Product type', type: 'select', options: ['Sensor', 'Controller', 'Kit', 'Gateway', 'Robot', 'Accessory'] },
                  { name: 'shortDescription', label: 'Short description', wide: true },
                  { name: 'description', label: 'Detailed description', type: 'textarea', rows: 6 },
                  { name: 'highlights', label: 'Highlights (one per line)', type: 'textarea', rows: 3 },
                ]}
              />
            </div>
          </Panel>

          <Panel
            title="Variations"
            action={
              <button type="button" className="btn btn-outline btn-sm" onClick={() => variations.append({ id: uid('var'), name: '', sku: `${form.getValues('sku')}-${variations.fields.length + 1}`, priceDelta: 0, stock: 0 })}>
                <Plus size={14} /> Add variation
              </button>
            }
          >
            {variations.fields.length === 0 ? (
              <p className="text-sm text-muted">No variations — the product has a single stock quantity.</p>
            ) : (
              <div className="space-y-3">
                {variations.fields.map((field, i) => (
                  <div key={field.rowKey} className="grid grid-cols-2 gap-2 rounded-xl bg-mist p-3 sm:grid-cols-[1fr_1fr_110px_90px_40px]">
                    {(
                      [
                        ['name', 'Name', 'text'],
                        ['sku', 'SKU', 'text'],
                        ['priceDelta', 'Price +/− ₹', 'number'],
                        ['stock', 'Stock', 'number'],
                      ] as const
                    ).map(([key, label, type]) => (
                      <Field key={key} label={label} id={`var-${i}-${key}`} error={errors.variations?.[i]?.[key]?.message}>
                        <input id={`var-${i}-${key}`} className="input" type={type} {...form.register(`variations.${i}.${key}`, type === 'number' ? { valueAsNumber: true } : undefined)} />
                      </Field>
                    ))}
                    <button type="button" className="icon-btn self-end text-red-600" aria-label={`Remove variation ${i + 1}`} onClick={() => variations.remove(i)}>
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel
            title="Technical specifications"
            action={
              <button type="button" className="btn btn-outline btn-sm" onClick={() => specs.append({ label: '', value: '' })}>
                <Plus size={14} /> Add row
              </button>
            }
          >
            <div className="space-y-2">
              {specs.fields.map((field, i) => (
                <div key={field.id} className="grid grid-cols-[1fr_1.4fr_40px] items-start gap-2">
                  {(['label', 'value'] as const).map((key) => (
                    <div key={key}>
                      <input className="input" placeholder={key === 'label' ? 'Specification' : 'Value'} aria-label={`Specification ${i + 1} ${key}`} aria-invalid={!!errors.specs?.[i]?.[key]} {...form.register(`specs.${i}.${key}`)} />
                    </div>
                  ))}
                  <button type="button" className="icon-btn text-red-600" aria-label={`Remove specification ${i + 1}`} onClick={() => specs.remove(i)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Connectivity, power and support">
            <Fields
              form={form}
              fields={[
                { name: 'connectivity', label: 'Connectivity type', type: 'checks', options: CONNECTIVITY_OPTIONS },
                { name: 'sensors', label: 'Supported sensors', type: 'checks', options: SENSOR_OPTIONS },
                { name: 'power', label: 'Power supply', wide: true },
                { name: 'applications', label: 'Supported applications (comma separated)', wide: true },
                { name: 'installation', label: 'Installation information', type: 'textarea', rows: 3 },
                { name: 'packageContents', label: 'Package contents (one per line)', type: 'textarea', rows: 3 },
                { name: 'warranty', label: 'Warranty information (demo)', type: 'textarea', rows: 2 },
              ]}
            />
          </Panel>
        </div>

        <div className="min-w-0 space-y-4">
          <Panel title="Visibility">
            <Fields form={form} columns={1} fields={[{ name: 'active', label: 'Active status', type: 'checkbox', hint: 'Visible on the store' }, { name: 'featured', label: 'Featured product', type: 'checkbox' }, { name: 'bestSeller', label: 'Best seller', type: 'checkbox' }]} />
          </Panel>
          <Panel title="Pricing">
            <Fields form={form} columns={1} fields={[{ name: 'originalPrice', label: 'Original price (₹)', type: 'number' }, { name: 'price', label: 'Selling price (₹)', type: 'number' }, { name: 'taxPercent', label: 'Tax percentage', type: 'number' }]} />
          </Panel>
          <Panel title="Inventory">
            {watched.length > 0 && <p className="mb-3 rounded-lg bg-blue-50 p-2 text-xs text-blue-800">Stock is the sum of variations: {totalVariationStock}</p>}
            <Fields
              form={form}
              columns={1}
              fields={[...(watched.length ? [] : [{ name: 'stock' as const, label: 'Stock quantity', type: 'number' as const }]), { name: 'lowStockThreshold', label: 'Low stock threshold', type: 'number' }]}
            />
          </Panel>
          <Panel title="Product images">
            <ImageInput label="Images (first is the cover)" value={images} onChange={setImages} max={5} />
          </Panel>
          <Panel title="Search engine listing">
            <Fields form={form} columns={1} fields={[{ name: 'seoTitle', label: 'SEO title' }, { name: 'seoDescription', label: 'SEO description', type: 'textarea', rows: 3 }, { name: 'tags', label: 'Product tags (comma separated)' }]} />
          </Panel>
        </div>
      </div>
      <div className="mt-4 flex justify-end">
        <button className="btn btn-primary" disabled={form.formState.isSubmitting}>
          Save product
        </button>
      </div>
    </form>
  )
}

export default function ProductForm() {
  const { id } = useParams()
  const product = useData('products').find((p) => p.id === id) ?? null
  useSeo(id ? 'Edit product' : 'Add product')
  if (id && !product) return <NotFoundView title="Product not found" text="It may have been deleted." home="/admin/dashboard" />
  return <Editor key={id ?? 'new'} product={product} />
}
