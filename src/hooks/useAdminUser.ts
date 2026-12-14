import { useOutletContext } from 'react-router-dom'
import type { AdminUser } from '@/types'

/** The signed-in admin, supplied by AdminLayout to every admin page. */
export const useAdminUser = () => useOutletContext<AdminUser>()
