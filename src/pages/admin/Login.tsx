import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { BarChart3, Boxes, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/common/Logo'
import { Fields } from '@/components/forms/Fields'
import { DemoTag } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { DEMO_ADMIN } from '@/constants'
import { useAdmin } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { authService } from '@/services/authService'
import * as rules from '@/utils/schemas'

const schema = z.object({ email: rules.email, password: z.string().min(1, 'Enter your password'), remember: z.boolean() })

export default function AdminLogin() {
  const admin = useAdmin()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from
  const to = from?.startsWith('/admin/') && from !== '/admin/login' ? from : '/admin/dashboard'
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { email: '', password: '', remember: false } })
  const [error, setError] = useState('')
  const [forgot, setForgot] = useState(false)
  useSeo('Admin login')

  if (admin) return <Navigate to={to} replace />

  const submit = form.handleSubmit(async (v) => {
    const result = await authService.loginAdmin(v.email, v.password, v.remember)
    if (!result.ok) return setError(result.error)
    toast.success('Signed in to admin panel')
    navigate(to, { replace: true })
  })

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-mint via-white to-blue-50 p-12 lg:flex">
        <Logo />
        <div>
          <h2 className="max-w-md text-4xl leading-tight font-extrabold">
            Run the whole store from <span className="text-brand-strong">one dashboard.</span>
          </h2>
          <ul className="mt-6 space-y-3 text-sm font-semibold">
            {([[Boxes, 'Catalogue and inventory'], [BarChart3, 'Orders, payments and reports'], [ShieldCheck, 'Simulated role-based access']] as const).map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-white text-brand-strong shadow-soft">
                  <Icon size={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <img src="/images/products/agricultural-iot-starter-kit-cut.svg" alt="" className="absolute -right-10 -bottom-10 w-96 opacity-90" />
        <p className="text-xs text-muted">Vidhai Robotics · Demonstration admin</p>
      </div>

      <main className="flex items-center justify-center p-5">
        <div className="w-full max-w-sm">
          <div className="mb-6 lg:hidden">
            <Logo />
          </div>
          <DemoTag>Simulated authentication</DemoTag>
          <h1 className="mt-4 text-2xl font-extrabold">Admin sign in</h1>
          <p className="mt-1 mb-6 text-sm text-muted">Customer accounts do not have access here.</p>
          <form onSubmit={submit} noValidate className="space-y-4">
            {error && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
                {error}
              </p>
            )}
            <Fields form={form} columns={1} fields={[{ name: 'email', label: 'Email', type: 'email', autoComplete: 'username' }, { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' }]} />
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2">
                <input type="checkbox" {...form.register('remember')} /> Remember me
              </label>
              <button type="button" className="link" onClick={() => setForgot(true)}>
                Forgot password?
              </button>
            </div>
            <button className="btn btn-primary w-full" disabled={form.formState.isSubmitting}>
              Sign in
            </button>
          </form>
          <div className="mt-5 rounded-xl border border-dashed border-brand bg-mint p-3 text-sm">
            <p className="font-bold">Demo Super Admin</p>
            <p className="text-muted">
              {DEMO_ADMIN.email} · {DEMO_ADMIN.password}
            </p>
            <button type="button" className="link mt-1 text-xs" onClick={() => { form.setValue('email', DEMO_ADMIN.email); form.setValue('password', DEMO_ADMIN.password); form.clearErrors() }}>
              Fill these in
            </button>
          </div>
          <Link to="/" className="link mt-5 block text-center text-sm">
            ← Back to the store
          </Link>
        </div>
      </main>

      <Modal open={forgot} onClose={() => setForgot(false)} title="Password help (demo)" size="sm">
        <p className="text-sm text-muted">No email is sent in this demo. Use the demo credentials shown on the sign-in page, or ask a Super Admin to set a new demo password under Admin Users. If everything is lost, clearing this site’s browser storage restores the sample data.</p>
      </Modal>
    </div>
  )
}
