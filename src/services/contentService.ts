/** Banners, homepage content, pages, FAQs and newsletter sign-ups. */
import { fail, findOrFail, mutate } from '@/repositories'
import type { Banner, Faq, HomeContent, ID, PageSlug } from '@/types'
import { uid } from '@/utils/format'
import { isSafeLink } from '@/utils/links'
import { logActivity } from './shared'

export type BannerInput = Omit<Banner, 'id'>
export type FaqInput = Omit<Faq, 'id'>

export const contentService = {
  saveBanner: (input: BannerInput, actor: string, id?: ID) =>
    mutate((tx) => {
      if (!input.title.trim()) fail('Banner title is required.')
      if (![input.buttonLink, input.secondaryLink].every((l) => !l || isSafeLink(l))) fail('Links must start with “/” or “https://”.')
      const list = tx.get('banners')
      if (id) Object.assign(findOrFail(list, id, 'Banner'), input)
      else list.push({ ...input, id: uid('ban') })
      logActivity(tx, actor, `Saved banner “${input.title}”`)
    }),

  removeBanner: (id: ID, actor: string) =>
    mutate((tx) => {
      tx.set('banners', tx.get('banners').filter((b) => b.id !== id))
      logActivity(tx, actor, 'Deleted a banner')
    }),

  saveHome: (patch: Partial<HomeContent>, actor: string) =>
    mutate((tx) => {
      if (patch.sections?.some((s) => s.buttonLink && !isSafeLink(s.buttonLink))) fail('Button links must start with “/” or “https://”.')
      tx.set('home', { ...tx.get('home'), ...patch })
      logActivity(tx, actor, 'Updated homepage content')
    }),

  savePage: (slug: PageSlug, title: string, content: string, actor: string) =>
    mutate((tx) => {
      const page = tx.get('pages').find((p) => p.slug === slug) ?? fail('Page was not found.')
      if (!title.trim() || !content.trim()) fail('Title and content are required.')
      Object.assign(page, { title, content, updatedAt: new Date().toISOString() })
      logActivity(tx, actor, `Updated page “${title}”`)
    }),

  saveFaq: (input: FaqInput, actor: string, id?: ID) =>
    mutate((tx) => {
      const list = tx.get('faqs')
      if (!input.question.trim() || !input.answer.trim()) fail('Question and answer are required.')
      if (id) Object.assign(findOrFail(list, id, 'FAQ'), input)
      else list.push({ ...input, id: uid('faq') })
      logActivity(tx, actor, 'Saved an FAQ')
    }),

  removeFaq: (id: ID, actor: string) =>
    mutate((tx) => {
      tx.set('faqs', tx.get('faqs').filter((f) => f.id !== id))
      logActivity(tx, actor, 'Deleted an FAQ')
    }),

  subscribe: (email: string) =>
    mutate((tx) => {
      const list = tx.get('subscribers')
      const value = email.trim().toLowerCase()
      if (list.some((s) => s.email === value)) fail('This email is already subscribed.')
      list.push({ id: uid('sub'), email: value, createdAt: new Date().toISOString() })
    }),
}
