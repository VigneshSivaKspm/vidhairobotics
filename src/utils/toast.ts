import { toast } from 'sonner'
import type { Result } from '@/types'

/** Shows the outcome of a service call and reports whether it succeeded. */
export async function notifyResult<T>(pending: Promise<Result<T>>, success?: string): Promise<Result<T>> {
  const result = await pending
  if (!result.ok) toast.error(result.error)
  else if (success) toast.success(success)
  return result
}
