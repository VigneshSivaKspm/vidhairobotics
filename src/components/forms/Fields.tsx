import { useId, useState, type ReactNode } from 'react'
import { useFormState, type FieldValues, type Path, type UseFormReturn } from 'react-hook-form'
import { Eye, EyeOff } from 'lucide-react'

export interface FieldDef<T extends FieldValues> {
  name: Path<T>
  label: string
  type?: 'text' | 'email' | 'password' | 'number' | 'date' | 'tel' | 'url' | 'color' | 'textarea' | 'select' | 'checkbox' | 'checks'
  options?: (string | { value: string; label: string })[]
  hint?: string
  wide?: boolean
  rows?: number
  placeholder?: string
  autoComplete?: string
  disabled?: boolean
}

const opt = (o: string | { value: string; label: string }) => (typeof o === 'string' ? { value: o, label: o } : o)

export function Field({ label, error, hint, id, children }: { label: string; error?: string; hint?: string; id?: string; children: ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted">{hint}</p>}
      {error && (
        <p className="mt-1 text-xs font-medium text-red-600" role="alert" id={id ? `${id}-error` : undefined}>
          {error}
        </p>
      )}
    </div>
  )
}

function errorAt(errors: object, path: string): string | undefined {
  const node = path.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], errors)
  return (node as { message?: string } | undefined)?.message
}

/** Renders a react-hook-form from a field list, with labels and inline errors. */
export function Fields<T extends FieldValues>({ form, fields, columns = 2 }: { form: UseFormReturn<T>; fields: FieldDef<T>[]; columns?: 1 | 2 | 3 }) {
  const uid = useId()
  const [shown, setShown] = useState<Record<string, boolean>>({})
  const { errors } = useFormState({ control: form.control })
  const grid = columns === 1 ? '' : columns === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'

  return (
    <div className={`grid gap-4 ${grid}`}>
      {fields.map((f) => {
        const id = `${uid}-${f.name}`
        const type = f.type ?? 'text'
        const error = errorAt(errors, f.name)
        const span = f.wide || type === 'textarea' || type === 'checks' ? 'sm:col-span-full' : ''
        const common = { id, disabled: f.disabled, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined }

        if (type === 'checkbox') {
          return (
            <label key={f.name} className={`flex min-h-11 items-center gap-2.5 self-end text-sm font-medium ${span}`}>
              <input type="checkbox" className="size-4.5" disabled={f.disabled} {...form.register(f.name)} />
              <span>
                {f.label}
                {f.hint && <span className="block text-xs font-normal text-muted">{f.hint}</span>}
              </span>
            </label>
          )
        }
        if (type === 'checks') {
          return (
            <fieldset key={f.name} className={span}>
              <legend className="label">{f.label}</legend>
              <div className="flex flex-wrap gap-2">
                {f.options?.map(opt).map((o) => (
                  <label key={o.value} className="flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px] has-checked:border-brand has-checked:bg-mint">
                    <input type="checkbox" value={o.value} {...form.register(f.name)} /> {o.label}
                  </label>
                ))}
              </div>
              {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
            </fieldset>
          )
        }
        return (
          <div key={f.name} className={span}>
            <Field label={f.label} error={error} hint={f.hint} id={id}>
              {type === 'textarea' ? (
                <textarea className="input" rows={f.rows ?? 4} placeholder={f.placeholder} {...common} {...form.register(f.name)} />
              ) : type === 'select' ? (
                <select className="input" {...common} {...form.register(f.name)}>
                  {f.options?.map(opt).map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="relative">
                  <input
                    className={`input ${type === 'password' ? 'pr-11' : ''} ${type === 'color' ? 'h-11 p-1' : ''}`}
                    type={type === 'password' && shown[f.name] ? 'text' : type}
                    step={type === 'number' ? 'any' : undefined}
                    placeholder={f.placeholder}
                    autoComplete={f.autoComplete}
                    {...common}
                    {...form.register(f.name, type === 'number' ? { valueAsNumber: true } : undefined)}
                  />
                  {type === 'password' && (
                    <button type="button" className="icon-btn absolute top-0.5 right-0.5" onClick={() => setShown((s) => ({ ...s, [f.name]: !s[f.name] }))} aria-label={shown[f.name] ? 'Hide password' : 'Show password'}>
                      {shown[f.name] ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  )}
                </div>
              )}
            </Field>
          </div>
        )
      })}
    </div>
  )
}
