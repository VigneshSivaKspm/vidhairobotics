import type { OrderStatus, PaymentMethod, Permission, Role } from '../types'

export const DB_KEY = 'vidhai.db'
export const DB_VERSION = 1
export const CUSTOMER_SESSION_KEY = 'vidhai.session.customer'
export const ADMIN_SESSION_KEY = 'vidhai.session.admin'
export const GUEST_ID = 'guest'
export const MAX_COMPARE = 4
export const MAX_IMAGE_UPLOAD_BYTES = 2 * 1024 * 1024

export const DEMO_CUSTOMER = { email: 'farmer@example.com', password: 'Demo@123' }
export const DEMO_ADMIN = { email: 'admin@vidhai.example', password: 'Admin@123' }

export const ORDER_FLOW: OrderStatus[] = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
]

export const ORDER_STATUSES: OrderStatus[] = [...ORDER_FLOW, 'Cancelled', 'Returned']

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: 'Cash on Delivery',
  upi: 'UPI (simulated)',
  card: 'Credit / Debit Card (simulated)',
  netbanking: 'Net Banking (simulated)',
}

export const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana',
  'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana',
  'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi', 'Jammu and Kashmir', 'Puducherry',
]

export const PERMISSIONS: { key: Permission; label: string }[] = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'products', label: 'Products' },
  { key: 'categories', label: 'Categories' },
  { key: 'brands', label: 'Brands' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'orders', label: 'Orders' },
  { key: 'customers', label: 'Customers' },
  { key: 'payments', label: 'Payments' },
  { key: 'refunds', label: 'Returns & Refunds' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'coupons', label: 'Coupons' },
  { key: 'banners', label: 'Banners' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'enquiries', label: 'Enquiries' },
  { key: 'support', label: 'Support Tickets' },
  { key: 'reports', label: 'Reports' },
  { key: 'content', label: 'Website Content' },
  { key: 'faq', label: 'FAQs' },
  { key: 'users', label: 'Admin Users' },
  { key: 'notifications', label: 'Notifications' },
  { key: 'settings', label: 'Settings' },
]

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  'Super Admin': PERMISSIONS.map((p) => p.key),
  'Catalogue Manager': ['dashboard', 'products', 'categories', 'brands', 'inventory', 'reviews', 'banners', 'notifications'],
  'Order Manager': ['dashboard', 'orders', 'customers', 'payments', 'refunds', 'invoices', 'inventory', 'reports', 'notifications'],
  'Customer Support Executive': ['dashboard', 'customers', 'orders', 'enquiries', 'support', 'reviews', 'faq', 'notifications'],
}

export const SENSOR_OPTIONS = ['Soil Moisture', 'Soil Temperature', 'Soil pH', 'EC', 'NPK', 'Air Temperature', 'Humidity', 'Rainfall', 'Wind', 'Water Level', 'Flow', 'Current', 'Voltage', 'Light']
export const CONNECTIVITY_OPTIONS = ['Wi-Fi', 'GSM', '4G LTE', 'LoRa', 'Bluetooth', 'RS485', 'Zigbee', 'Wired', 'None']
export const TICKET_CATEGORIES = ['Order & Delivery', 'Installation Help', 'Device Setup', 'Payment', 'Return & Refund', 'Product Query', 'Other']
export const ENQUIRY_SUBJECTS = ['Product information', 'Installation support', 'Bulk / cooperative order', 'Dealership enquiry', 'Order help', 'Other']
export const RETURN_REASONS = ['Damaged on arrival', 'Not working as expected', 'Wrong item received', 'No longer needed', 'Ordered by mistake', 'Delivery delayed', 'Other']

export const RETURN_WINDOW_DAYS = 15
