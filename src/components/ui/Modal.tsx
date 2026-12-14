import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
const stack: symbol[] = []

interface Props {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  variant?: 'modal' | 'drawer-right' | 'drawer-left' | 'sheet'
  size?: 'sm' | 'md' | 'lg' | 'xl'
  hideTitle?: boolean
}

const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' }

const variants = {
  modal: { wrap: 'items-end sm:items-center justify-center sm:p-4', panel: 'w-full max-h-[92dvh] rounded-t-3xl sm:rounded-3xl', from: { opacity: 0, y: 40 }, to: { opacity: 1, y: 0 } },
  'drawer-right': { wrap: 'justify-end', panel: 'h-full w-[min(92vw,440px)]', from: { x: '100%' }, to: { x: 0 } },
  'drawer-left': { wrap: 'justify-start', panel: 'h-full w-[min(86vw,340px)]', from: { x: '-100%' }, to: { x: 0 } },
  sheet: { wrap: 'items-end justify-center', panel: 'w-full max-h-[88dvh] rounded-t-3xl', from: { y: '100%' }, to: { y: 0 } },
}

/** Accessible dialog: traps focus, closes on Escape, restores focus and locks scrolling. */
export function Modal({ open, onClose, title, children, footer, variant = 'modal', size = 'md', hideTitle }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  const titleId = useId()
  const v = variants[variant]

  useEffect(() => {
    closeRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const token = Symbol()
    stack.push(token)
    const previous = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden'
    const timer = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) panel.current?.focus()
    }, 30)
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return
      if (e.key === 'Escape') closeRef.current()
      if (e.key !== 'Tab' || !panel.current) return
      const items = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      const first = items[0]
      const last = items[items.length - 1]
      if (!first || !last) return
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(token), 1)
      if (!stack.length) document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [open])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={`no-print fixed inset-0 z-[80] flex ${v.wrap}`}>
          <motion.div className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            className={`relative flex flex-col overflow-hidden bg-white shadow-lift outline-none ${v.panel} ${variant === 'modal' ? widths[size] : ''}`}
            initial={v.from}
            animate={v.to}
            exit={v.from}
            transition={{ type: 'tween', duration: 0.24, ease: 'easeOut' }}
          >
            <div className={`flex items-center justify-between gap-3 px-5 ${hideTitle ? 'absolute top-2 right-0 z-10' : 'border-b border-line py-3'}`}>
              <h2 id={titleId} className={hideTitle ? 'sr-only' : 'text-lg font-bold'}>
                {title}
              </h2>
              <button type="button" className="icon-btn bg-white/80" onClick={onClose} aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">{children}</div>
            {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line p-4">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
