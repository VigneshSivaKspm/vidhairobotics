/** Categories and brands. */
import { fail, findOrFail, mutate } from '@/repositories'
import type { Brand, Category, ID } from '@/types'
import { slugify, uid } from '@/utils/format'
import { logActivity } from './shared'

export type CategoryInput = Omit<Category, 'id'>
export type BrandInput = Omit<Brand, 'id'>

export const categoryService = {
  save: (input: CategoryInput, actor: string, id?: ID) =>
    mutate((tx) => {
      const list = tx.get('categories')
      const data = { ...input, slug: slugify(input.slug || input.name) }
      if (!data.name.trim()) fail('Category name is required.')
      if (list.some((c) => c.id !== id && c.slug === data.slug)) fail(`The slug “${data.slug}” is already used.`)
      // Walk up the parent chain so a category can never become its own ancestor.
      for (let p = data.parentId; p; p = list.find((c) => c.id === p)?.parentId ?? null) {
        if (p === id) fail('A category cannot be placed inside itself.')
      }
      if (id) Object.assign(findOrFail(list, id, 'Category'), data)
      else list.push({ ...data, id: uid('cat') })
      logActivity(tx, actor, `Saved category “${data.name}”`)
    }),

  /** Products are moved to `moveTo` first, so nothing is ever orphaned. */
  remove: (id: ID, actor: string, moveTo?: ID) =>
    mutate((tx) => {
      const list = tx.get('categories')
      const category = findOrFail(list, id, 'Category')
      const linked = tx.get('products').filter((p) => p.categoryId === id)
      if (linked.length) {
        if (!moveTo || moveTo === id || !list.some((c) => c.id === moveTo)) fail(`Choose where to move the ${linked.length} product(s) in this category.`)
        linked.forEach((p) => (p.categoryId = moveTo!))
      }
      list.forEach((c) => {
        if (c.parentId === id) c.parentId = category.parentId
      })
      tx.set('categories', list.filter((c) => c.id !== id))
      const home = tx.get('home')
      home.featuredCategoryIds = home.featuredCategoryIds.filter((x) => x !== id)
      logActivity(tx, actor, `Deleted category “${category.name}”`)
    }),

  saveBrand: (input: BrandInput, actor: string, id?: ID) =>
    mutate((tx) => {
      const list = tx.get('brands')
      if (!input.name.trim()) fail('Brand name is required.')
      if (list.some((b) => b.id !== id && b.name.toLowerCase() === input.name.trim().toLowerCase())) fail('A brand with this name already exists.')
      if (id) Object.assign(findOrFail(list, id, 'Brand'), input)
      else list.push({ ...input, id: uid('brand') })
      logActivity(tx, actor, `Saved brand “${input.name}”`)
    }),

  removeBrand: (id: ID, actor: string, moveTo?: ID) =>
    mutate((tx) => {
      const list = tx.get('brands')
      const brand = findOrFail(list, id, 'Brand')
      const linked = tx.get('products').filter((p) => p.brandId === id)
      if (linked.length) {
        if (!moveTo || moveTo === id || !list.some((b) => b.id === moveTo)) fail(`Choose where to move the ${linked.length} product(s) of this brand.`)
        linked.forEach((p) => (p.brandId = moveTo!))
      }
      tx.set('brands', list.filter((b) => b.id !== id))
      logActivity(tx, actor, `Deleted brand “${brand.name}”`)
    }),
}
