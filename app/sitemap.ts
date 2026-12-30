import type { MetadataRoute } from 'next';
import { SITE } from '@/config/content';
export default function sitemap(): MetadataRoute.Sitemap { return [{ url: process.env.NEXT_PUBLIC_SITE_URL || SITE.url, changeFrequency: 'monthly', priority: 1 }]; }
