import { create } from 'zustand'
import type { ID } from '@/types'

export interface ConfirmOptions {
  title: string
  message: string
  confirmText?: string
  danger?: boolean
}

interface UiState {
  cartOpen: boolean
  quickViewId: ID | null
  confirmation: (ConfirmOptions & { resolve: (ok: boolean) => void }) | null
  setCartOpen: (open: boolean) => void
  quickView: (id: ID | null) => void
  answer: (ok: boolean) => void
}

export const useUi = create<UiState>((set, get) => ({
  cartOpen: false,
  quickViewId: null,
  confirmation: null,
  setCartOpen: (cartOpen) => set({ cartOpen }),
  quickView: (quickViewId) => set({ quickViewId }),
  answer: (ok) => {
    get().confirmation?.resolve(ok)
    set({ confirmation: null })
  },
}))

/** Promise-based replacement for window.confirm, rendered by <ConfirmHost />. */
export const confirmAction = (options: ConfirmOptions) =>
  new Promise<boolean>((resolve) => useUi.setState({ confirmation: { ...options, resolve } }))
