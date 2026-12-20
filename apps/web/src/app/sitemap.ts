import type { MetadataRoute } from 'next'
import { FEATURES, PUBLISHED } from '@/content'
import { ALTERNATIVES } from '@/content/alternatives'
import { site } from '@/lib/site'

const pages = ['', '/blog', '/compare', '/support', '/privacy', '/terms', '/security']

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...pages.map((p) => ({
      url: `${site.url}${p}`,
      changeFrequency: 'monthly' as const,
      priority: p === '' ? 1 : p === '/blog' ? 0.8 : 0.5,
    })),
    ...ALTERNATIVES.map((a) => ({
      url: `${site.url}/alternatives/${a.slug}`,
      lastModified: '2026-12-13',
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    ...FEATURES.map((f) => ({
      url: `${site.url}/blog/${f.slug}`,
      lastModified: f.published ?? PUBLISHED,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}
