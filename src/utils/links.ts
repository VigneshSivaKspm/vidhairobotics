/** Only in-app paths and http(s) URLs are allowed in admin-managed links. */
export const isSafeLink = (link: string) => /^\/(?!\/)/.test(link) || /^https?:\/\//i.test(link)
