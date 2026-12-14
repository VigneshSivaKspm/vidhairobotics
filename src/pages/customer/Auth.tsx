import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { toast } from 'sonner'
import { Fields } from '@/components/forms/Fields'
import { DemoTag } from '@/components/ui'
import { DEMO_CUSTOMER } from '@/constants'
import { useCustomer } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { authService } from '@/services/authService'
import * as rules from '@/utils/schemas'

function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="container-x py-8 sm:py-12">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-[2rem] border border-line shadow-soft md:grid-cols-2">
        <div className="relative hidden md:block">
          <img src="/images/photos/fields-hero.jpg" alt="" className="absolute inset-0 size-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest/90 via-forest/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-8 text-white">
            <p className="font-display text-2xl font-extrabold">Smarter farming starts with your account.</p>
            <p className="mt-2 text-sm text-white/80">Track orders, save addresses and get support.</p>
          </div>
        </div>
        <div className="p-6 sm:p-9">
          <DemoTag>Demo authentication — not secure</DemoTag>
          <h1 className="mt-4 text-2xl font-extrabold">{title}</h1>
          <p className="mt-1 mb-6 text-sm text-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  )
}

/** Only same-site paths may be used as a post-login destination. */
function useDestination() {
  const state = useLocation().state as { from?: string } | null
  return state?.from?.startsWith('/') && !state.from.startsWith('//') ? state.from : '/account'
}

const loginSchema = z.object({ email: rules.email, password: z.string().min(1, 'Enter your password'), remember: z.boolean() })

export function Login() {
  const customer = useCustomer()
  const navigate = useNavigate()
  const to = useDestination()
  const state = useLocation().state
  const form = useForm<z.infer<typeof loginSchema>>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '', remember: true } })
  const [error, setError] = useState('')
  useSeo('Log in')
  if (customer) return <Navigate to={to} replace />

  const submit = form.handleSubmit(async (v) => {
    const result = await authService.loginCustomer(v.email, v.password, v.remember)
    if (!result.ok) return setError(result.error)
    toast.success('Welcome back')
    navigate(to, { replace: true })
  })

  return (
    <AuthShell title="Log in" subtitle="Welcome back to Vidhai Robotics.">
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
          <Link to="/forgot-password" className="link">
            Forgot password?
          </Link>
        </div>
        <button className="btn btn-primary w-full" disabled={form.formState.isSubmitting}>
          Log in
        </button>
      </form>
      <div className="mt-5 rounded-xl border border-dashed border-brand bg-mint p-3 text-sm">
        <p className="font-bold">Demo customer account</p>
        <p className="text-muted">
          {DEMO_CUSTOMER.email} · {DEMO_CUSTOMER.password}
        </p>
        <button
          type="button"
          className="link mt-1 text-xs"
          onClick={() => {
            form.setValue('email', DEMO_CUSTOMER.email)
            form.setValue('password', DEMO_CUSTOMER.password)
            form.clearErrors()
          }}
        >
          Fill these in
        </button>
      </div>
      <p className="mt-5 text-center text-sm text-muted">
        New here?{' '}
        <Link to="/register" state={state} className="link">
          Create an account
        </Link>
      </p>
    </AuthShell>
  )
}

const registerSchema = z
  .object({ name: rules.name, email: rules.email, phone: rules.phone, password: rules.password, confirm: z.string(), accept: z.boolean().refine((v) => v, 'Please accept the terms') })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export function Register() {
  const customer = useCustomer()
  const navigate = useNavigate()
  const to = useDestination()
  const form = useForm<z.infer<typeof registerSchema>>({ resolver: zodResolver(registerSchema), defaultValues: { name: '', email: '', phone: '', password: '', confirm: '', accept: false } })
  const [error, setError] = useState('')
  useSeo('Create account')
  if (customer) return <Navigate to={to} replace />

  const submit = form.handleSubmit(async (v) => {
    const result = await authService.registerCustomer(v)
    if (!result.ok) return setError(result.error)
    toast.success('Account created')
    navigate(to, { replace: true })
  })

  return (
    <AuthShell title="Create your account" subtitle="Use made-up details — never a password you use elsewhere.">
      <form onSubmit={submit} noValidate className="space-y-4">
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <Fields
          form={form}
          fields={[
            { name: 'name', label: 'Full name', wide: true, autoComplete: 'name' },
            { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
            { name: 'phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
            { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
            { name: 'confirm', label: 'Confirm password', type: 'password', autoComplete: 'new-password' },
          ]}
        />
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5" {...form.register('accept')} />
          <span>
            I accept the{' '}
            <Link to="/terms-and-conditions" className="link">
              terms
            </Link>{' '}
            and{' '}
            <Link to="/privacy-policy" className="link">
              privacy policy
            </Link>
            .
          </span>
        </label>
        {form.formState.errors.accept && <p className="text-xs font-medium text-red-600">{form.formState.errors.accept.message}</p>}
        <button className="btn btn-primary w-full" disabled={form.formState.isSubmitting}>
          Create account
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-muted">
        Already registered?{' '}
        <Link to="/login" className="link">
          Log in
        </Link>
      </p>
    </AuthShell>
  )
}

const resetSchema = z
  .object({ email: rules.email, code: z.string(), password: rules.password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], message: 'Passwords do not match' })

export function ForgotPassword() {
  const navigate = useNavigate()
  const form = useForm<z.infer<typeof resetSchema>>({ resolver: zodResolver(resetSchema), defaultValues: { email: '', code: '', password: '', confirm: '' } })
  const [sent, setSent] = useState('')
  const [error, setError] = useState('')
  useSeo('Reset password')

  async function sendCode() {
    if (!(await form.trigger('email'))) return
    setSent(String(100000 + Math.floor(Math.random() * 900000)))
  }
  const submit = form.handleSubmit(async (v) => {
    if (v.code.trim() !== sent) return setError('That code does not match the demo code shown above.')
    const result = await authService.resetPassword(v.email, v.password)
    if (!result.ok) return setError(result.error)
    toast.success('Password updated. Please log in.')
    navigate('/login')
  })

  return (
    <AuthShell title="Reset password" subtitle="Demo flow: no email is actually sent.">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          setError('')
          void (sent ? submit() : sendCode())
        }}
        noValidate
        className="space-y-4"
      >
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <Fields form={form} columns={1} fields={[{ name: 'email', label: 'Account email', type: 'email' }]} />
        {sent && (
          <>
            <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-900">
              Simulated email: your reset code is <strong>{sent}</strong>
            </p>
            <Fields form={form} columns={1} fields={[{ name: 'code', label: 'Reset code' }, { name: 'password', label: 'New password', type: 'password' }, { name: 'confirm', label: 'Confirm new password', type: 'password' }]} />
          </>
        )}
        <button className="btn btn-primary w-full">{sent ? 'Update password' : 'Send reset code'}</button>
      </form>
      <p className="mt-5 text-center text-sm">
        <Link to="/login" className="link">
          Back to log in
        </Link>
      </p>
    </AuthShell>
  )
}
