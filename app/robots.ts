import type { MetadataRoute } from 'next';
import { SITE } from '@/config/content';
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: '/api/' }, sitemap: `${(process.env.NEXT_PUBLIC_SITE_URL || SITE.url).replace(/\/$/, '')}/sitemap.xml` }; }
