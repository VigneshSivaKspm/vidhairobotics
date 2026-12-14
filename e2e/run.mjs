/**
 * Browser end-to-end checks. Builds nothing itself: run `npm run build` first.
 * Serves dist/ on a local port and drives the locally installed Microsoft Edge
 * (set E2E_CHANNEL=chrome to use Chrome instead). Screenshots go to e2e/screenshots.
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'
import { chromium } from 'playwright-core'

const root = fileURLToPath(new URL('..', import.meta.url))
const shots = fileURLToPath(new URL('./screenshots/', import.meta.url))
rmSync(shots, { recursive: true, force: true })
mkdirSync(shots, { recursive: true })

// Serve with the same site-wide headers as production, so a Content-Security-Policy violation fails the run.
const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const headers = Object.fromEntries(vercel.headers.find((h) => h.source === '/(.*)').headers.map((h) => [h.key, h.value]))
const server = await preview({ root, preview: { port: 4317, strictPort: false, headers }, logLevel: 'error' })
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const browser = await chromium.launch({ channel: process.env.E2E_CHANNEL ?? 'msedge', headless: true })

const results = []
const problems = []

function watch(page, label) {
  // Chromium reports some policy violations only as DOM events, so forward them to the console.
  void page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP blocked ${e.blockedURI} (${e.violatedDirective})`)))
  page.on('pageerror', (e) => problems.push(`[${label}] page error on ${page.url()}: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`[${label}] console ${m.type()} on ${page.url()}: ${m.text()}`)
  })
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`[${label}] HTTP ${r.status()} ${r.url()}`)
  })
}

async function newPage(label, viewport = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport, acceptDownloads: true })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  watch(page, label)
  return { context, page }
}

const SKIP = Symbol('skip')

async function step(name, fn) {
  try {
    if ((await fn()) === SKIP) return console.log(`SKIP  ${name}`)
    results.push({ name, ok: true })
    console.log(`PASS  ${name}`)
  } catch (error) {
    results.push({ name, ok: false })
    console.log(`FAIL  ${name}\n      ${String(error.message).split('\n').slice(0, 6).join('\n      ')}`)
    const pages = browser.contexts().flatMap((c) => c.pages())
    for (const [i, p] of pages.entries()) await p.screenshot({ path: `${shots}FAIL-${results.length}-${i}.png` }).catch(() => {})
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

const db = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('vidhai.db')).data)
const toast = (page, text) => page.locator('[data-sonner-toast]').filter({ hasText: text }).first().waitFor()
const heading = (page, name) => page.getByRole('heading', { name, level: 1 }).waitFor()
const go = async (page, path) => {
  await page.goto(base + path, { waitUntil: 'load' })
  await page.locator('main h1, main h2, h1').first().waitFor()
}
const shot = (page, name, fullPage = false) => page.screenshot({ path: `${shots}${name}.png`, fullPage })

/** Scroll through the page so that reveal-on-scroll content and lazy images appear in screenshots. */
async function settle(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: 'instant' })
      await new Promise((r) => setTimeout(r, 90))
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  })
  await page.waitForTimeout(500)
}

// One browser context = one "device": customer and admin tabs share storage.
const { context: shop, page } = await newPage('customer')
let product
let orderId
let admin

await step('home page renders with its sections', async () => {
  await go(page, '/')
  await page.getByRole('heading', { name: /Future of Farming/i }).first().waitFor()
  await settle(page)
  await shot(page, '01-home', true)
  // Reveal-on-scroll sections must all have appeared after scrolling past them.
  const hidden = await page.evaluate(() => [...document.querySelectorAll('main [style*="opacity: 0"]')].filter((e) => e.textContent.trim().length > 40).length)
  assert(!hidden, `${hidden} section(s) stayed invisible`)
  await shot(page, '01-home-fold')
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src))
  assert(!broken.length, `broken images: ${broken.join(', ')}`)
})

await step('search suggests products with prices', async () => {
  await page.getByRole('combobox', { name: 'Search products' }).first().fill('pump')
  await page.getByRole('option').first().waitFor()
  assert((await page.getByRole('option').first().innerText()).includes('₹'), 'suggestion has no price')
  await page.keyboard.press('Enter')
  await page.waitForURL(/\/search\?q=pump/)
})

await step('shop filters and sorting update the results', async () => {
  await go(page, '/shop?sort=price-asc')
  await settle(page)
  await shot(page, '02-shop')
  const data = await db(page)
  const cheapest = data.products.filter((p) => p.active).sort((a, b) => a.price - b.price)[0]
  assert((await page.locator('article h3').first().innerText()) === cheapest.name, 'price sort is wrong')
  await go(page, '/category/smart-irrigation')
  const count = await page.locator('article').count()
  const category = data.categories.find((c) => c.slug === 'smart-irrigation')
  assert(count === data.products.filter((p) => p.categoryId === category.id && p.active).length, 'category count mismatch')
})

await step('empty search and unknown pages are handled', async () => {
  await go(page, '/search?q=zzzzqqq')
  await page.getByText(/no products/i).first().waitFor()
  await go(page, '/product/does-not-exist')
  await page.getByText(/not found/i).first().waitFor()
  await go(page, '/nowhere')
  await page.getByText(/404|not found/i).first().waitFor()
})

await step('product page: add to cart, wishlist and compare', async () => {
  const data = await db(page)
  product = data.products.find((p) => p.active && !p.variations.length && p.stock > 10 && p.price > 1000 && p.price < 4000)
  await go(page, `/product/${product.slug}`)
  await heading(page, product.name)
  await settle(page)
  await shot(page, '03-product')
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await toast(page, 'Added to cart')
  await page.getByRole('button', { name: /^Shopping cart, 1 items/ }).click()
  await page.getByRole('dialog').getByText(product.name).waitFor()
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.getByRole('button', { name: 'Add to Wishlist', exact: true }).click()
  await page.getByRole('button', { name: 'In wishlist', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Compare Product', exact: true }).click()
  await page.getByRole('link', { name: /View comparison/ }).click()
  await page.getByText(product.name).first().waitFor()
  await go(page, '/wishlist')
  await page.getByText(product.name).first().waitFor()
})

await step('cart persists and coupons are validated', async () => {
  await go(page, '/cart')
  await page.reload({ waitUntil: 'networkidle' })
  await page.getByText(product.name).first().waitFor()
  await page.getByLabel('Coupon code').fill('NOTACODE')
  await page.getByRole('button', { name: 'Apply' }).click()
  await page.getByRole('alert').filter({ hasText: /not valid/i }).waitFor()
  await page.getByLabel('Coupon code').fill('vidhai10')
  await page.getByRole('button', { name: 'Apply' }).click()
  await page.getByText('Discount', { exact: true }).waitFor()
  await shot(page, '04-cart')
})

await step('checkout requires login and demo login works', async () => {
  await go(page, '/checkout')
  await page.waitForURL(/\/login/)
  await page.getByLabel('Email').fill('farmer@example.com')
  await page.getByLabel('Password', { exact: true }).fill('wrong-password')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: /incorrect/i }).waitFor()
  await page.getByLabel('Password', { exact: true }).fill('Demo@123')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL(/\/checkout/)
})

await step('checkout: failed then successful simulated payment places the order', async () => {
  const before = await db(page)
  const stock = before.products.find((p) => p.id === product.id).stock
  const next = () => page.getByRole('button', { name: 'Continue' }).click()
  await next()
  await page.getByRole('heading', { name: 'Delivery address' }).waitFor()
  await next()
  await page.getByText('Delivery method').waitFor()
  await next()
  await page.getByRole('radio', { name: /UPI/ }).check()
  await next()
  await page.getByRole('heading', { name: 'Review your order' }).waitFor()
  await shot(page, '05-checkout-review')

  await page.getByRole('button', { name: /^Pay / }).click()
  await page.getByRole('button', { name: 'Simulate failed payment' }).click()
  await page.getByRole('alert').filter({ hasText: /failed/i }).waitFor()
  assert((await db(page)).orders.length === before.orders.length, 'failed payment created an order')

  await page.getByRole('button', { name: /^Pay / }).click()
  await page.getByRole('button', { name: 'Simulate successful payment' }).click()
  await page.waitForURL(/\/order-success\//)
  orderId = page.url().split('/').pop()
  await heading(page, 'Order placed successfully')
  await shot(page, '06-order-success')

  const after = await db(page)
  assert(after.products.find((p) => p.id === product.id).stock === stock - 1, 'stock was not reduced')
  const order = after.orders.find((o) => o.id === orderId)
  assert(order?.paymentStatus === 'Paid' && order.pricing.discount > 0, 'order record is wrong')
  assert(after.carts.find((c) => c.ownerId === 'cus001').items.length === 0, 'cart not cleared')
})

await step('account shows the order, timeline and invoice', async () => {
  await go(page, `/account/orders/${orderId}`)
  await page.getByText(orderId).first().waitFor()
  await shot(page, '07-account-order', true)
  await go(page, `/account/orders/${orderId}/invoice`)
  await page.getByText(/demo/i).first().waitFor()
  await shot(page, '08-invoice', true)
})

await step('contact form validates and saves an enquiry', async () => {
  await go(page, '/contact')
  await page.getByRole('button', { name: 'Send enquiry' }).click()
  await page.getByRole('alert').first().waitFor()
  await page.getByLabel('Subject').selectOption({ index: 1 })
  await page.getByLabel('Message').fill('End-to-end test: which pump controller suits a 2 acre field?')
  await page.getByRole('button', { name: 'Send enquiry' }).click()
  await page.getByText(/your reference is/i).waitFor()
})

await step('admin login rejects bad credentials, then opens the dashboard', async () => {
  admin = await shop.newPage()
  admin.setDefaultTimeout(10_000)
  watch(admin, 'admin')
  await go(admin, '/admin/orders')
  await admin.waitForURL(/\/admin\/login/)
  await admin.getByLabel('Email').fill('admin@vidhai.example')
  await admin.getByLabel('Password', { exact: true }).fill('nope')
  await admin.getByRole('button', { name: 'Sign in' }).click()
  await admin.getByRole('alert').filter({ hasText: /incorrect/i }).waitFor()
  await admin.getByLabel('Password', { exact: true }).fill('Admin@123')
  await admin.getByRole('button', { name: 'Sign in' }).click()
  await admin.waitForURL(/\/admin\/orders/)
  await go(admin, '/admin/dashboard')
  await heading(admin, 'Dashboard')
  await admin.waitForTimeout(2500)
  await shot(admin, '09-admin-dashboard', true)
})

await step('admin sees the new order and its status change reaches the open customer tab', async () => {
  await go(page, `/account/orders/${orderId}`)
  await go(admin, `/admin/orders/${orderId}`)
  await heading(admin, `Order ${orderId}`)
  await admin.getByRole('button', { name: 'Confirm order' }).click()
  await toast(admin, 'Order confirmed')
  await admin.getByLabel('New status').selectOption('Shipped')
  await admin.getByRole('button', { name: 'Update status' }).click()
  await toast(admin, 'Order marked Shipped')
  await admin.getByLabel('Tracking number').fill('TRK-E2E-1')
  await admin.getByRole('button', { name: 'Save tracking' }).click()
  await toast(admin, 'Tracking saved')
  await shot(admin, '10-admin-order', true)
  // No reload: the customer tab must update from the storage event.
  await page.getByText('TRK-E2E-1').waitFor()
})

await step('admin creates a product that appears in the store', async () => {
  await go(admin, '/admin/products/add')
  await admin.getByRole('button', { name: 'Save product' }).first().click()
  await admin.getByRole('alert').first().waitFor()
  await admin.getByLabel('Product name').fill('E2E Field Sensor Node')
  assert((await admin.getByLabel('Slug').inputValue()) === 'e2e-field-sensor-node', 'slug not generated')
  await admin.getByLabel('SKU', { exact: true }).fill('E2E-0001')
  await admin.getByLabel('Category', { exact: true }).selectOption({ index: 1 })
  await admin.getByLabel('Brand', { exact: true }).selectOption({ index: 1 })
  await admin.getByLabel('Short description').fill('A sensor node created by the browser test.')
  await admin.getByLabel('Detailed description').fill('A longer description of the sensor node created by the browser test.')
  await admin.getByLabel('Original price (₹)').fill('1500')
  await admin.getByLabel('Selling price (₹)').fill('1200')
  await admin.getByLabel('Stock quantity').fill('7')
  await admin.getByLabel('Specification 1 label').fill('Range')
  await admin.getByLabel('Specification 1 value').fill('100 m')
  await admin.getByRole('checkbox', { name: 'LoRa' }).check()
  await admin.getByLabel('Power supply').fill('2 x AA cells')
  await admin.locator('input[type=file]').setInputFiles(`${root}/public/images/photos/drip-line.jpg`)
  await admin.getByRole('button', { name: 'Remove image 1' }).or(admin.getByRole('button', { name: /remove/i })).first().waitFor()
  await shot(admin, '11-admin-product-form', true)
  await admin.getByRole('button', { name: 'Save product' }).first().click()
  await admin.waitForURL(/\/admin\/products$/)
  await go(page, '/product/e2e-field-sensor-node')
  await heading(page, 'E2E Field Sensor Node')
})

await step('admin stock adjustment is recorded', async () => {
  await go(admin, '/admin/inventory')
  await admin.getByLabel('Search table').fill('E2E Field')
  await admin.getByRole('button', { name: /Adjust stock for E2E Field/ }).click()
  await admin.getByRole('spinbutton', { name: 'Units' }).fill('3')
  await admin.getByLabel('Reason').fill('Browser test delivery')
  await admin.getByRole('button', { name: 'Apply' }).click()
  await toast(admin, 'Stock updated')
  const data = await db(admin)
  assert(data.products.find((p) => p.sku === 'E2E-0001').stock === 10, 'stock not 10')
})

await step('admin coupon can be used by the customer', async () => {
  await go(admin, '/admin/coupons')
  await admin.getByRole('button', { name: 'Create coupon' }).click()
  const dialog = admin.getByRole('dialog')
  await dialog.getByLabel('Coupon code').fill('E2ESAVE')
  await dialog.getByLabel('Description').fill('Browser test coupon')
  await dialog.getByLabel('Discount value (%)').fill('15')
  await dialog.getByRole('button', { name: 'Save coupon' }).click()
  await toast(admin, 'Coupon saved')
  await go(page, '/product/e2e-field-sensor-node')
  await page.getByRole('button', { name: 'Add to Cart' }).first().click()
  await go(page, '/cart')
  await page.getByLabel('Coupon code').fill('E2ESAVE')
  await page.getByRole('button', { name: 'Apply' }).click()
  await page.getByText('− ₹180').waitFor()
})

await step('shipping settings change the customer cart', async () => {
  await go(admin, '/admin/settings')
  await admin.getByRole('tab', { name: 'Shipping' }).or(admin.getByRole('button', { name: 'Shipping', exact: true })).first().click()
  await admin.getByLabel('Standard shipping fee (₹)').fill('123')
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await toast(admin, 'Settings saved')
  await page.getByText('₹123').first().waitFor()
})

await step('cash on delivery order, then customer cancellation approved by admin', async () => {
  await go(page, '/checkout')
  for (let i = 0; i < 4; i++) {
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  await page.getByRole('button', { name: /^Place order/ }).click()
  await page.waitForURL(/\/order-success\//)
  const id = page.url().split('/').pop()
  await go(page, `/account/orders/${id}`)
  await page.getByRole('button', { name: /cancel/i }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('combobox').selectOption({ index: 1 })
  await dialog.getByRole('button', { name: /submit|send|request/i }).click()
  await dialog.waitFor({ state: 'detached' })
  await go(admin, '/admin/refunds')
  const row = admin.getByRole('row').filter({ hasText: id })
  await row.getByRole('button', { name: 'Review' }).click()
  await admin.getByRole('dialog').getByRole('button', { name: 'Approve' }).click()
  await toast(admin, 'Request approved')
  await page.getByText('Cancelled').first().waitFor()
  const data = await db(page)
  assert(data.products.find((p) => p.sku === 'E2E-0001').stock === 10, 'stock not restored after cancellation')
})

await step('reports export a real CSV file', async () => {
  await go(admin, '/admin/reports')
  await admin.waitForTimeout(600)
  await shot(admin, '12-admin-reports', true)
  const [download] = await Promise.all([admin.waitForEvent('download'), admin.getByRole('button', { name: 'Export CSV' }).first().click()])
  assert(download.suggestedFilename().endsWith('.csv'), 'not a csv')
})

const ADMIN_ROUTES = ['dashboard', 'products', 'products/add', 'categories', 'brands', 'inventory', 'orders', 'customers', 'customers/cus001', 'payments', 'refunds', 'coupons', 'banners', 'reviews', 'invoices', 'enquiries', 'support', 'reports', 'content', 'content/pages', 'faq', 'notifications', 'users', 'settings', 'profile']
const CUSTOMER_ROUTES = ['/', '/shop', '/categories', '/category/smart-irrigation', '/solutions', '/search?q=sensor', '/compare', '/wishlist', '/cart', '/about', '/contact', '/faq', '/privacy-policy', '/terms-and-conditions', '/shipping-policy', '/cancellation-policy', '/return-policy', '/account', '/account/profile', '/account/addresses', '/account/orders', '/account/returns', '/account/support']

await step('every admin route renders a heading', async () => {
  for (const route of ADMIN_ROUTES) {
    await go(admin, `/admin/${route}`)
    await admin.locator('main h1').first().waitFor()
  }
})

await step('every customer route renders a heading', async () => {
  for (const route of CUSTOMER_ROUTES) {
    await go(page, route)
    await page.locator('main h1, main h2').first().waitFor()
  }
})

await step('no horizontal overflow from 320px to 1920px', async () => {
  if (process.env.E2E_SKIP_LAYOUT) return SKIP
  const failures = []
  const slug = product.slug
  const check = async (target, route, width) => {
    const excess = await target.evaluate(() => {
      const width = document.documentElement.clientWidth
      if (document.documentElement.scrollWidth <= width + 1) return null
      const culprit = [...document.querySelectorAll('body *')].find((e) => e.getBoundingClientRect().right > width + 1)
      return `${document.documentElement.scrollWidth - width}px, first: ${culprit?.tagName}.${String(culprit?.className).slice(0, 80)}`
    })
    if (excess) failures.push(`${width}px ${route} (+${excess})`)
  }
  for (const width of [320, 375, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 })
    await admin.setViewportSize({ width, height: 800 })
    for (const route of [...CUSTOMER_ROUTES, `/product/${slug}`, '/checkout', `/account/orders/${orderId}`, `/account/orders/${orderId}/invoice`]) {
      if (route === '/checkout') await page.goto(`${base}/product/${slug}`).then(() => page.getByRole('button', { name: 'Add to Cart' }).first().click())
      await go(page, route)
      await check(page, route, width)
    }
    for (const route of [...ADMIN_ROUTES, `orders/${orderId}`, `invoices/${orderId}`]) {
      await go(admin, `/admin/${route}`)
      await check(admin, `/admin/${route}`, width)
    }
  }
  assert(!failures.length, `\n${failures.slice(0, 25).join('\n')}`)
})

await step('mobile layout: bottom navigation, drawer and filters', async () => {
  await page.setViewportSize({ width: 390, height: 844 })
  await go(page, '/')
  await settle(page)
  await shot(page, '13-mobile-home')
  for (let i = 1; i <= 4; i++) {
    await page.evaluate((n) => window.scrollTo({ top: n * 800, behavior: 'instant' }), i)
    await page.waitForTimeout(500)
    await shot(page, `13-mobile-home-${i}`)
  }
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('dialog').getByRole('link', { name: 'Smart Irrigation' }).waitFor()
  await page.keyboard.press('Escape')
  await go(page, '/shop')
  await page.getByRole('button', { name: /filters/i }).click()
  await page.getByRole('dialog').waitFor()
  await shot(page, '14-mobile-filters')
  await page.keyboard.press('Escape')
  await go(page, `/product/${product.slug}`)
  await shot(page, '15-mobile-product')
  await admin.setViewportSize({ width: 390, height: 844 })
  await go(admin, '/admin/dashboard')
  await admin.waitForTimeout(800)
  await shot(admin, '16-mobile-admin')
  await admin.setViewportSize({ width: 1440, height: 900 })
  for (const [route, name] of [['products', '17-admin-products'], ['banners', '18-admin-banners'], ['settings', '19-admin-settings']]) {
    await go(admin, `/admin/${route}`)
    await shot(admin, name)
  }
})

await step('a customer session cannot open the admin panel', async () => {
  const other = await newPage('outsider')
  await go(other.page, '/login')
  await other.page.getByLabel('Email').fill('farmer@example.com')
  await other.page.getByLabel('Password', { exact: true }).fill('Demo@123')
  await other.page.getByRole('button', { name: 'Log in', exact: true }).click()
  await other.page.waitForURL(/\/account/)
  await go(other.page, '/admin/dashboard')
  await other.page.waitForURL(/\/admin\/login/)
  await other.context.close()
})

await step('corrupted storage recovers with sample data', async () => {
  const other = await newPage('corrupt')
  await go(other.page, '/')
  await other.page.evaluate(() => localStorage.setItem('vidhai.db', '{oops'))
  await other.page.reload({ waitUntil: 'networkidle' })
  await toast(other.page, 'damaged')
  assert((await db(other.page)).products.length >= 36, 'not reseeded')
  await other.context.close()
})

/* ---------- account, support and content workflows, on a fresh "device" ---------- */
const device = await newPage('extended')
const me = device.page
let boss

const loginAdmin = async (target, email, password) => {
  await go(target, '/admin/login')
  await target.getByLabel('Email').fill(email)
  await target.getByLabel('Password', { exact: true }).fill(password)
  await target.getByRole('button', { name: 'Sign in' }).click()
  await target.waitForURL(/\/admin\/dashboard/)
}
const adminTab = async (label) => {
  const tab = await device.context.newPage()
  tab.setDefaultTimeout(10_000)
  watch(tab, label)
  return tab
}

await step('registration validates input and creates an account', async () => {
  await go(me, '/register')
  await me.getByRole('button', { name: 'Create account' }).click()
  await me.getByRole('alert').first().waitFor()
  await me.getByLabel('Full name').fill('Kavin Test')
  await me.getByLabel('Email').fill('kavin.test@example.com')
  await me.getByLabel('Mobile number').fill('9876543210')
  await me.getByLabel('Password', { exact: true }).fill('Harvest@123')
  await me.getByLabel('Confirm password', { exact: true }).fill('Harvest@123')
  await me.getByRole('checkbox', { name: /I accept/ }).check()
  await me.getByRole('button', { name: 'Create account' }).click()
  await me.waitForURL(/\/account$/)
  await heading(me, 'Hello, Kavin')
})

await step('address can be added, edited and deleted', async () => {
  await go(me, '/account/addresses')
  await me.getByRole('button', { name: 'Add address' }).click()
  const dialog = me.getByRole('dialog')
  await dialog.getByLabel('Address line 1').fill('4 Canal Road')
  await dialog.getByLabel('Village / Town / City').fill('Pollachi')
  await dialog.getByLabel('District').fill('Coimbatore')
  await dialog.getByLabel('State').selectOption('Tamil Nadu')
  await dialog.getByLabel('PIN code').fill('642001')
  await dialog.getByRole('button', { name: 'Save address' }).click()
  await toast(me, 'Address saved')
  await me.getByRole('button', { name: 'Edit', exact: true }).click()
  await me.getByRole('dialog').getByLabel('Address line 1').fill('9 Canal Road')
  await me.getByRole('dialog').getByRole('button', { name: 'Save address' }).click()
  await me.getByText('9 Canal Road').waitFor()
  await me.getByRole('button', { name: 'Delete', exact: true }).click()
  await me.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await me.getByText('No saved addresses').waitFor()
})

await step('logout, password reset and login with the new password', async () => {
  await go(me, '/account')
  await me.getByRole('button', { name: 'Logout' }).first().click()
  const confirm = me.getByRole('dialog')
  if (await confirm.isVisible().catch(() => false)) await confirm.getByRole('button').last().click()
  await go(me, '/forgot-password')
  await me.getByLabel('Account email').fill('kavin.test@example.com')
  await me.getByRole('button', { name: 'Send reset code' }).click()
  const code = (await me.getByText(/your reset code is/i).locator('strong').innerText()).trim()
  await me.getByLabel('Reset code').fill(code)
  await me.getByLabel('New password', { exact: true }).fill('Harvest@456')
  await me.getByLabel('Confirm new password', { exact: true }).fill('Harvest@456')
  await me.getByRole('button', { name: 'Update password' }).click()
  await me.waitForURL(/\/login/)
  await me.getByLabel('Email').fill('kavin.test@example.com')
  await me.getByLabel('Password', { exact: true }).fill('Harvest@456')
  await me.getByRole('button', { name: 'Log in', exact: true }).click()
  await me.waitForURL(/\/account/)
})

await step('support ticket conversation works in both directions', async () => {
  boss = await adminTab('boss')
  await loginAdmin(boss, 'admin@vidhai.example', 'Admin@123')
  await go(me, '/account/support')
  await me.getByRole('button', { name: 'New ticket' }).click()
  const form = me.getByRole('dialog')
  await form.getByLabel('Issue category').selectOption({ index: 1 })
  await form.getByLabel('Subject').fill('Pump controller pairing')
  await form.getByLabel('Description').fill('The controller does not pair with my phone.')
  await form.getByRole('button', { name: 'Submit ticket' }).click()
  await me.getByRole('dialog').getByRole('textbox', { name: 'Reply' }).waitFor()
  const id = (await db(me)).tickets.find((t) => t.subject === 'Pump controller pairing').id
  await go(boss, '/admin/support')
  await boss.getByRole('button', { name: `Open ticket ${id}` }).click()
  await boss.getByRole('dialog').getByRole('textbox', { name: 'Reply' }).fill('Hold the button for five seconds, then retry.')
  await boss.getByRole('dialog').getByRole('button', { name: 'Send reply' }).click()
  await me.getByRole('dialog').getByText('Hold the button for five seconds').waitFor()
})

await step('a review appears only after admin approval', async () => {
  await go(me, '/product/smart-soil-moisture-sensor')
  await me.getByRole('button', { name: /^\d+ reviews?$/ }).click()
  await me.getByRole('radio', { name: '5 stars' }).click()
  await me.getByRole('textbox', { name: 'Review title' }).fill('Browser check review')
  await me.getByRole('textbox', { name: 'Review', exact: true }).fill('Readings have been steady in our red soil field.')
  await me.getByRole('button', { name: 'Submit review' }).click()
  await me.getByText(/awaiting approval/i).waitFor()
  await go(boss, '/admin/reviews')
  await boss.getByLabel('Search table').fill('Browser check review')
  await boss.getByRole('button', { name: 'Approve review by Kavin Test' }).click()
  await toast(boss, 'Review approved')
  await me.getByText(/awaiting approval/i).waitFor({ state: 'detached' })
  await me.getByText('Browser check review').waitFor()
})

await step('category and brand management', async () => {
  await go(boss, '/admin/categories')
  await boss.getByRole('button', { name: 'Add category' }).click()
  await boss.getByRole('dialog').getByLabel('Category name').fill('Fence Monitoring')
  await boss.getByRole('dialog').getByRole('button', { name: 'Save category' }).click()
  await toast(boss, 'Category saved')
  await go(me, '/categories')
  await me.getByText('Fence Monitoring').first().waitFor()
  await boss.getByRole('button', { name: 'Delete Fence Monitoring' }).click()
  await boss.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await toast(boss, 'Category deleted')
  await go(boss, '/admin/brands')
  await boss.getByRole('button', { name: 'Add brand' }).click()
  await boss.getByRole('dialog').getByLabel('Brand name').fill('Uzhavan Labs')
  await boss.getByRole('dialog').getByRole('button', { name: 'Save brand' }).click()
  await toast(boss, 'Brand saved')
})

await step('homepage content, banners and FAQs update the store', async () => {
  await go(me, '/')
  await go(boss, '/admin/content')
  await boss.getByRole('checkbox', { name: 'Show What farmers might say' }).uncheck()
  await boss.getByRole('button', { name: 'Save sections' }).click()
  await toast(boss, 'Homepage sections saved')
  await me.getByText('What farmers might say').waitFor({ state: 'detached' })
  await boss.getByRole('textbox', { name: 'Announcement 1', exact: true }).fill('Harvest season demo offer')
  await boss.getByRole('button', { name: 'Save', exact: true }).click()
  await toast(boss, 'Announcements saved')

  await go(boss, '/admin/banners')
  await boss.getByRole('button', { name: 'Edit banner The Future of Farming Starts Here.' }).click()
  await boss.getByRole('dialog').getByLabel('Title', { exact: true }).fill('Grow More With Less Water')
  await boss.getByRole('dialog').getByRole('button', { name: 'Save banner' }).click()
  await toast(boss, 'Banner saved')
  await me.getByRole('heading', { name: 'Grow More With Less Water' }).waitFor()

  await go(boss, '/admin/faq')
  await boss.getByRole('button', { name: 'Add FAQ' }).click()
  await boss.getByRole('dialog').getByLabel('Question').fill('Do you train farmers on site?')
  await boss.getByRole('dialog').getByLabel('Answer').fill('This is a sample answer added by the browser test.')
  await boss.getByRole('dialog').getByRole('button', { name: 'Save FAQ' }).click()
  await toast(boss, 'FAQ saved')
  await go(me, '/faq')
  await me.getByText('Do you train farmers on site?').waitFor()
})

await step('appearance settings restyle the store', async () => {
  await go(boss, '/admin/settings')
  await boss.getByRole('tab', { name: 'Appearance' }).or(boss.getByRole('button', { name: 'Appearance', exact: true })).first().click()
  await boss.getByLabel('Primary green').fill('#7c3aed')
  await boss.getByRole('button', { name: 'Save changes' }).click()
  await toast(boss, 'Settings saved')
  await me.waitForFunction(() => document.documentElement.style.getPropertyValue('--vr-primary') === '#7c3aed')
})

await step('a limited admin role cannot open other modules', async () => {
  await go(boss, '/admin/users')
  await boss.getByRole('button', { name: 'Add admin user' }).click()
  const dialog = boss.getByRole('dialog')
  await dialog.getByLabel('Name').fill('Order Tester')
  await dialog.getByLabel('Email').fill('order.tester@vidhai.example')
  await dialog.getByLabel('Role').selectOption('Order Manager')
  await dialog.getByLabel('Demo password').fill('Orders@123')
  await dialog.getByRole('button', { name: 'Save user' }).click()
  await toast(boss, 'Admin user saved')
  const limited = await adminTab('limited')
  await loginAdmin(limited, 'order.tester@vidhai.example', 'Orders@123')
  await go(limited, '/admin/orders')
  await heading(limited, 'Orders')
  await limited.goto(`${base}/admin/products`)
  await limited.getByText('Access restricted').waitFor()
  await limited.close()
})

await step('demo data can be exported, reset, imported and restored', async () => {
  await go(boss, '/admin/settings')
  await boss.getByRole('tab', { name: 'Demo Data Management' }).or(boss.getByRole('button', { name: 'Demo Data Management' })).first().click()
  const [download] = await Promise.all([boss.waitForEvent('download'), boss.getByRole('button', { name: 'Export JSON' }).click()])
  const file = `${shots}export.json`
  await download.saveAs(file)
  await boss.getByRole('button', { name: 'Reset', exact: true }).click()
  await boss.getByRole('dialog').getByRole('button', { name: 'Reset' }).click()
  await toast(boss, 'Demo database reset')
  assert((await db(boss)).orders.length === 0, 'reset kept orders')
  await boss.locator('input[type=file]').setInputFiles(file)
  await boss.getByRole('dialog').getByRole('button', { name: 'Import' }).click()
  await toast(boss, 'Database imported')
  assert((await db(boss)).orders.length >= 100, 'import did not bring orders back')
  await boss.getByRole('button', { name: 'Restore', exact: true }).click()
  await boss.getByRole('dialog').getByRole('button', { name: 'Restore' }).click()
  await toast(boss, 'Sample data restored')
  assert(!(await db(boss)).customers.some((c) => c.email === 'kavin.test@example.com'), 'restore kept new customer')
  rmSync(file)
})

await device.context.close()

await browser.close()
await new Promise((resolve) => server.httpServer.close(resolve))

// The corrupted-storage step logs a warning on purpose.
const unexpected = problems.filter((p) => !p.includes('Stored demo data was unreadable'))
if (unexpected.length) console.log(`\nBrowser problems (${unexpected.length}):\n${[...new Set(unexpected)].slice(0, 30).join('\n')}`)
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed}/${results.length} steps passed, ${unexpected.length} browser console/network problem(s).`)
process.exit(failed || unexpected.length ? 1 : 0)
