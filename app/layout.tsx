import type { Metadata, Viewport } from 'next';
import { Inter, Inter_Tight } from 'next/font/google';
import type { ReactNode } from 'react';
import { SITE } from '@/config/content';
import './globals.css';

const text = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-text' });
const title = Inter_Tight({ subsets: ['latin'], display: 'swap', variable: '--font-title' });
const base = process.env.NEXT_PUBLIC_SITE_URL || SITE.url, heading = 'Teko Fabrice, développeur web et mobile freelance';

export const metadata: Metadata = {
  metadataBase: new URL(base), title: { default: heading, template: '%s | Teko Fabrice' }, description: SITE.description,
  authors: [{ name: 'Teko Fabrice Folly', url: 'https://teko-fabrice.vercel.app/' }], creator: SITE.fullName, applicationName: SITE.name,
  keywords: ['développeur web freelance', 'développeur mobile freelance', 'site vitrine', 'e-commerce', 'application web', 'React Native', 'Next.js', 'WordPress'],
  alternates: { canonical: '/' },
  openGraph: { type: 'website', locale: 'fr_FR', url: '/', siteName: SITE.name, title: heading, description: "Ton site ou ton appli, de l'idée à la mise en ligne." },
  twitter: { card: 'summary_large_image', title: heading, description: "Ton site ou ton appli, de l'idée à la mise en ligne." },
  robots: { index: true, follow: true }, formatDetection: { telephone: false },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#FBFBFD' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fr" className={`${text.variable} ${title.variable}`} data-tone="day" suppressHydrationWarning><body>{children}</body></html>;
}
