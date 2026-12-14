import {
  BadgePercent, BarChart3, Bell, Boxes, ClipboardList, CreditCard, FileText, HelpCircle, Home, Image, LayoutDashboard, LifeBuoy, Mail, Package, ReceiptText,
  Settings, Shapes, Star, Tags, Undo2, UserCog, UserRound, Users, type LucideIcon,
} from 'lucide-react'
import type { Permission } from '@/types'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  permission: Permission | null
}

export const ADMIN_NAV: { section: string; items: NavItem[] }[] = [
  { section: 'Overview', items: [{ to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard, permission: 'dashboard' }] },
  {
    section: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package, permission: 'products' },
      { to: '/admin/categories', label: 'Categories', icon: Shapes, permission: 'categories' },
      { to: '/admin/brands', label: 'Brands', icon: Tags, permission: 'brands' },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes, permission: 'inventory' },
    ],
  },
  {
    section: 'Sales',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList, permission: 'orders' },
      { to: '/admin/customers', label: 'Customers', icon: Users, permission: 'customers' },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard, permission: 'payments' },
      { to: '/admin/refunds', label: 'Returns & Refunds', icon: Undo2, permission: 'refunds' },
      { to: '/admin/invoices', label: 'Invoices', icon: ReceiptText, permission: 'invoices' },
    ],
  },
  {
    section: 'Marketing',
    items: [
      { to: '/admin/coupons', label: 'Coupons', icon: BadgePercent, permission: 'coupons' },
      { to: '/admin/banners', label: 'Promotional Banners', icon: Image, permission: 'banners' },
      { to: '/admin/reviews', label: 'Reviews & Ratings', icon: Star, permission: 'reviews' },
    ],
  },
  {
    section: 'Customer Support',
    items: [
      { to: '/admin/enquiries', label: 'Enquiries', icon: Mail, permission: 'enquiries' },
      { to: '/admin/support', label: 'Support Tickets', icon: LifeBuoy, permission: 'support' },
    ],
  },
  { section: 'Analytics', items: [{ to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, permission: 'reports' }] },
  {
    section: 'Website Management',
    items: [
      { to: '/admin/content', label: 'Homepage Content', icon: Home, permission: 'content' },
      { to: '/admin/content/pages', label: 'Website Pages', icon: FileText, permission: 'content' },
      { to: '/admin/faq', label: 'FAQs', icon: HelpCircle, permission: 'faq' },
    ],
  },
  {
    section: 'Administration',
    items: [
      { to: '/admin/users', label: 'Admin Users', icon: UserCog, permission: 'users' },
      { to: '/admin/notifications', label: 'Notifications', icon: Bell, permission: 'notifications' },
      { to: '/admin/settings', label: 'Settings', icon: Settings, permission: 'settings' },
      { to: '/admin/profile', label: 'My Profile', icon: UserRound, permission: null },
    ],
  },
]
