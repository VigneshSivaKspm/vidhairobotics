/** Domain models shared by the customer site and the admin panel. Dates are ISO strings. */

export type ID = string

export type Result<T> = { ok: true; data: T } | { ok: false; error: string }

export interface Variation {
  id: ID
  name: string
  sku: string
  /** Added to the product's selling and original price. */
  priceDelta: number
  stock: number
}

export interface SpecRow {
  label: string
  value: string
}

export interface Product {
  id: ID
  name: string
  slug: string
  sku: string
  categoryId: ID
  brandId: ID
  productType: string
  shortDescription: string
  description: string
  price: number
  originalPrice: number
  taxPercent: number
  images: string[]
  /** Product-level stock. When variations exist this is the sum of their stock. */
  stock: number
  lowStockThreshold: number
  variations: Variation[]
  highlights: string[]
  specs: SpecRow[]
  connectivity: string[]
  power: string
  sensors: string[]
  applications: string[]
  installation: string
  packageContents: string[]
  warranty: string
  /** Cached from approved reviews. */
  rating: number
  reviewCount: number
  tags: string[]
  featured: boolean
  bestSeller: boolean
  active: boolean
  seoTitle: string
  seoDescription: string
  createdAt: string
  updatedAt: string
}

export interface Category {
  id: ID
  name: string
  slug: string
  parentId: ID | null
  description: string
  image: string
  color: string
  order: number
  active: boolean
}

export interface Brand {
  id: ID
  name: string
  logo: string
  description: string
  active: boolean
}

export interface Address {
  id: ID
  label: 'Home' | 'Farm' | 'Office' | 'Other'
  fullName: string
  phone: string
  line1: string
  line2: string
  city: string
  district: string
  state: string
  pincode: string
  country: string
  isDefault: boolean
}

export interface Customer {
  id: ID
  name: string
  email: string
  phone: string
  /** Demo-only digest. NOT secure — real auth must use Firebase Authentication. */
  passwordDigest: string
  active: boolean
  addresses: Address[]
  notes: string
  orderCount: number
  registeredAt: string
}

export type OrderStatus =
  | 'Order Placed'
  | 'Confirmed'
  | 'Processing'
  | 'Packed'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled'
  | 'Returned'

export type PaymentMethod = 'cod' | 'upi' | 'card' | 'netbanking'
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded' | 'Partially Refunded'
export type DeliveryMethod = 'standard' | 'express'

export interface OrderItem {
  productId: ID
  variationId: ID | null
  name: string
  variationName: string
  sku: string
  slug: string
  image: string
  categoryId: ID
  unitPrice: number
  originalPrice: number
  quantity: number
  taxPercent: number
}

export interface Pricing {
  subtotal: number
  discount: number
  shipping: number
  tax: number
  taxInclusive: boolean
  total: number
}

export interface TimelineEntry {
  status: OrderStatus
  at: string
  note: string
  by: string
}

export interface Note {
  text: string
  at: string
  by: string
}

export interface Order {
  id: ID
  customerId: ID
  customer: { name: string; email: string; phone: string }
  billingAddress: Address
  shippingAddress: Address
  items: OrderItem[]
  pricing: Pricing
  couponCode: string | null
  deliveryMethod: DeliveryMethod
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  status: OrderStatus
  timeline: TimelineEntry[]
  adminNotes: Note[]
  shippingReference: string
  trackingNumber: string
  invoiceNumber: string
  stockRestored: boolean
  createdAt: string
}

export interface Payment {
  id: ID
  orderId: ID | null
  customerId: ID | null
  customerName: string
  method: PaymentMethod
  amount: number
  type: 'payment' | 'refund'
  status: 'Success' | 'Pending' | 'Failed' | 'Refunded'
  note: string
  createdAt: string
}

export type CouponType = 'percent' | 'fixed' | 'freeShipping'

export interface Coupon {
  id: ID
  code: string
  description: string
  type: CouponType
  value: number
  minOrder: number
  maxDiscount: number
  startDate: string
  expiryDate: string
  usageLimit: number
  usedCount: number
  active: boolean
}

export interface Review {
  id: ID
  productId: ID
  customerId: ID
  customerName: string
  rating: number
  title: string
  comment: string
  status: 'Pending' | 'Approved' | 'Rejected'
  createdAt: string
}

export interface CartItem {
  productId: ID
  variationId: ID | null
  quantity: number
}

export interface Cart {
  ownerId: ID
  items: CartItem[]
  couponCode: string | null
}

export interface ProductList {
  ownerId: ID
  productIds: ID[]
}

export type StockMovementType =
  | 'opening'
  | 'stock-in'
  | 'stock-out'
  | 'adjustment'
  | 'sale'
  | 'cancel-restock'
  | 'return-restock'

export interface InventoryTransaction {
  id: ID
  productId: ID
  variationId: ID | null
  type: StockMovementType
  quantity: number
  balanceAfter: number
  reference: string
  note: string
  actor: string
  createdAt: string
}

export interface ReturnRequest {
  id: ID
  type: 'cancellation' | 'return' | 'refund'
  orderId: ID
  customerId: ID
  customerName: string
  items: { productId: ID; variationId: ID | null; name: string; quantity: number }[]
  reason: string
  details: string
  status: 'Pending' | 'Approved' | 'Rejected'
  adminRemarks: string
  refundAmount: number
  refundStatus: 'Not Applicable' | 'Pending' | 'Completed'
  restocked: boolean
  createdAt: string
  resolvedAt: string | null
}

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed'
export type TicketPriority = 'Low' | 'Medium' | 'High'

export interface TicketMessage {
  author: 'customer' | 'admin'
  authorName: string
  text: string
  at: string
}

export interface SupportTicket {
  id: ID
  customerId: ID
  customerName: string
  orderId: ID | null
  category: string
  priority: TicketPriority
  subject: string
  status: TicketStatus
  messages: TicketMessage[]
  createdAt: string
  updatedAt: string
}

export interface Enquiry {
  id: ID
  name: string
  email: string
  phone: string
  subject: string
  message: string
  status: 'New' | 'In Progress' | 'Closed'
  remarks: string
  createdAt: string
}

export interface Banner {
  id: ID
  placement: 'hero' | 'promo'
  eyebrow: string
  title: string
  subtitle: string
  buttonText: string
  buttonLink: string
  secondaryText: string
  secondaryLink: string
  image: string
  theme: 'green' | 'blue' | 'amber' | 'lime' | 'teal' | 'violet'
  layout: 'split' | 'overlay' | 'compact'
  order: number
  active: boolean
}

export interface Faq {
  id: ID
  question: string
  answer: string
  category: string
  order: number
  onHomepage: boolean
  active: boolean
}

export type PageSlug =
  | 'about'
  | 'privacy-policy'
  | 'terms-and-conditions'
  | 'shipping-policy'
  | 'cancellation-policy'
  | 'return-policy'

export interface WebsitePage {
  id: ID
  slug: PageSlug
  title: string
  /** Plain text; lines starting with "## " are headings and "- " are bullets. */
  content: string
  updatedAt: string
}

export type SectionKey =
  | 'hero'
  | 'highlights'
  | 'categories'
  | 'featured'
  | 'solutions'
  | 'newArrivals'
  | 'technology'
  | 'howItWorks'
  | 'promos'
  | 'bestSellers'
  | 'testimonials'
  | 'faq'
  | 'newsletter'

export interface HomeSection {
  id: SectionKey
  visible: boolean
  title: string
  description: string
  buttonText: string
  buttonLink: string
  order: number
}

export interface Announcement {
  id: ID
  text: string
  active: boolean
}

export interface Testimonial {
  id: ID
  name: string
  location: string
  rating: number
  quote: string
}

export interface HomeContent {
  announcements: Announcement[]
  sections: HomeSection[]
  featuredCategoryIds: ID[]
  testimonials: Testimonial[]
}

export type Role = 'Super Admin' | 'Catalogue Manager' | 'Order Manager' | 'Customer Support Executive'

export type Permission =
  | 'dashboard'
  | 'products'
  | 'categories'
  | 'brands'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'payments'
  | 'refunds'
  | 'invoices'
  | 'coupons'
  | 'banners'
  | 'reviews'
  | 'enquiries'
  | 'support'
  | 'reports'
  | 'content'
  | 'faq'
  | 'users'
  | 'notifications'
  | 'settings'

export interface AdminUser {
  id: ID
  name: string
  email: string
  passwordDigest: string
  role: Role
  permissions: Permission[]
  active: boolean
  createdAt: string
  lastLogin: string | null
}

export interface AdminNotification {
  id: ID
  type: 'order' | 'stock' | 'enquiry' | 'return' | 'review' | 'ticket'
  title: string
  message: string
  link: string
  read: boolean
  createdAt: string
}

export interface ActivityLog {
  id: ID
  actor: string
  action: string
  createdAt: string
}

export interface Settings {
  general: {
    businessName: string
    logo: string
    tagline: string
    email: string
    phone: string
    website: string
    address: string
  }
  social: { facebook: string; instagram: string; youtube: string; linkedin: string; twitter: string }
  footer: { about: string; copyright: string }
  seo: { title: string; description: string }
  store: {
    currency: 'INR'
    taxEnabled: boolean
    taxInclusive: boolean
    defaultTaxPercent: number
    lowStockThreshold: number
    orderPrefix: string
    invoicePrefix: string
  }
  shipping: {
    standardFee: number
    expressFee: number
    freeThreshold: number
    expressEnabled: boolean
    regions: string[]
  }
  payment: {
    codEnabled: boolean
    onlineEnabled: boolean
    upi: boolean
    card: boolean
    netbanking: boolean
  }
  notifications: { newOrder: boolean; lowStock: boolean; enquiry: boolean; returns: boolean }
  appearance: { primary: string; forest: string; lime: string; tech: string; accent: string }
}

export interface Subscriber {
  id: ID
  email: string
  createdAt: string
}

/** Every persisted collection. Array collections map 1:1 to future Firestore collections. */
export interface Collections {
  products: Product[]
  categories: Category[]
  brands: Brand[]
  customers: Customer[]
  orders: Order[]
  payments: Payment[]
  coupons: Coupon[]
  reviews: Review[]
  wishlists: ProductList[]
  compareLists: ProductList[]
  recentlyViewed: ProductList[]
  carts: Cart[]
  inventory: InventoryTransaction[]
  returns: ReturnRequest[]
  tickets: SupportTicket[]
  enquiries: Enquiry[]
  banners: Banner[]
  faqs: Faq[]
  pages: WebsitePage[]
  adminUsers: AdminUser[]
  notifications: AdminNotification[]
  activity: ActivityLog[]
  subscribers: Subscriber[]
}

export interface Database extends Collections {
  home: HomeContent
  settings: Settings
}
