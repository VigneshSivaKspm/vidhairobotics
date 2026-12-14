/** Deterministic demo data. All people, contacts, products and transactions are fictional. */
import type {
  Address, AdminUser, Brand, Category, Collections, Coupon, Customer, Database, Enquiry, InventoryTransaction,
  Order, OrderStatus, Payment, PaymentMethod, Product, ReturnRequest, Review, SupportTicket,
} from '@/types'
import { BRAND_SEEDS, CATEGORY_SEEDS, PRODUCT_SEEDS } from './mock/catalog'
import { DEFAULT_SETTINGS, SEED_BANNERS, SEED_FAQS, SEED_HOME, SEED_PAGES } from './mock/content'
import { DEMO_ADMIN, DEMO_CUSTOMER, ORDER_FLOW, ROLE_PERMISSIONS, TICKET_CATEGORIES } from '@/constants'
import { demoDigest, slugify, toDateInput } from '@/utils/format'
import { computePricing } from '@/utils/pricing'

const DAY = 86_400_000
const HOUR = 3_600_000

function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST = ['Arjun', 'Priya', 'Karthik', 'Sunita', 'Harpreet', 'Lakshmi', 'Ramesh', 'Anjali', 'Vikram', 'Meena', 'Suresh', 'Kavitha', 'Imran', 'Deepa', 'Ganesh', 'Pooja', 'Manoj', 'Revathi', 'Sandeep', 'Nirmala', 'Ashok', 'Divya', 'Prakash', 'Shanthi', 'Rahul']
const LAST = ['Kumar', 'Patil', 'Raman', 'Singh', 'Reddy', 'Sharma', 'Naidu', 'Yadav', 'Iyer', 'Gowda', 'Das', 'Joshi', 'Pillai', 'Verma', 'Selvam']
const PLACES: [string, string, string, string][] = [
  ['Pollachi', 'Coimbatore', 'Tamil Nadu', '642001'], ['Niphad', 'Nashik', 'Maharashtra', '422303'], ['Khanna', 'Ludhiana', 'Punjab', '141401'],
  ['Kadiri', 'Anantapur', 'Andhra Pradesh', '515591'], ['Karnal', 'Karnal', 'Haryana', '132001'], ['Hunsur', 'Mysuru', 'Karnataka', '571105'],
  ['Sangrur', 'Sangrur', 'Punjab', '148001'], ['Dindigul', 'Dindigul', 'Tamil Nadu', '624001'], ['Anand', 'Anand', 'Gujarat', '388001'],
  ['Palakkad', 'Palakkad', 'Kerala', '678001'], ['Siddipet', 'Siddipet', 'Telangana', '502103'], ['Sehore', 'Sehore', 'Madhya Pradesh', '466001'],
]
const STREETS = ['12 Temple Street', 'Plot 8, Canal Road', 'Near Panchayat Office', '45 Market Road', 'Green Acres Farm', 'House 3, Mill Lane']

export function createSeedDatabase(now = Date.now()): Database {
  const rnd = prng(20260101)
  const int = (min: number, max: number) => min + Math.floor(rnd() * (max - min + 1))
  const pick = <T>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!
  const iso = (t: number) => new Date(Math.min(t, now)).toISOString()
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  const settings = structuredClone(DEFAULT_SETTINGS)

  const categories: Category[] = CATEGORY_SEEDS.map((c, i) => ({
    id: `cat${pad(i + 1)}`, name: c.name, slug: c.slug, parentId: null, description: c.description, color: c.color, order: i + 1, active: true,
    image: `/images/products/${slugify(PRODUCT_SEEDS.find((p) => p.cat === i)!.name)}-cut.svg`,
  }))

  const brands: Brand[] = BRAND_SEEDS.map((b, i) => ({ id: `brand${i + 1}`, name: b.name, description: b.description, logo: `/images/brand/${slugify(b.name)}.svg`, active: true }))

  const lowStock: Record<string, number> = { 'Dual-Depth Soil Moisture Sensor': 5, 'Borewell Water Level Monitor': 3, 'Seed Sowing Robot Kit': 4, 'Solar Insect Trap': 6, 'Smart Rain Detection Sensor': 0, 'Crop Monitoring Drone Kit': 0 }
  const arrivals = [30, 20, 34, 29, 27, 17, 8, 23]

  const products: Product[] = PRODUCT_SEEDS.map((s, i) => {
    const cat = CATEGORY_SEEDS[s.cat]!
    const slug = slugify(s.name)
    const sku = `VR-${cat.slug.split('-').map((w) => w[0]).join('').toUpperCase()}-${pad(i + 1, 3)}`
    const target = lowStock[s.name] ?? int(14, 70)
    const variations = (s.variations ?? []).map(([name, delta], v) => ({
      id: `p${pad(i + 1)}-v${v + 1}`, name, sku: `${sku}-${v + 1}`, priceDelta: delta,
      stock: Math.floor(target / s.variations!.length) + (v === 0 ? target % s.variations!.length : 0),
    }))
    const rank = arrivals.indexOf(i)
    const created = now - (rank >= 0 ? (rank + 1) * 3 * DAY : int(60, 280) * DAY)
    return {
      id: `p${pad(i + 1)}`, name: s.name, slug, sku, categoryId: `cat${pad(s.cat + 1)}`, brandId: `brand${s.brand + 1}`, productType: s.type,
      shortDescription: s.short,
      description: `${s.short}\n\nThe ${s.name} is designed for ${cat.applications.join(', ').toLowerCase()}. ${cat.description} It is built for everyday farm conditions and can be combined with other devices in this catalogue as your needs grow.\n\nThis is a sample product with illustrative specifications for demonstration.`,
      price: s.price, originalPrice: s.mrp, taxPercent: 18,
      images: [1, 2, 3].map((n) => `/images/products/${slug}-${n}.svg`),
      stock: target, lowStockThreshold: settings.store.lowStockThreshold, variations,
      highlights: s.highlights, specs: [...s.specs.map(([label, value]) => ({ label, value })), { label: 'Connectivity', value: s.conn.join(', ') }, { label: 'Power', value: s.power }],
      connectivity: s.conn, power: s.power, sensors: s.sensors, applications: cat.applications,
      installation: cat.installation, packageContents: s.pack,
      warranty: `${s.type === 'Accessory' ? '6 months' : s.type === 'Robot' ? '6 months' : '12 months'} limited demo warranty against manufacturing defects. Illustrative terms only.`,
      rating: 0, reviewCount: 0,
      tags: [...new Set([s.type.toLowerCase(), ...cat.slug.split('-'), ...s.conn.filter((c) => c !== 'None').map((c) => c.toLowerCase())])],
      featured: !!s.featured, bestSeller: !!s.best, active: true,
      seoTitle: `${s.name} | Vidhai Robotics`, seoDescription: s.short,
      createdAt: iso(created), updatedAt: iso(created),
    }
  })

  /* ---------- customers ---------- */
  const address = (id: string, name: string, phone: string, place: number, label: Address['label'], isDefault: boolean): Address => {
    const [city, district, state, pincode] = PLACES[place % PLACES.length]!
    return { id, label, fullName: name, phone, line1: STREETS[place % STREETS.length]!, line2: '', city, district, state, pincode, country: 'India', isDefault }
  }
  const customers: Customer[] = Array.from({ length: 50 }, (_, i) => {
    const name = i === 0 ? 'Murugan Selvam' : `${FIRST[i % FIRST.length]} ${LAST[(i * 7 + 3) % LAST.length]}`
    const phone = `+91 90000 ${pad(i + 1, 5)}`
    const addresses = [address(`addr${i + 1}a`, name, phone, i, i % 3 === 0 ? 'Farm' : 'Home', true)]
    if (i === 0 || i % 6 === 0) addresses.push(address(`addr${i + 1}b`, name, phone, i + 4, 'Farm', false))
    return {
      id: `cus${pad(i + 1, 3)}`, name, phone, email: i === 0 ? DEMO_CUSTOMER.email : `${slugify(name).replace('-', '.')}${i}@example.com`,
      passwordDigest: demoDigest(DEMO_CUSTOMER.password), active: i % 17 !== 16, addresses,
      notes: i === 0 ? 'Demo account used for walkthroughs.' : '', orderCount: 0,
      registeredAt: iso(now - (i === 0 ? 300 : i < 8 ? int(1, 25) : int(20, 300)) * DAY),
    }
  })

  /* ---------- orders and payments ---------- */
  const coupons: Coupon[] = (
    [
      ['VIDHAI10', '10% off your order', 'percent', 10, 0, 2000, -200, 365, 0, true],
      ['FARM500', '₹500 off orders of ₹5,000 or more', 'fixed', 500, 5000, 0, -200, 365, 0, true],
      ['FREESHIP', 'Free standard shipping', 'freeShipping', 0, 0, 0, -200, 365, 0, true],
      ['WELCOME200', '₹200 off orders above ₹1,500', 'fixed', 200, 1500, 0, -120, 180, 500, true],
      ['MONSOON15', '15% off monsoon season offer', 'percent', 15, 3000, 1500, -180, -60, 300, true],
      ['KHARIF5', '5% off kharif essentials', 'percent', 5, 0, 750, -150, 90, 0, true],
      ['SOLAR1000', '₹1,000 off orders above ₹10,000', 'fixed', 1000, 10000, 0, -30, 60, 100, true],
      ['GROW20', '20% off, limited use', 'percent', 20, 8000, 2500, -10, 30, 25, true],
      ['RABI2027', 'Upcoming rabi season offer', 'percent', 12, 2000, 1200, 20, 120, 200, true],
      ['STAFF25', 'Internal test code (disabled)', 'percent', 25, 0, 0, -100, 200, 10, false],
    ] as const
  ).map(([code, description, type, value, minOrder, maxDiscount, start, end, usageLimit, active], i) => ({
    id: `cpn${i + 1}`, code, description, type, value, minOrder, maxDiscount, usageLimit, usedCount: 0, active,
    startDate: toDateInput(new Date(now + start * DAY)), expiryDate: toDateInput(new Date(now + end * DAY)),
  }))

  const sellable = products.filter((p) => p.stock > 0)
  const orders: Order[] = []
  const payments: Payment[] = []
  // Ages in days, oldest first. The tail gives the dashboard activity for today and this week.
  const ages = Array.from({ length: 100 }, (_, i) => (i >= 96 ? (99 - i) * 0.09 : i >= 78 ? (96 - i) * 0.72 : 14 + Math.pow((78 - i) / 78, 1.5) * 225))

  ages.forEach((age, i) => {
    const demoOrder = [40, 66, 84, 92, 97].includes(i)
    const customer = demoOrder ? customers[0]! : customers[1 + ((i * 13 + int(0, 6)) % 49)]!
    const created = now - age * DAY - HOUR / 3
    const chosen = new Map<string, Product>()
    for (let n = int(1, rnd() > 0.7 ? 3 : 2); n > 0; n--) {
      const p = rnd() > 0.45 ? pick(sellable.filter((x) => x.bestSeller || x.featured)) : pick(sellable)
      chosen.set(p.id, p)
    }
    const items = [...chosen.values()].map((p) => {
      const v = p.variations.length ? pick(p.variations) : null
      return {
        productId: p.id, variationId: v?.id ?? null, name: p.name, variationName: v?.name ?? '', sku: v?.sku ?? p.sku, slug: p.slug, image: p.images[0]!,
        categoryId: p.categoryId, unitPrice: p.price + (v?.priceDelta ?? 0), originalPrice: p.originalPrice + (v?.priceDelta ?? 0),
        quantity: p.price < 3000 ? int(1, 3) : 1, taxPercent: p.taxPercent,
      }
    })

    let status: OrderStatus
    if (age < 0.5) status = 'Order Placed'
    else if (age < 2) status = pick(['Order Placed', 'Confirmed'] as const)
    else if (age < 4) status = pick(['Confirmed', 'Processing', 'Packed'] as const)
    else if (age < 8) status = pick(['Packed', 'Shipped', 'Out for Delivery', 'Delivered'] as const)
    else status = rnd() < 0.09 ? 'Cancelled' : 'Delivered'
    if (i === 92) status = 'Processing'
    if (i === 84) status = 'Delivered'

    const method: PaymentMethod = pick(['cod', 'cod', 'upi', 'upi', 'card', 'netbanking'] as const)
    const subtotal = items.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
    let coupon: Coupon | null = null
    if (rnd() < 0.28) {
      const c = pick([coupons[0]!, coupons[2]!, coupons[1]!, coupons[3]!])
      if (subtotal >= c.minOrder) coupon = c
    }
    const delivery = rnd() < 0.15 ? 'express' : 'standard'
    const pricing = computePricing(items, settings, coupon, delivery)

    const reached = status === 'Cancelled' ? 0 : ORDER_FLOW.indexOf(status)
    const span = Math.min(now - created, 6 * DAY)
    const timeline = ORDER_FLOW.slice(0, reached + 1).map((s, k) => ({ status: s, at: iso(created + (span * k) / 7), note: k === 0 ? 'Order received.' : '', by: k === 0 ? customer.name : 'Demo Admin' }))
    if (status === 'Cancelled') timeline.push({ status: 'Cancelled', at: iso(created + DAY), note: 'Cancelled at customer request.', by: 'Demo Admin' })
    if (coupon && status !== 'Cancelled') coupon.usedCount++

    const failed = status === 'Cancelled' && method !== 'cod' && i % 2 === 0
    const paid = method === 'cod' ? status === 'Delivered' : !failed
    const id = `VR-${10001 + i}`
    orders.push({
      id, customerId: customer.id, customer: { name: customer.name, email: customer.email, phone: customer.phone },
      billingAddress: customer.addresses[0]!, shippingAddress: customer.addresses[0]!, items, pricing, couponCode: coupon?.code ?? null,
      deliveryMethod: delivery, paymentMethod: method, status, timeline,
      paymentStatus: failed ? 'Failed' : status === 'Cancelled' && paid ? 'Refunded' : paid ? 'Paid' : 'Pending',
      adminNotes: i % 11 === 0 ? [{ text: 'Customer prefers a call before delivery.', at: iso(created + HOUR), by: 'Demo Admin' }] : [],
      shippingReference: reached >= 4 ? `SHP-${50000 + i}` : '', trackingNumber: reached >= 4 ? `DEMOTRK${730000 + i}` : '',
      invoiceNumber: `INV-${new Date(created).getFullYear()}-${pad(i + 1, 4)}`, stockRestored: status === 'Cancelled', createdAt: iso(created),
    })
    customer.orderCount++
    if (Date.parse(customer.registeredAt) > created) customer.registeredAt = iso(created - DAY)
    const base = { orderId: id, customerId: customer.id, customerName: customer.name, method, amount: pricing.total }
    payments.push({
      ...base, id: `TXN${900001 + payments.length}`, type: 'payment', createdAt: iso(created),
      status: failed ? 'Failed' : paid ? 'Success' : 'Pending', note: failed ? 'Simulated gateway failure.' : method === 'cod' ? 'Cash on delivery.' : 'Simulated online payment.',
    })
    if (status === 'Cancelled' && paid) payments.push({ ...base, id: `TXN${900001 + payments.length}`, type: 'refund', status: 'Refunded', note: 'Simulated refund for cancelled order.', createdAt: iso(created + 2 * DAY) })
  })

  /* ---------- returns ---------- */
  const returns: ReturnRequest[] = []
  const request = (o: Order, type: ReturnRequest['type'], status: ReturnRequest['status'], reason: string) => {
    const at = Math.min(now - HOUR, Date.parse(o.timeline[o.timeline.length - 1]!.at) + DAY)
    returns.push({
      id: `RR-${2001 + returns.length}`, type, orderId: o.id, customerId: o.customerId, customerName: o.customer.name, reason,
      items: o.items.map((l) => ({ productId: l.productId, variationId: l.variationId, name: l.name, quantity: l.quantity })),
      details: 'Sample request created for demonstration.', status,
      adminRemarks: status === 'Approved' ? 'Verified and approved.' : status === 'Rejected' ? 'Outside the return conditions.' : '',
      refundAmount: o.pricing.total,
      refundStatus: status === 'Approved' && o.paymentStatus !== 'Failed' ? (type === 'cancellation' && o.paymentMethod === 'cod' ? 'Not Applicable' : 'Completed') : status === 'Pending' ? 'Pending' : 'Not Applicable',
      restocked: status === 'Approved', createdAt: iso(at), resolvedAt: status === 'Pending' ? null : iso(at + DAY),
    })
  }
  const delivered = orders.filter((o) => o.status === 'Delivered').reverse()
  orders.filter((o) => o.status === 'Cancelled').slice(0, 2).forEach((o) => request(o, 'cancellation', 'Approved', 'Ordered by mistake'))
  orders.filter((o) => o.status === 'Confirmed' || o.status === 'Processing').slice(0, 2).forEach((o) => request(o, 'cancellation', 'Pending', 'No longer needed'))
  delivered.slice(1, 4).forEach((o, k) => request(o, 'return', 'Pending', ['Damaged on arrival', 'Not working as expected', 'Wrong item received'][k]!))
  delivered.slice(8, 10).forEach((o) => {
    request(o, 'return', 'Approved', 'Damaged on arrival')
    o.status = 'Returned'
    o.stockRestored = true
    o.paymentStatus = 'Refunded'
    o.timeline.push({ status: 'Returned', at: returns[returns.length - 1]!.resolvedAt!, note: 'Return approved.', by: 'Demo Admin' })
    payments.push({ id: `TXN${900001 + payments.length}`, orderId: o.id, customerId: o.customerId, customerName: o.customer.name, method: o.paymentMethod, amount: o.pricing.total, type: 'refund', status: 'Refunded', note: 'Simulated refund for return.', createdAt: returns[returns.length - 1]!.resolvedAt! })
  })
  delivered.slice(12, 13).forEach((o) => request(o, 'return', 'Rejected', 'Other'))

  /* ---------- inventory history ---------- */
  const inventory: InventoryTransaction[] = []
  for (const p of products) {
    const lines = p.variations.length ? p.variations.map((v) => ({ variationId: v.id as string | null, stock: v.stock })) : [{ variationId: null, stock: p.stock }]
    for (const line of lines) {
      const sales = orders.filter((o) => !o.stockRestored).flatMap((o) => o.items.filter((l) => l.productId === p.id && l.variationId === line.variationId).map((l) => ({ o, q: l.quantity })))
      let balance = line.stock + sales.reduce((s, x) => s + x.q, 0)
      const base = { productId: p.id, variationId: line.variationId }
      const first = sales.length ? Date.parse(sales[0]!.o.createdAt) : now - 200 * DAY
      inventory.push({ ...base, id: `inv-o-${p.id}-${line.variationId ?? 'x'}`, type: 'opening', quantity: balance, balanceAfter: balance, reference: 'Opening stock', note: '', actor: 'System', createdAt: iso(Math.min(Date.parse(p.createdAt), first - DAY)) })
      for (const { o, q } of sales) {
        balance -= q
        inventory.push({ ...base, id: `inv-s-${o.id}-${p.id}`, type: 'sale', quantity: -q, balanceAfter: balance, reference: o.id, note: '', actor: o.customer.name, createdAt: o.createdAt })
      }
    }
  }

  /* ---------- reviews ---------- */
  const praise: [number, string, string][] = [
    [5, 'Does the job well', 'Installed it last month and it has been reliable. The instructions were clear.'],
    [4, 'Good value', 'Works as described. I would like a longer cable, otherwise happy.'],
    [5, 'Very useful on our farm', 'Saves a lot of walking to the field. My family can use it easily.'],
    [4, 'Solid build', 'Feels sturdy and has handled sun and rain so far.'],
    [3, 'Decent, needs patience', 'Setup took some time because of network coverage in our village.'],
    [5, 'Recommended', 'Readings are consistent and the alerts are helpful.'],
  ]
  const reviews: Review[] = Array.from({ length: 60 }, (_, i) => {
    const p = i < 36 ? products[i]! : products[[0, 3, 12, 30, 23, 14, 6, 9][i % 8]!]!
    const c = customers[1 + ((i * 11) % 49)]!
    const [rating, title, comment] = praise[(i * 5 + int(0, 3)) % praise.length]!
    const status: Review['status'] = i >= 36 && i % 7 === 0 ? 'Pending' : i >= 36 && i % 13 === 0 ? 'Rejected' : 'Approved'
    return { id: `rev${pad(i + 1, 3)}`, productId: p.id, customerId: c.id, customerName: c.name, rating, title, comment, status, createdAt: iso(now - (status === 'Pending' ? int(1, 8) : int(9, 160)) * DAY) }
  })
  for (const p of products) {
    const approved = reviews.filter((r) => r.productId === p.id && r.status === 'Approved')
    p.reviewCount = approved.length
    p.rating = approved.length ? Math.round((approved.reduce((s, r) => s + r.rating, 0) / approved.length) * 10) / 10 : 0
  }

  /* ---------- support ---------- */
  const subjects = ['Delivery timing for my order', 'Help wiring the pump controller', 'Sensor not pairing with gateway', 'Invoice copy required', 'Question about return', 'Which valve size do I need?', 'App shows offline', 'Change delivery address']
  const tickets: SupportTicket[] = Array.from({ length: 15 }, (_, i) => {
    const o = orders[i === 0 ? 92 : i === 1 ? 84 : 99 - i * 5]!
    const status = (['Open', 'In Progress', 'Resolved', 'Closed'] as const)[i < 5 ? 0 : i < 8 ? 1 : i < 12 ? 2 : 3]
    const at = Math.min(now - (i + 1) * DAY, now)
    const messages: SupportTicket['messages'] = [{ author: 'customer', authorName: o.customer.name, text: `${subjects[i % 8]}. Could you please help?`, at: iso(at) }]
    if (status !== 'Open') messages.push({ author: 'admin', authorName: 'Demo Support', text: 'Thanks for reaching out. We have checked your details and shared the steps to follow.', at: iso(at + 3 * HOUR) })
    return {
      id: `TKT-${3001 + i}`, customerId: o.customerId, customerName: o.customer.name, orderId: o.id, category: TICKET_CATEGORIES[[0, 1, 2, 3, 4, 5, 2, 0][i % 8]!]!,
      priority: (['Medium', 'High', 'Low'] as const)[i % 3]!, subject: subjects[i % 8]!, status, messages, createdAt: iso(at), updatedAt: messages[messages.length - 1]!.at,
    }
  })

  const enquiryText: [string, string][] = [
    ['Product information', 'Does the weather station work without Wi-Fi? Our field has only mobile coverage.'],
    ['Installation support', 'Do you provide on-site installation for drip automation in my district?'],
    ['Bulk / cooperative order', 'Our farmer group of 25 members is interested in soil sensors. Please share options.'],
    ['Dealership enquiry', 'I run an agri-input shop and would like to know about stocking your devices.'],
    ['Order help', 'Can I add one more sensor to my recent order?'],
  ]
  const enquiries: Enquiry[] = Array.from({ length: 20 }, (_, i) => {
    const name = `${FIRST[(i * 3 + 5) % FIRST.length]} ${LAST[(i * 4 + 1) % LAST.length]}`
    const [subject, message] = enquiryText[i % 5]!
    const status = i < 6 ? 'New' : i < 11 ? 'In Progress' : 'Closed'
    return { id: `ENQ-${4001 + i}`, name, email: `${slugify(name)}.enq${i}@example.net`, phone: `+91 90001 ${pad(i + 1, 5)}`, subject, message, status, remarks: status === 'New' ? '' : 'Shared details by email (demo).', createdAt: iso(now - (i * 2.3 + 0.1) * DAY) }
  })

  const admin = (i: number, name: string, email: string, role: AdminUser['role']): AdminUser => ({ id: `adm${i}`, name, email, role, permissions: [...ROLE_PERMISSIONS[role]], passwordDigest: demoDigest(DEMO_ADMIN.password), active: true, createdAt: iso(now - 250 * DAY), lastLogin: null })

  const collections: Collections = {
    products, categories, brands, customers, orders: orders.reverse(), payments: payments.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), coupons,
    reviews: reviews.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    wishlists: [{ ownerId: 'cus001', productIds: ['p01', 'p13'] }], compareLists: [], recentlyViewed: [], carts: [],
    inventory: inventory.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), returns: returns.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    tickets, enquiries, banners: structuredClone(SEED_BANNERS), faqs: structuredClone(SEED_FAQS), pages: structuredClone(SEED_PAGES),
    adminUsers: [
      admin(1, 'Demo Super Admin', DEMO_ADMIN.email, 'Super Admin'),
      admin(2, 'Catalogue Demo', 'catalogue@vidhai.example', 'Catalogue Manager'),
      admin(3, 'Orders Demo', 'orders@vidhai.example', 'Order Manager'),
      admin(4, 'Support Demo', 'support@vidhai.example', 'Customer Support Executive'),
    ],
    notifications: [
      { id: 'n1', type: 'order', title: 'New order received', message: `${orders[0]!.id} from ${orders[0]!.customer.name}`, link: `/admin/orders/${orders[0]!.id}`, read: false, createdAt: orders[0]!.createdAt },
      { id: 'n2', type: 'stock', title: 'Out of stock', message: 'Smart Rain Detection Sensor has no stock left.', link: '/admin/inventory', read: false, createdAt: iso(now - 5 * HOUR) },
      { id: 'n3', type: 'enquiry', title: 'New enquiry', message: `${enquiries[0]!.name}: ${enquiries[0]!.subject}`, link: '/admin/enquiries', read: false, createdAt: enquiries[0]!.createdAt },
      { id: 'n4', type: 'return', title: 'Return requested', message: 'A customer has requested a return.', link: '/admin/refunds', read: true, createdAt: iso(now - 2 * DAY) },
    ],
    activity: [{ id: 'act1', actor: 'System', action: 'Demo database initialised with sample data', createdAt: iso(now) }],
    subscribers: [],
  }
  return { ...collections, home: structuredClone(SEED_HOME), settings }
}
