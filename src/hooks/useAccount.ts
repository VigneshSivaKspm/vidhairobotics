import { useOutletContext } from 'react-router-dom'
import type { Customer } from '@/types'

/** The signed-in customer, supplied by AccountLayout to every account page. */
export const useAccount = () => useOutletContext<Customer>()
