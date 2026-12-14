import { useEffect } from 'react'
import { useSettings } from './useData'

function meta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, key)
    document.head.appendChild(el)
  }
  el.content = content
}

/** Page title, description, Open Graph tags and optional structured data. */
export function useSeo(title?: string, description?: string, jsonLd?: object) {
  const settings = useSettings()
  const fullTitle = title ? `${title} | ${settings.general.businessName}` : settings.seo.title
  const desc = description || settings.seo.description
  const data = jsonLd ? JSON.stringify(jsonLd) : ''

  useEffect(() => {
    document.title = fullTitle
    meta('name', 'description', desc)
    meta('property', 'og:title', fullTitle)
    meta('property', 'og:description', desc)
    if (!data) return
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.textContent = data
    document.head.appendChild(script)
    return () => script.remove()
  }, [fullTitle, desc, data])
}
