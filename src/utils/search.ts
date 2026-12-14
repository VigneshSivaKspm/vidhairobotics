import type { Category, Product } from '@/types'

/** Every word must appear somewhere; name matches rank first. */
export function searchProducts(products: Product[], categories: Category[], query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return products
  const names = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]))
  return products
    .map((p) => {
      const name = p.name.toLowerCase()
      const rest = `${names.get(p.categoryId)} ${p.sku} ${p.tags.join(' ')} ${p.shortDescription} ${p.connectivity.join(' ')}`.toLowerCase()
      const score = words.reduce((s, w) => s + (name.includes(w) ? 3 : rest.includes(w) ? 1 : -100), 0)
      return { p, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p)
}
