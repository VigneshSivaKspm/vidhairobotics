import { z } from '@/utils/zod'

export const name = z.string().trim().min(2, 'Enter at least 2 characters').max(80)
export const email = z.string().trim().email('Enter a valid email address')
export const phone = z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/, 'Enter a valid 10-digit Indian mobile number')
export const pincode = z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code')
export const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Za-z]/, 'Include a letter')
  .regex(/\d/, 'Include a number')
const required = (label: string) => z.string().trim().min(1, `${label} is required`)

export const contactSchema = z.object({ name, email, phone })

export const addressSchema = z.object({
  label: z.enum(['Home', 'Farm', 'Office', 'Other']),
  fullName: name,
  phone,
  line1: required('Address line 1'),
  line2: z.string().trim(),
  city: required('Village / town / city'),
  district: required('District'),
  state: required('State'),
  pincode,
  country: required('Country'),
})

export const addressFields = (states: string[]) =>
  [
    { name: 'fullName', label: 'Recipient name', autoComplete: 'name' },
    { name: 'phone', label: 'Recipient mobile', type: 'tel', autoComplete: 'tel' },
    { name: 'line1', label: 'Address line 1', wide: true, autoComplete: 'address-line1' },
    { name: 'line2', label: 'Address line 2 (optional)', wide: true, autoComplete: 'address-line2' },
    { name: 'city', label: 'Village / Town / City', autoComplete: 'address-level2' },
    { name: 'district', label: 'District' },
    { name: 'state', label: 'State', type: 'select', options: [{ value: '', label: 'Select state' }, ...states] },
    { name: 'pincode', label: 'PIN code', autoComplete: 'postal-code' },
    { name: 'country', label: 'Country', disabled: false, autoComplete: 'country-name' },
    { name: 'label', label: 'Address type', type: 'select', options: ['Home', 'Farm', 'Office', 'Other'] },
  ] as const

export const emptyAddress = { label: 'Home' as const, fullName: '', phone: '', line1: '', line2: '', city: '', district: '', state: '', pincode: '', country: 'India' }
