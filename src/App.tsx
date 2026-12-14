import { lazy, Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Toaster, toast } from 'sonner'
import { ConfirmHost } from '@/components/ui/ConfirmHost'
import { PageSkeleton } from '@/components/ui'
import { health } from '@/data/database'
import { useSettings } from '@/hooks/useData'
import CustomerLayout from '@/layouts/CustomerLayout'
import NotFound from '@/pages/NotFound'

/** Route-level code splitting for modules with named exports. */
function page<M>(load: () => Promise<M>, name: keyof M) {
  return lazy(async () => ({ default: (await load())[name] as ComponentType }))
}

const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))

const Home = lazy(() => import('@/pages/customer/Home'))
const Shop = lazy(() => import('@/pages/customer/Shop'))
const browse = () => import('@/pages/customer/Browse')
const Categories = page(browse, 'Categories')
const Solutions = page(browse, 'Solutions')
const Product = lazy(() => import('@/pages/customer/Product'))
const lists = () => import('@/pages/customer/Lists')
const Compare = page(lists, 'Compare')
const Wishlist = page(lists, 'Wishlist')
const Cart = lazy(() => import('@/pages/customer/Cart'))
const Checkout = lazy(() => import('@/pages/customer/Checkout'))
const OrderSuccess = lazy(() => import('@/pages/customer/OrderSuccess'))
const auth = () => import('@/pages/customer/Auth')
const Login = page(auth, 'Login')
const Register = page(auth, 'Register')
const ForgotPassword = page(auth, 'ForgotPassword')
const info = () => import('@/pages/customer/Info')
const Policy = page(info, 'Policy')
const Faq = page(info, 'Faq')
const Contact = page(info, 'Contact')
const account = () => import('@/pages/customer/account/AccountLayout')
const AccountLayout = lazy(account)
const RequireCustomer = page(account, 'RequireCustomer')
const overview = () => import('@/pages/customer/account/Overview')
const AccountHome = page(overview, 'Dashboard')
const AccountProfile = page(overview, 'Profile')
const AccountAddresses = page(overview, 'Addresses')
const orders = () => import('@/pages/customer/account/Orders')
const AccountOrders = page(orders, 'Orders')
const AccountOrder = page(orders, 'OrderDetail')
const AccountInvoice = page(orders, 'AccountInvoice')
const AccountReturns = page(orders, 'Returns')
const AccountSupport = lazy(() => import('@/pages/customer/account/Support'))

const AdminLogin = lazy(() => import('@/pages/admin/Login'))
const AdminDashboard = lazy(() => import('@/pages/admin/Dashboard'))
const Products = lazy(() => import('@/pages/admin/Products'))
const ProductForm = lazy(() => import('@/pages/admin/ProductForm'))
const catalogue = () => import('@/pages/admin/Catalogue')
const AdminCategories = page(catalogue, 'Categories')
const Brands = page(catalogue, 'Brands')
const Inventory = lazy(() => import('@/pages/admin/Inventory'))
const adminOrders = () => import('@/pages/admin/Orders')
const AdminOrders = lazy(adminOrders)
const AdminOrder = page(adminOrders, 'OrderDetail')
const customers = () => import('@/pages/admin/Customers')
const Customers = lazy(customers)
const CustomerDetail = page(customers, 'CustomerDetail')
const finance = () => import('@/pages/admin/Finance')
const Payments = page(finance, 'Payments')
const Refunds = page(finance, 'Refunds')
const Invoices = page(finance, 'Invoices')
const InvoiceView = page(finance, 'InvoiceView')
const marketing = () => import('@/pages/admin/Marketing')
const Coupons = page(marketing, 'Coupons')
const Banners = page(marketing, 'Banners')
const Reviews = page(marketing, 'Reviews')
const support = () => import('@/pages/admin/Support')
const Enquiries = page(support, 'Enquiries')
const Tickets = page(support, 'Tickets')
const Notifications = page(support, 'Notifications')
const Reports = lazy(() => import('@/pages/admin/Reports'))
const content = () => import('@/pages/admin/Content')
const HomepageContent = page(content, 'HomepageContent')
const WebsitePages = page(content, 'WebsitePages')
const AdminFaqs = page(content, 'Faqs')
const administration = () => import('@/pages/admin/Administration')
const AdminUsers = page(administration, 'AdminUsers')
const SettingsPage = page(administration, 'Settings')
const AdminProfile = page(administration, 'Profile')

const POLICY_ROUTES = ['about', 'privacy-policy', 'terms-and-conditions', 'shipping-policy', 'cancellation-policy', 'return-policy']

/** Applies admin-chosen brand colours as CSS variables. */
function useTheme() {
  const { appearance } = useSettings()
  useEffect(() => {
    const style = document.documentElement.style
    style.setProperty('--vr-primary', appearance.primary)
    style.setProperty('--vr-forest', appearance.forest)
    style.setProperty('--vr-lime', appearance.lime)
    style.setProperty('--vr-tech', appearance.tech)
    style.setProperty('--vr-accent', appearance.accent)
  }, [appearance])
}

export default function App() {
  useTheme()

  useEffect(() => {
    if (health.recovered) toast.warning('Saved demo data was damaged', { description: 'The original sample data has been restored.', duration: 10000, id: 'recovered' })
    if (health.volatile) toast.warning('Browser storage is unavailable', { description: 'Changes will be lost when you close or reload this page.', duration: Infinity, id: 'volatile' })
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route element={<CustomerLayout />}>
              <Route index element={<Home />} />
              <Route path="shop" element={<Shop />} />
              <Route path="search" element={<Shop />} />
              <Route path="category/:slug" element={<Shop />} />
              <Route path="categories" element={<Categories />} />
              <Route path="solutions" element={<Solutions />} />
              <Route path="product/:slug" element={<Product />} />
              <Route path="compare" element={<Compare />} />
              <Route path="wishlist" element={<Wishlist />} />
              <Route path="cart" element={<Cart />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="forgot-password" element={<ForgotPassword />} />
              <Route path="contact" element={<Contact />} />
              <Route path="faq" element={<Faq />} />
              {POLICY_ROUTES.map((path) => (
                <Route key={path} path={path} element={<Policy />} />
              ))}
              <Route element={<RequireCustomer />}>
                <Route path="checkout" element={<Checkout />} />
                <Route path="order-success/:id" element={<OrderSuccess />} />
                <Route path="account" element={<AccountLayout />}>
                  <Route index element={<AccountHome />} />
                  <Route path="profile" element={<AccountProfile />} />
                  <Route path="addresses" element={<AccountAddresses />} />
                  <Route path="orders" element={<AccountOrders />} />
                  <Route path="orders/:id" element={<AccountOrder />} />
                  <Route path="orders/:id/invoice" element={<AccountInvoice />} />
                  <Route path="returns" element={<AccountReturns />} />
                  <Route path="support" element={<AccountSupport />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>

            <Route path="admin/login" element={<AdminLogin />} />
            <Route path="admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="products" element={<Products />} />
              <Route path="products/add" element={<ProductForm />} />
              <Route path="products/:id/edit" element={<ProductForm />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="brands" element={<Brands />} />
              <Route path="inventory" element={<Inventory />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="orders/:id" element={<AdminOrder />} />
              <Route path="customers" element={<Customers />} />
              <Route path="customers/:id" element={<CustomerDetail />} />
              <Route path="payments" element={<Payments />} />
              <Route path="refunds" element={<Refunds />} />
              <Route path="coupons" element={<Coupons />} />
              <Route path="banners" element={<Banners />} />
              <Route path="reviews" element={<Reviews />} />
              <Route path="invoices" element={<Invoices />} />
              <Route path="invoices/:id" element={<InvoiceView />} />
              <Route path="enquiries" element={<Enquiries />} />
              <Route path="support" element={<Tickets />} />
              <Route path="reports" element={<Reports />} />
              <Route path="content" element={<HomepageContent />} />
              <Route path="content/pages" element={<WebsitePages />} />
              <Route path="faq" element={<AdminFaqs />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="profile" element={<AdminProfile />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
      <ConfirmHost />
      <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 3000 }} />
    </MotionConfig>
  )
}
