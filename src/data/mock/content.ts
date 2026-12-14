import type { Banner, Faq, HomeContent, Settings, WebsitePage } from '@/types'

export const DEFAULT_SETTINGS: Settings = {
  general: {
    businessName: 'Vidhai Robotics',
    logo: '',
    tagline: 'Smart Technology. Smarter Farming.',
    email: 'hello@vidhai.example',
    phone: '+91 90000 00000',
    website: 'https://www.vidhai.example',
    address: 'Business address to be confirmed (edit in Admin → Settings)',
  },
  social: { facebook: 'https://facebook.com', instagram: 'https://instagram.com', youtube: 'https://youtube.com', linkedin: 'https://linkedin.com', twitter: 'https://x.com' },
  footer: { about: 'Vidhai Robotics brings practical IoT and automation technology to farms of every size. This is a demonstration store with sample products and data.', copyright: 'Vidhai Robotics. Demonstration website.' },
  seo: { title: 'Vidhai Robotics — Smart Technology. Smarter Farming.', description: 'Shop smart irrigation, soil, weather, motor control and farm automation IoT devices. Demonstration store.' },
  store: { currency: 'INR', taxEnabled: true, taxInclusive: true, defaultTaxPercent: 18, lowStockThreshold: 8, orderPrefix: 'VR', invoicePrefix: 'INV' },
  shipping: { standardFee: 99, expressFee: 249, freeThreshold: 4999, expressEnabled: true, regions: [] },
  payment: { codEnabled: true, onlineEnabled: true, upi: true, card: true, netbanking: true },
  notifications: { newOrder: true, lowStock: true, enquiry: true, returns: true },
  appearance: { primary: '#16A34A', forest: '#14532D', lime: '#84CC16', tech: '#2563EB', accent: '#F59E0B' },
}

const hero = (id: string, order: number, b: Partial<Banner>): Banner => ({
  id, placement: 'hero', eyebrow: '', title: '', subtitle: '', buttonText: 'Explore Products', buttonLink: '/shop',
  secondaryText: 'Discover Smart Farming', secondaryLink: '/solutions', image: '/images/banners/hero.svg', theme: 'green', layout: 'split', order, active: true, ...b,
})
const promo = (id: string, order: number, b: Partial<Banner>): Banner => ({ ...hero(id, order, b), placement: 'promo', secondaryText: '', secondaryLink: '' })

export const SEED_BANNERS: Banner[] = [
  hero('ban-h1', 1, { eyebrow: 'Smart farming, made practical', title: 'The Future of Farming Starts Here.', subtitle: 'Discover intelligent IoT devices and smart farming solutions designed to help farmers monitor, automate and manage their farms efficiently.', image: '/images/photos/fields-hero.jpg' }),
  hero('ban-h2', 2, { eyebrow: 'Precision irrigation', title: 'Water the Crop, Not the Guesswork.', subtitle: 'Schedule zones, pause for rain and keep an eye on root-zone moisture with irrigation technology built for the field.', buttonLink: '/category/smart-irrigation', buttonText: 'Shop Irrigation', image: '/images/banners/irrigation.svg', theme: 'blue' }),
  hero('ban-h3', 3, { eyebrow: 'Remote motor control', title: 'Your Pump, a Phone Call Away.', subtitle: 'Start and stop farm motors from home and get alerts for power, dry run and overload conditions.', buttonLink: '/category/motor-pump-controllers', buttonText: 'Shop Controllers', image: '/images/banners/motor.svg', theme: 'amber' }),
  promo('ban-p1', 1, { eyebrow: 'Smart irrigation', title: 'Upgrade Your Farm with Smart Irrigation', subtitle: 'Controllers, drip kits and wireless valves.', buttonText: 'Shop irrigation', buttonLink: '/category/smart-irrigation', image: '/images/products/smart-drip-irrigation-kit-cut.svg', theme: 'blue', layout: 'split' }),
  promo('ban-p2', 2, { eyebrow: 'Soil sensing', title: 'Monitor Your Soil Anytime', subtitle: 'Moisture, temperature, pH and EC sensors.', buttonText: 'View sensors', buttonLink: '/category/soil-moisture-sensors', image: '/images/products/multi-parameter-soil-monitoring-device-cut.svg', theme: 'lime', layout: 'compact' }),
  promo('ban-p3', 3, { eyebrow: 'Motor control', title: 'Control Your Farm Motor Remotely', subtitle: 'GSM and app based pump controllers.', buttonText: 'Shop controllers', buttonLink: '/category/motor-pump-controllers', image: '/images/products/gsm-motor-starter-controller-cut.svg', theme: 'amber', layout: 'compact' }),
  promo('ban-p4', 4, { eyebrow: 'Solutions', title: 'Discover Intelligent Farming Solutions', subtitle: 'Match products to the job you need done.', buttonText: 'Explore solutions', buttonLink: '/solutions', image: '/images/banners/hero.svg', theme: 'green', layout: 'overlay' }),
  promo('ban-p5', 5, { eyebrow: 'Off-grid', title: 'Solar Power for Remote Plots', subtitle: 'Keep monitoring where the grid does not reach.', buttonText: 'Shop solar devices', buttonLink: '/category/solar-farm-devices', image: '/images/products/solar-farm-monitoring-kit-cut.svg', theme: 'amber', layout: 'split' }),
  promo('ban-p6', 6, { eyebrow: 'Protected cultivation', title: 'A Calmer Climate for Your Greenhouse', subtitle: 'Automate fans, foggers and alerts.', buttonText: 'Shop greenhouse', buttonLink: '/category/greenhouse-automation', image: '/images/products/smart-greenhouse-controller-cut.svg', theme: 'teal', layout: 'split' }),
]

export const SEED_HOME: HomeContent = {
  announcements: [
    { id: 'an1', text: 'Smart Farming Starts Here', active: true },
    { id: 'an2', text: 'Discover Next-Generation Agriculture Technology', active: true },
    { id: 'an3', text: 'Free Delivery on Selected Orders', active: true },
    { id: 'an4', text: 'Technology Designed for Modern Farmers', active: true },
  ],
  featuredCategoryIds: ['cat01', 'cat02', 'cat04', 'cat05', 'cat08', 'cat06', 'cat09', 'cat11'],
  sections: [
    { id: 'hero', visible: true, title: 'Hero banner', description: 'Rotating banners managed under Promotional Banners.', buttonText: '', buttonLink: '', order: 1 },
    { id: 'highlights', visible: true, title: 'Why farmers choose us', description: '', buttonText: '', buttonLink: '', order: 2 },
    { id: 'categories', visible: true, title: 'Shop by category', description: 'Find the right technology for every corner of your farm.', buttonText: 'All categories', buttonLink: '/categories', order: 3 },
    { id: 'featured', visible: true, title: 'Featured products', description: 'Hand-picked devices to start building a smarter farm.', buttonText: 'View all products', buttonLink: '/shop', order: 4 },
    { id: 'solutions', visible: true, title: 'Smart farming solutions', description: 'Start with the problem you want to solve.', buttonText: 'All solutions', buttonLink: '/solutions', order: 5 },
    { id: 'newArrivals', visible: true, title: 'New arrivals', description: 'The latest additions to our demo catalogue.', buttonText: 'See what’s new', buttonLink: '/shop?sort=newest', order: 6 },
    { id: 'technology', visible: true, title: 'Technology meets agriculture', description: 'Connected sensors and controllers give you a clearer view of the field, so everyday decisions rest on observations rather than habit alone.', buttonText: 'Explore monitoring devices', buttonLink: '/category/iot-controllers-gateways', order: 7 },
    { id: 'howItWorks', visible: true, title: 'How smart farming works', description: 'Four simple steps from installation to informed action.', buttonText: '', buttonLink: '', order: 8 },
    { id: 'promos', visible: true, title: 'Offers and ideas', description: '', buttonText: '', buttonLink: '', order: 9 },
    { id: 'bestSellers', visible: true, title: 'Best sellers', description: 'Popular picks in this demo store.', buttonText: 'Shop best sellers', buttonLink: '/shop?sort=best', order: 10 },
    { id: 'testimonials', visible: true, title: 'What farmers might say', description: 'Sample testimonials for demonstration. Real farmer feedback will replace these.', buttonText: '', buttonLink: '', order: 11 },
    { id: 'faq', visible: true, title: 'Frequently asked questions', description: 'Quick answers before you buy.', buttonText: 'All FAQs', buttonLink: '/faq', order: 12 },
    { id: 'newsletter', visible: true, title: 'Field notes in your inbox', description: 'Seasonal tips and product updates. No spam.', buttonText: 'Subscribe', buttonLink: '', order: 13 },
  ],
  testimonials: [
    { id: 't1', name: 'Karthik Raman', location: 'Coimbatore, Tamil Nadu', rating: 5, quote: 'Being able to start the borewell motor without cycling out at night has made a real difference to our routine.' },
    { id: 't2', name: 'Sunita Patil', location: 'Nashik, Maharashtra', rating: 5, quote: 'The moisture readings helped us discuss irrigation timing with facts instead of guesswork.' },
    { id: 't3', name: 'Harpreet Singh', location: 'Ludhiana, Punjab', rating: 4, quote: 'Setup was straightforward with the wiring guide. The tank level alerts are very handy.' },
    { id: 't4', name: 'Lakshmi Reddy', location: 'Anantapur, Andhra Pradesh', rating: 5, quote: 'Our polyhouse stays more comfortable now that fans and foggers respond on their own.' },
  ],
}

const faqs: [string, string, string, boolean][] = [
  ['What are agricultural IoT devices?', 'They are sensors and controllers that collect information from your farm, such as soil moisture, weather or water level, and can switch equipment like pumps and valves. Many can report to a phone or dashboard.', 'Basics', true],
  ['How do smart irrigation systems work?', 'A controller opens valves or starts a pump according to schedules you set, optionally adjusted by soil moisture or rain sensors, so water is applied when it is needed.', 'Basics', true],
  ['Can these devices be installed on existing farms?', 'In most cases yes. Controllers are typically added alongside existing pumps, starters and drip lines. Check the product specifications for motor ratings and pipe sizes before ordering.', 'Installation', true],
  ['Do the devices require internet connectivity?', 'It depends on the product. Some use GSM calls and SMS, some use LoRa with a gateway, some use Wi-Fi, and several work completely offline. Each product page lists its connectivity.', 'Basics', true],
  ['How can I get installation support?', 'Raise a support ticket from your account or send an enquiry from the Contact page. Mains electrical wiring should always be done by a qualified electrician.', 'Installation', true],
  ['What are the available payment methods?', 'This demo offers Cash on Delivery and simulated UPI, card and net banking payments. No real money is collected and you must not enter real banking details.', 'Payments', true],
  ['Is this a real online store?', 'No. This is a demonstration. Products, prices, reviews and orders are sample data.', 'Basics', false],
  ['How long does delivery take?', 'Demo delivery estimates are 4–7 working days for standard and 2–3 working days for express delivery.', 'Orders', false],
  ['Can I cancel my order?', 'You can request cancellation from the order page before the order is shipped. The request is reviewed by the store team.', 'Orders', false],
  ['How do returns work?', 'Request a return from a delivered order. Once approved, any refund is recorded as a simulated transaction.', 'Orders', false],
  ['Do you offer warranty?', 'Product pages show illustrative demo warranty terms. Final warranty conditions will be published by the business.', 'Orders', false],
  ['How do I track my order?', 'Open My Account → My Orders and select an order to see its timeline.', 'Orders', false],
  ['Do sensors need calibration?', 'Soil pH and some moisture sensors give better results after calibration. Instructions are listed on the product page.', 'Installation', false],
  ['Will devices work during power cuts?', 'Solar and battery powered models continue working. Pump controllers need mains power to run the motor itself.', 'Installation', false],
  ['Can I order for a farmer group or cooperative?', 'Yes, send an enquiry with the subject “Bulk / cooperative order” and the team will respond.', 'Payments', false],
  ['Which coupon codes can I try?', 'Try VIDHAI10, FARM500 or FREESHIP at checkout in this demo.', 'Payments', false],
]
export const SEED_FAQS: Faq[] = faqs.map(([question, answer, category, onHomepage], i) => ({ id: `faq${i + 1}`, question, answer, category, onHomepage, order: i + 1, active: true }))

const draft = '> Draft placeholder for demonstration. It must be reviewed and approved by the business (and a legal advisor) before real use.'
const page = (slug: WebsitePage['slug'], title: string, content: string): WebsitePage => ({ id: `page-${slug}`, slug, title, content, updatedAt: new Date().toISOString() })

export const SEED_PAGES: WebsitePage[] = [
  page('about', 'About Vidhai Robotics', `Vidhai Robotics is building practical technology for Indian agriculture. “Vidhai” (விதை) is the Tamil word for seed — a small beginning with room to grow.

## Our aim
To help farmers see what is happening in their fields and act on it, using dependable sensors, controllers and simple software.

## What we focus on
- Irrigation and water management
- Soil and weather monitoring
- Motor control and farm automation
- Solutions that are approachable for small and medium farms

## A note on this website
This is a demonstration storefront. Company history, team details and certifications will be added once supplied by the business.`),
  page('privacy-policy', 'Privacy Policy', `${draft}

## Information we collect
Name, contact details, delivery address and order history that you provide while using the store.

## How it is stored in this demo
All data is stored only in your own browser (localStorage). Nothing is sent to a server.

## How information would be used
To process orders, provide support and, with consent, send product updates.

## Your choices
You may request access, correction or deletion of your information.`),
  page('terms-and-conditions', 'Terms & Conditions', `${draft}

## Demo nature
Products, prices and availability shown are illustrative and do not constitute an offer for sale.

## Orders and payments
Orders placed here are simulated. No payment is collected.

## Product use
Electrical and automation products must be installed by qualified persons and used according to their instructions.

## Liability
Final terms, including limitation of liability and governing law, will be published by the business.`),
  page('shipping-policy', 'Shipping & Delivery Policy', `${draft}

## Delivery options
- Standard delivery: estimated 4–7 working days
- Express delivery (demo): estimated 2–3 working days

## Charges
Shipping charges and the free delivery threshold are shown in the cart and at checkout.

## Serviceable areas
Delivery regions are configured by the store and validated at checkout.`),
  page('cancellation-policy', 'Cancellation Policy', `${draft}

## Before shipping
You may request cancellation from your order page any time before the order is shipped.

## After shipping
Shipped orders cannot be cancelled. You may request a return after delivery.

## Refunds
For prepaid orders, refunds are processed after approval. In this demo, refunds are simulated.`),
  page('return-policy', 'Returns & Refund Policy', `${draft}

## Return window
Return requests can be raised within 15 days of delivery.

## Condition
Items should be unused, complete and in original packaging unless they arrived damaged or faulty.

## Process
- Raise a return request from your order
- The team reviews and approves or rejects it with remarks
- Approved refunds are recorded against your order

## Exclusions
Items damaged by incorrect installation or wiring may not be eligible.`),
]
