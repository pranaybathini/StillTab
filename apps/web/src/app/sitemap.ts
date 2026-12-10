import type { MetadataRoute } from 'next'
import { PAID_PLANS } from '@stilltab/core'
import { FEATURES, PUBLISHED } from '@/content'
import { site } from '@/lib/site'

const pages = ['', '/blog', '/compare', '/support', '/privacy', '/terms', '/security', ...(PAID_PLANS ? ['/pricing'] : [])]

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages.map((p) => ({
      url: `${site.url}${p}`,
      changeFrequency: 'monthly' as const,
      priority: p === '' ? 1 : p === '/blog' ? 0.8 : 0.5,
    })),
    ...FEATURES.map((f) => ({
      url: `${site.url}/blog/${f.slug}`,
      lastModified: PUBLISHED,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}
