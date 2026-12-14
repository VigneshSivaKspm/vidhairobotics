/**
 * Import Zod from here, not from 'zod'. Its fast path compiles validators with `new Function`,
 * which the Content-Security-Policy in vercel.json blocks; `jitless` stops it from trying.
 */
import { z } from 'zod'

z.config({ jitless: true })

export { z }
