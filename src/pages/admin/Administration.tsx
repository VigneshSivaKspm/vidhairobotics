/** Admin users, settings (including demo data management) and the signed-in admin's profile. */
import { useId, useState, type FormEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { Database, Download, Pencil, Plus, RotateCcw, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader, Panel } from '@/components/admin/common'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { Fields, type FieldDef } from '@/components/forms/Fields'
import { ImageInput } from '@/components/forms/ImageInput'
import { Badge, StatusBadge, Tabs } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { INDIAN_STATES, PERMISSIONS, ROLE_PERMISSIONS } from '@/constants'
import { DEFAULT_SETTINGS } from '@/data/mock/content'
import { useData, useSettings } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { useAdminUser } from '@/hooks/useAdminUser'
import { adminService } from '@/services/adminService'
import { contentService } from '@/services/contentService'
import { demoDataService } from '@/services/demoDataService'
import { settingsService } from '@/services/settingsService'
import { confirmAction } from '@/stores/ui'
import type { AdminUser, Permission, Role, Settings as SettingsType } from '@/types'
import { downloadFile } from '@/utils/csv'
import { fmtDate, fmtDateTime } from '@/utils/format'
import { notifyResult } from '@/utils/toast'
import * as rules from '@/utils/schemas'

const ROLES = Object.keys(ROLE_PERMISSIONS) as Role[]

const userSchema = z.object({
  name: rules.name,
  email: rules.email,
  role: z.enum(ROLES as [Role, ...Role[]]),
  permissions: z.array(z.string()).min(1, 'Choose at least one permission'),
  password: z.string().refine((v) => v === '' || v.length >= 6, 'At least 6 characters'),
  active: z.boolean(),
})

function UserForm({ user, onDone }: { user: AdminUser | null; onDone: () => void }) {
  const me = useAdminUser()
  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: user ? { ...user, password: '' } : { name: '', email: '', role: 'Catalogue Manager', permissions: ROLE_PERMISSIONS['Catalogue Manager'], password: '', active: true },
  })
  const submit = form.handleSubmit(async (v) => {
    const result = await notifyResult(adminService.saveUser({ ...v, permissions: v.permissions as Permission[] }, me.id, me.name, user?.id), 'Admin user saved')
    if (result.ok) onDone()
  })
  return (
    <form onSubmit={submit} noValidate>
      {/* Changing the role loads that role's default permissions, which can then be adjusted. */}
      <div
        onChange={(e) => {
          const t = e.target as unknown as HTMLSelectElement
          if (t.name === 'role') form.setValue('permissions', ROLE_PERMISSIONS[t.value as Role])
        }}
      >
        <Fields
          form={form}
          fields={[
            { name: 'name', label: 'Name' },
            { name: 'email', label: 'Email', type: 'email' },
            { name: 'role', label: 'Role', type: 'select', options: ROLES },
            { name: 'password', label: user ? 'New demo password (optional)' : 'Demo password', type: 'password', autoComplete: 'new-password' },
            { name: 'permissions', label: 'Permissions', type: 'checks', options: PERMISSIONS.map((p) => ({ value: p.key, label: p.label })) },
            { name: 'active', label: 'Active', type: 'checkbox' },
          ]}
        />
      </div>
      <button className="btn btn-primary mt-5 w-full">Save user</button>
    </form>
  )
}

export function AdminUsers() {
  const me = useAdminUser()
  const users = useData('adminUsers')
  const [editing, setEditing] = useState<AdminUser | 'new' | null>(null)
  useSeo('Admin users')

  const columns: Column<AdminUser>[] = [
    { key: 'name', header: 'Name', value: (u) => u.name, cell: (u) => <span className="whitespace-nowrap"><strong>{u.name}</strong> {u.id === me.id && <Badge tone="blue">You</Badge>}</span> },
    { key: 'email', header: 'Email', value: (u) => u.email, cell: (u) => u.email },
    { key: 'role', header: 'Role', value: (u) => u.role, cell: (u) => <Badge tone={u.role === 'Super Admin' ? 'violet' : 'slate'}>{u.role}</Badge> },
    { key: 'permissions', header: 'Permissions', value: (u) => u.permissions.length, cell: (u) => `${u.permissions.length} of ${PERMISSIONS.length}` },
    { key: 'login', header: 'Last login', value: (u) => u.lastLogin ?? '', cell: (u) => (u.lastLogin ? fmtDateTime(u.lastLogin) : 'Never') },
    { key: 'status', header: 'Status', value: (u) => (u.active ? 'Active' : 'Inactive'), cell: (u) => <StatusBadge status={u.active ? 'Active' : 'Inactive'} /> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      cell: (u) => (
        <div className="flex justify-end gap-1">
          <button className="btn btn-ghost btn-sm" disabled={u.id === me.id} onClick={() => notifyResult(adminService.setActive(u.id, !u.active, me.id, me.name), u.active ? 'User deactivated' : 'User activated')}>
            {u.active ? 'Deactivate' : 'Activate'}
          </button>
          <button className="icon-btn size-9" aria-label={`Edit ${u.name}`} onClick={() => setEditing(u)}>
            <Pencil size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Admin Users" description="Demo accounts and simulated permissions." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus size={16} /> Add admin user</button>} />
      <p className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
        These controls only hide screens in the browser. They are <strong>not security</strong>. Production access control must be enforced with Firebase Authentication, custom claims and security rules.
      </p>
      <DataTable rows={users} columns={columns} rowId={(u) => u.id} search={(u) => `${u.name} ${u.email} ${u.role}`} />
      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add admin user' : 'Edit admin user'} size="lg">
        {editing && <UserForm user={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  )
}

/* ---------- settings ---------- */
type SectionName = 'general' | 'store' | 'shipping' | 'payment' | 'notifications' | 'appearance'
const money = z.number({ error: 'Enter a number' }).min(0, 'Cannot be negative')
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Use a hex colour')

const schemas = {
  general: z.object({ businessName: z.string().trim().min(2, 'Required'), logo: z.string(), tagline: z.string().trim(), email: rules.email, phone: z.string().trim().min(5), website: z.string().trim(), address: z.string().trim() }),
  store: z.object({ currency: z.literal('INR'), taxEnabled: z.boolean(), taxInclusive: z.boolean(), defaultTaxPercent: money.max(50), lowStockThreshold: money.int(), orderPrefix: z.string().regex(/^[A-Z]{2,6}$/, '2–6 capital letters'), invoicePrefix: z.string().regex(/^[A-Z]{2,6}$/, '2–6 capital letters') }),
  shipping: z.object({ standardFee: money, expressFee: money, freeThreshold: money, expressEnabled: z.boolean(), regions: z.array(z.string()) }),
  payment: z.object({ codEnabled: z.boolean(), onlineEnabled: z.boolean(), upi: z.boolean(), card: z.boolean(), netbanking: z.boolean() }),
  notifications: z.object({ newOrder: z.boolean(), lowStock: z.boolean(), enquiry: z.boolean(), returns: z.boolean() }),
  appearance: z.object({ primary: hex, forest: hex, lime: hex, tech: hex, accent: hex }),
}

const sectionFields: { [K in SectionName]: FieldDef<SettingsType[K]>[] } = {
  general: [
    { name: 'businessName', label: 'Business name' }, { name: 'tagline', label: 'Tagline' }, { name: 'email', label: 'Business email', type: 'email' },
    { name: 'phone', label: 'Contact number' }, { name: 'website', label: 'Website URL', wide: true }, { name: 'address', label: 'Business address', type: 'textarea', rows: 2 },
  ],
  store: [
    { name: 'currency', label: 'Currency', type: 'select', options: ['INR'] }, { name: 'lowStockThreshold', label: 'Low stock threshold', type: 'number' },
    { name: 'orderPrefix', label: 'Order prefix' }, { name: 'invoicePrefix', label: 'Invoice prefix' },
    { name: 'taxEnabled', label: 'Apply tax', type: 'checkbox' }, { name: 'taxInclusive', label: 'Prices already include tax', type: 'checkbox' },
    { name: 'defaultTaxPercent', label: 'Default tax % for new products', type: 'number' },
  ],
  shipping: [
    { name: 'standardFee', label: 'Standard shipping fee (₹)', type: 'number' }, { name: 'expressFee', label: 'Express shipping fee (₹)', type: 'number' },
    { name: 'freeThreshold', label: 'Free shipping threshold (₹)', type: 'number', hint: '0 disables free shipping by value' }, { name: 'expressEnabled', label: 'Offer express delivery', type: 'checkbox' },
    { name: 'regions', label: 'Supported delivery regions (none selected = all of India)', type: 'checks', options: INDIAN_STATES },
  ],
  payment: [
    { name: 'codEnabled', label: 'Enable Cash on Delivery', type: 'checkbox' }, { name: 'onlineEnabled', label: 'Enable mock online payment', type: 'checkbox' },
    { name: 'upi', label: 'UPI (simulated)', type: 'checkbox' }, { name: 'card', label: 'Credit / Debit Card (simulated)', type: 'checkbox' }, { name: 'netbanking', label: 'Net Banking (simulated)', type: 'checkbox' },
  ],
  notifications: [
    { name: 'newOrder', label: 'New order notifications', type: 'checkbox' }, { name: 'lowStock', label: 'Low stock alerts', type: 'checkbox' },
    { name: 'enquiry', label: 'Customer enquiry alerts', type: 'checkbox' }, { name: 'returns', label: 'Return request alerts', type: 'checkbox' },
  ],
  appearance: [
    { name: 'primary', label: 'Primary green', type: 'color' }, { name: 'forest', label: 'Deep forest green', type: 'color' }, { name: 'lime', label: 'Lime green', type: 'color' },
    { name: 'tech', label: 'Technology blue', type: 'color' }, { name: 'accent', label: 'Accent orange', type: 'color' },
  ],
}

function SectionForm({ section }: { section: SectionName }) {
  const user = useAdminUser()
  const settings = useSettings()
  const [logo, setLogo] = useState(settings.general.logo ? [settings.general.logo] : [])
  const form = useForm<Record<string, unknown>>({ resolver: zodResolver(schemas[section]) as never, defaultValues: settings[section] as unknown as Record<string, unknown> })
  const values = useWatch({ control: form.control })
  const hasLogo = section === 'general' || section === 'appearance'

  const submit = form.handleSubmit(async (v) => {
    const patch = { [section]: v } as Partial<SettingsType>
    if (hasLogo) patch.general = { ...settings.general, ...(section === 'general' ? (v as SettingsType['general']) : {}), logo: logo[0] ?? '' }
    await notifyResult(settingsService.save(patch, user.name), 'Settings saved and applied')
  })

  return (
    <form onSubmit={submit} noValidate className="card max-w-3xl p-5">
      <Fields form={form} fields={sectionFields[section] as unknown as FieldDef<Record<string, unknown>>[]} />
      {hasLogo && (
        <div className="mt-5">
          <ImageInput label="Logo (leave empty to use the built-in wordmark)" value={logo} onChange={setLogo} />
        </div>
      )}
      {section === 'appearance' && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {Object.entries(values).map(([k, v]) => (
            <span key={k} className="size-10 rounded-xl border border-line" style={{ background: String(v) }} title={k} />
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => form.reset(DEFAULT_SETTINGS.appearance as unknown as Record<string, unknown>)}>
            Load original colours
          </button>
        </div>
      )}
      <button className="btn btn-primary mt-6">Save changes</button>
    </form>
  )
}

function HomepageVisibility() {
  const user = useAdminUser()
  const sections = useData('home').sections
  return (
    <Panel title="Homepage section visibility" className="mt-4 max-w-3xl">
      <div className="grid gap-2 sm:grid-cols-2">
        {[...sections]
          .sort((a, b) => a.order - b.order)
          .map((s) => (
            <label key={s.id} className="flex min-h-10 items-center gap-2.5 text-sm font-medium capitalize">
              <input type="checkbox" checked={s.visible} onChange={(e) => notifyResult(contentService.saveHome({ sections: sections.map((x) => (x.id === s.id ? { ...x, visible: e.target.checked } : x)) }, user.name), 'Homepage updated')} />
              {s.id.replace(/([A-Z])/g, ' $1')}
            </label>
          ))}
      </div>
    </Panel>
  )
}

function DemoData() {
  const fileId = useId()

  async function importFile(file: File | undefined) {
    if (!file) return
    if (file.size > 8 * 1024 * 1024) return void toast.error('That file is too large to be a demo export.')
    const text = await file.text()
    if (!(await confirmAction({ title: 'Replace the database?', message: `Everything currently stored will be replaced by the contents of ${file.name}, after validation.`, confirmText: 'Import', danger: true }))) return
    await notifyResult(demoDataService.importJson(text), 'Database imported')
  }

  const actions = [
    {
      title: 'Reset Demo Database',
      text: 'Clears orders, payments, returns, reviews, tickets, enquiries, carts and stock history. Keeps products, customers, content and settings.',
      icon: Trash2,
      run: async () => {
        if (await confirmAction({ title: 'Reset the demo database?', message: 'All transactional demo data will be permanently removed.', confirmText: 'Reset', danger: true })) await notifyResult(demoDataService.clearTransactions(), 'Demo database reset')
      },
      label: 'Reset',
    },
    {
      title: 'Restore Original Sample Data',
      text: 'Replaces everything with a fresh copy of the sample catalogue, customers, orders and content. Customer sessions are signed out.',
      icon: RotateCcw,
      run: async () => {
        if (await confirmAction({ title: 'Restore sample data?', message: 'All your changes will be lost.', confirmText: 'Restore', danger: true })) await notifyResult(demoDataService.restoreSample(), 'Sample data restored')
      },
      label: 'Restore',
    },
  ]

  return (
    <div className="grid max-w-4xl gap-4 md:grid-cols-2">
      <Panel title="Export database">
        <p className="mb-3 text-sm text-muted">Download every demo record as a JSON file.</p>
        <button className="btn btn-outline" onClick={() => { downloadFile(`vidhai-demo-db-${new Date().toISOString().slice(0, 10)}.json`, demoDataService.exportJson(), 'application/json'); toast.success('Database exported') }}>
          <Download size={15} /> Export JSON
        </button>
      </Panel>
      <Panel title="Import database">
        <p className="mb-3 text-sm text-muted">Load a compatible export. The file is validated before anything is replaced.</p>
        <label htmlFor={fileId} className="btn btn-outline cursor-pointer">
          <Upload size={15} /> Import JSON
        </label>
        <input id={fileId} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = '' }} />
      </Panel>
      {actions.map(({ title, text, icon: Icon, run, label }) => (
        <Panel key={title} title={title}>
          <p className="mb-3 text-sm text-muted">{text}</p>
          <button className="btn btn-outline text-red-600" onClick={run}>
            <Icon size={15} /> {label}
          </button>
        </Panel>
      ))}
      <p className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 md:col-span-2">
        <Database size={18} className="mt-0.5 shrink-0" /> Demo mode: all records live in this browser’s localStorage. Other browsers and devices have their own separate copy.
      </p>
    </div>
  )
}

const TABS = [
  { value: 'general', label: 'General' },
  { value: 'store', label: 'Store' },
  { value: 'shipping', label: 'Shipping' },
  { value: 'payment', label: 'Payment' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'appearance', label: 'Appearance' },
  { value: 'demo', label: 'Demo Data Management' },
] as const

export function Settings() {
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('general')
  // A restore or import swaps the whole database, so forms are remounted from the new values.
  const settings = useSettings()
  useSeo('Settings')
  return (
    <>
      <PageHeader title="Settings" description="Saved values change the customer website straight away." />
      <div className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={TABS} />
      </div>
      {tab === 'demo' ? <DemoData /> : <SectionForm key={`${tab}-${JSON.stringify(settings[tab])}`} section={tab} />}
      {tab === 'appearance' && <HomepageVisibility />}
    </>
  )
}

/* ---------- profile ---------- */
export function Profile() {
  const me = useAdminUser()
  const [name, setName] = useState(me.name)
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  useSeo('My profile')

  async function saveName(e: FormEvent) {
    e.preventDefault()
    await notifyResult(adminService.updateProfile(me.id, name), 'Profile updated')
  }
  async function savePassword(e: FormEvent) {
    e.preventDefault()
    if (next.length < 6) return void toast.error('New password must be at least 6 characters.')
    const result = await notifyResult(adminService.updateProfile(me.id, me.name, { current, next }), 'Demo password changed')
    if (result.ok) {
      setCurrent('')
      setNext('')
    }
  }

  return (
    <>
      <PageHeader title="My Profile" description={`${me.role} · created ${fmtDate(me.createdAt)}`} />
      <div className="grid max-w-4xl gap-4 md:grid-cols-2">
        <Panel title="Details">
          <form onSubmit={saveName} className="space-y-3">
            <label className="label">
              Name
              <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="label">
              Email
              <input className="input mt-1" value={me.email} disabled />
            </label>
            <button className="btn btn-primary">Save</button>
          </form>
        </Panel>
        <Panel title="Change demo password">
          <form onSubmit={savePassword} className="space-y-3">
            <label className="label">
              Current password
              <input className="input mt-1" type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
            </label>
            <label className="label">
              New password
              <input className="input mt-1" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
            </label>
            <button className="btn btn-outline">Change password</button>
          </form>
        </Panel>
        <Panel title="My permissions (simulated)" className="md:col-span-2">
          <div className="flex flex-wrap gap-2">
            {PERMISSIONS.map((p) => (
              <Badge key={p.key} tone={me.permissions.includes(p.key) ? 'green' : 'slate'}>
                {me.permissions.includes(p.key) ? '✓' : '—'} {p.label}
              </Badge>
            ))}
          </div>
        </Panel>
      </div>
    </>
  )
}
