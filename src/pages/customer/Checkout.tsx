import { useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from '@/utils/zod'
import { Banknote, Check, CreditCard, Landmark, Loader2, Lock, Rocket, Smartphone, Truck } from 'lucide-react'
import { toast } from 'sonner'
import { CouponBox, PriceSummary } from '@/components/customer/Summary'
import { Fields, type FieldDef } from '@/components/forms/Fields'
import { Breadcrumbs, DemoTag, SmartImage } from '@/components/ui'
import { Modal } from '@/components/ui/Modal'
import { INDIAN_STATES, PAYMENT_LABELS } from '@/constants'
import { useCart, useCustomer, useSettings } from '@/hooks/useData'
import { useSeo } from '@/hooks/useSeo'
import { deliversTo, orderService, paymentMethodEnabled, type PlaceOrderInput } from '@/services/orderService'
import type { Customer, DeliveryMethod, PaymentMethod } from '@/types'
import { inr } from '@/utils/format'
import { computePricing } from '@/utils/pricing'
import { addressFields, addressSchema, contactSchema, emptyAddress } from '@/utils/schemas'

const schema = z.object({ contact: contactSchema, address: addressSchema, saveAddress: z.boolean() })
type Form = z.infer<typeof schema>

const STEPS = ['Information', 'Address', 'Delivery', 'Payment', 'Review']
const METHOD_ICONS = { cod: Banknote, upi: Smartphone, card: CreditCard, netbanking: Landmark }

function CheckoutForm({ customer }: { customer: Customer }) {
  const settings = useSettings()
  const cart = useCart()
  const navigate = useNavigate()
  const placed = useRef(false)
  const [step, setStep] = useState(0)
  const [addressId, setAddressId] = useState(() => (customer.addresses.find((a) => a.isDefault) ?? customer.addresses[0])?.id ?? '')
  const [delivery, setDelivery] = useState<DeliveryMethod>('standard')
  const methods = (['cod', 'upi', 'card', 'netbanking'] as PaymentMethod[]).filter((m) => paymentMethodEnabled(settings, m))
  const [chosen, setChosen] = useState<PaymentMethod>('cod')
  const method = methods.includes(chosen) ? chosen : (methods[0] ?? 'cod')
  const [gateway, setGateway] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')

  const saved = customer.addresses.find((a) => a.id === addressId)
  const form = useForm<Form>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { contact: { name: customer.name, email: customer.email, phone: customer.phone }, address: saved ? { ...saved } : { ...emptyAddress, fullName: customer.name, phone: customer.phone }, saveAddress: !customer.addresses.length },
  })

  if (!cart.lines.length && !placed.current) return <Navigate to="/cart" replace />

  const pricing = computePricing(cart.priceLines, settings, cart.coupon, delivery)
  const values = form.getValues()

  function pickAddress(id: string) {
    setAddressId(id)
    const a = customer.addresses.find((x) => x.id === id)
    form.setValue('address', a ? { ...a } : { ...emptyAddress, fullName: customer.name, phone: customer.phone })
    form.setValue('saveAddress', !a)
    form.clearErrors('address')
  }

  const input = (): PlaceOrderInput => {
    const v = form.getValues()
    const match = customer.addresses.find((a) => a.id === addressId)
    const unchanged = !!match && (Object.keys(emptyAddress) as (keyof typeof emptyAddress)[]).every((k) => match[k] === v.address[k])
    return { customerId: customer.id, contact: v.contact, address: { ...v.address, id: unchanged ? match.id : '', isDefault: false }, saveAddress: !unchanged && v.saveAddress, delivery, paymentMethod: method }
  }

  async function next() {
    if (step === 0 && !(await form.trigger('contact'))) return
    if (step === 1) {
      if (!(await form.trigger('address'))) return
      const state = form.getValues('address.state')
      if (!deliversTo(settings, state)) return form.setError('address.state', { message: `We do not deliver to ${state} yet.` })
    }
    setStep((s) => s + 1)
    window.scrollTo({ top: 0 })
  }

  async function placeOrder() {
    setBusy(true)
    const result = await orderService.place(input())
    setBusy(false)
    setGateway(false)
    if (!result.ok) return toast.error(result.error)
    placed.current = true
    toast.success(`Order ${result.data} placed`)
    navigate(`/order-success/${result.data}`, { replace: true })
  }

  async function confirm() {
    setFailure('')
    const check = await orderService.validate(input())
    if (!check.ok) return toast.error(check.error)
    if (method === 'cod') await placeOrder()
    else setGateway(true)
  }

  async function simulateFailure() {
    await orderService.recordFailedPayment(customer.id, customer.name, method, pricing.total)
    setGateway(false)
    setFailure('The simulated payment failed. No order was created and your cart is unchanged. You can try again or choose another method.')
    toast.error('Payment failed (simulated)')
  }

  const option = (checked: boolean) => `flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${checked ? 'border-brand bg-mint ring-1 ring-brand' : 'border-line hover:border-slate-300'}`
  const contactFields: FieldDef<Form>[] = [
    { name: 'contact.name', label: 'Full name', autoComplete: 'name', wide: true },
    { name: 'contact.email', label: 'Email', type: 'email', autoComplete: 'email' },
    { name: 'contact.phone', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
  ]

  return (
    <div className="container-x py-6 pb-16">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Cart', to: '/cart' }, { label: 'Checkout' }]} />
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="h-section">Checkout</h1>
        <DemoTag>Demo checkout · no money is collected</DemoTag>
      </div>

      <ol className="mt-6 flex items-center" aria-label="Checkout progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex flex-1 items-center last:flex-none" aria-current={i === step ? 'step' : undefined}>
            <button type="button" disabled={i >= step} onClick={() => setStep(i)} className="flex flex-col items-center gap-1 disabled:pointer-events-none sm:flex-row sm:gap-2" aria-label={`Step ${i + 1}: ${label}`}>
              <span className={`grid size-8 place-items-center rounded-full text-sm font-bold ${i < step ? 'bg-brand-strong text-white' : i === step ? 'bg-ink text-white' : 'bg-slate-100 text-muted'}`}>{i < step ? <Check size={15} /> : i + 1}</span>
              <span className={`text-[10px] font-semibold sm:text-sm ${i === step ? '' : 'text-muted'}`}>{label}</span>
            </button>
            {i < STEPS.length - 1 && <span className={`mx-1 h-0.5 flex-1 sm:mx-3 ${i < step ? 'bg-brand' : 'bg-line'}`} />}
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <form className="card min-w-0 p-4 sm:p-6" onSubmit={(e) => { e.preventDefault(); void (step === 4 ? confirm() : next()) }} noValidate>
          {step === 0 && (
            <>
              <h2 className="mb-4 text-lg font-extrabold">Customer information</h2>
              <Fields form={form} fields={contactFields} />
            </>
          )}
          {step === 1 && (
            <>
              <h2 className="mb-4 text-lg font-extrabold">Delivery address</h2>
              {customer.addresses.length > 0 && (
                <div className="mb-5 grid gap-3 sm:grid-cols-2">
                  {customer.addresses.map((a) => (
                    <label key={a.id} className={option(addressId === a.id)}>
                      <input type="radio" name="saved" checked={addressId === a.id} onChange={() => pickAddress(a.id)} />
                      <span className="text-sm">
                        <strong>{a.label}</strong> · {a.fullName}
                        <span className="block text-muted">
                          {a.line1}, {a.city}, {a.state} {a.pincode}
                        </span>
                      </span>
                    </label>
                  ))}
                  <label className={option(!addressId)}>
                    <input type="radio" name="saved" checked={!addressId} onChange={() => pickAddress('')} />
                    <span className="text-sm font-bold">Use a new address</span>
                  </label>
                </div>
              )}
              <Fields form={form} fields={[...addressFields(INDIAN_STATES).map((f) => ({ ...f, name: `address.${f.name}` }) as FieldDef<Form>), { name: 'saveAddress', label: 'Save this address to my account', type: 'checkbox', wide: true }]} />
            </>
          )}
          {step === 2 && (
            <fieldset>
              <legend className="mb-4 text-lg font-extrabold">Delivery method</legend>
              <div className="grid gap-3">
                {([['standard', Truck, 'Standard Delivery', '4–7 working days'], ['express', Rocket, 'Express Delivery (demo)', '2–3 working days']] as const)
                  .filter(([value]) => value === 'standard' || settings.shipping.expressEnabled)
                  .map(([value, Icon, label, eta]) => {
                    const cost = computePricing(cart.priceLines, settings, cart.coupon, value).shipping
                    return (
                      <label key={value} className={option(delivery === value)}>
                        <input type="radio" name="delivery" checked={delivery === value} onChange={() => setDelivery(value)} />
                        <Icon className="text-brand-strong" />
                        <span className="flex-1">
                          <span className="block font-bold">{label}</span>
                          <span className="text-sm text-muted">{eta}</span>
                        </span>
                        <strong>{cost ? inr(cost) : 'Free'}</strong>
                      </label>
                    )
                  })}
              </div>
            </fieldset>
          )}
          {step === 3 && (
            <fieldset>
              <legend className="mb-1 text-lg font-extrabold">Payment method</legend>
              <p className="mb-4 flex items-center gap-1.5 text-xs text-muted">
                <Lock size={13} /> We never ask for card numbers, CVV, UPI PIN or bank passwords in this demo.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {methods.map((m) => {
                  const Icon = METHOD_ICONS[m]
                  return (
                    <label key={m} className={option(method === m)}>
                      <input type="radio" name="payment" checked={method === m} onChange={() => { setChosen(m); setFailure('') }} />
                      <Icon className="text-brand-strong" />
                      <span className="font-bold">{PAYMENT_LABELS[m]}</span>
                    </label>
                  )
                })}
              </div>
            </fieldset>
          )}
          {step === 4 && (
            <div>
              <h2 className="mb-4 text-lg font-extrabold">Review your order</h2>
              {failure && (
                <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700">
                  {failure}
                </p>
              )}
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                {[
                  ['Contact', 0, `${values.contact.name}\n${values.contact.email}\n${values.contact.phone}`],
                  ['Deliver to', 1, `${values.address.fullName}\n${[values.address.line1, values.address.line2].filter(Boolean).join(', ')}\n${values.address.city}, ${values.address.district}\n${values.address.state} ${values.address.pincode}, ${values.address.country}`],
                  ['Delivery', 2, delivery === 'express' ? 'Express Delivery (demo)' : 'Standard Delivery'],
                  ['Payment', 3, PAYMENT_LABELS[method]],
                ].map(([title, target, text]) => (
                  <div key={title} className="rounded-xl bg-mist p-4">
                    <div className="flex justify-between">
                      <h3 className="font-bold">{title}</h3>
                      <button type="button" className="link text-xs" onClick={() => setStep(target as number)}>
                        Edit
                      </button>
                    </div>
                    <p className="mt-1 break-words whitespace-pre-line text-muted">{text}</p>
                  </div>
                ))}
              </div>
              <ul className="mt-4 divide-y divide-line rounded-xl border border-line">
                {cart.lines.map((l) => (
                  <li key={`${l.product.id}-${l.item.variationId}`} className="flex items-center gap-3 p-3 text-sm">
                    <SmartImage src={l.product.images[0]} alt="" className="size-14 rounded-lg object-cover" />
                    <span className="min-w-0 flex-1">
                      <strong className="block">{l.product.name}</strong>
                      <span className="text-muted">
                        {l.variation ? `${l.variation.name} · ` : ''}Qty {l.item.quantity} × {inr(l.unitPrice)}
                      </span>
                    </span>
                    <strong>{inr(l.unitPrice * l.item.quantity)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-6 flex justify-between gap-3">
            {step > 0 ? (
              <button type="button" className="btn btn-outline" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : (
              <Link to="/cart" className="btn btn-outline">
                Back to cart
              </Link>
            )}
            <button type="submit" className="btn btn-primary" disabled={busy || (step === 4 && (cart.stockProblem || !!cart.couponError || !methods.length))}>
              {busy && <Loader2 size={16} className="animate-spin" />}
              {step < 4 ? 'Continue' : method === 'cod' ? `Place order · ${inr(pricing.total)}` : `Pay ${inr(pricing.total)} (simulated)`}
            </button>
          </div>
        </form>

        <aside className="card self-start p-5 lg:sticky lg:top-36" aria-label="Order summary">
          <h2 className="mb-4 text-lg font-extrabold">
            Summary · {cart.count} item{cart.count === 1 ? '' : 's'}
          </h2>
          <CouponBox />
          <div className="mt-5">
            <PriceSummary pricing={pricing} />
          </div>
        </aside>
      </div>

      <Modal open={gateway} onClose={() => !busy && setGateway(false)} title="Mock payment gateway" size="sm">
        <div className="text-center">
          <DemoTag>Simulation only</DemoTag>
          <p className="mt-4 text-sm text-muted">{PAYMENT_LABELS[method]}</p>
          <p className="font-display text-3xl font-extrabold">{inr(pricing.total)}</p>
          <p className="mt-2 text-xs text-muted">Choose the outcome you want to test. Nothing is charged and no banking details are collected.</p>
          <div className="mt-5 grid gap-2">
            <button className="btn btn-primary" disabled={busy} onClick={placeOrder}>
              Simulate successful payment
            </button>
            <button className="btn btn-outline text-red-600" disabled={busy} onClick={simulateFailure}>
              Simulate failed payment
            </button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export default function Checkout() {
  const customer = useCustomer()
  useSeo('Checkout')
  return customer ? <CheckoutForm key={customer.id} customer={customer} /> : null
}
