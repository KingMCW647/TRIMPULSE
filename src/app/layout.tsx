import type { Metadata, Viewport } from 'next';
import './globals.css';
import { CookieNotice } from '@/components/CookieNotice';
import { JsonLd } from '@/components/JsonLd';
import { organizationLd, websiteLd } from '@/lib/seo';
import { SITE, siteUrl } from '@/lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: 'TrimPulse — The all-in-one AI editor agent for creators',
    template: '%s · TrimPulse',
  },
  description: SITE.description,
  applicationName: SITE.name,
  authors: [{ name: SITE.name, url: siteUrl() }],
  creator: SITE.name,
  publisher: SITE.name,
  category: 'technology',
  keywords: [
    'AI editor agent',
    'AI video editor',
    'all-in-one AI video editor',
    'turn long videos into short clips',
    'podcast clips',
    'AI captions',
    'vertical video editor',
    'YouTube Shorts',
    'TikTok clips',
    'Instagram Reels',
    'TrimPulse',
  ],
  icons: {
    icon: '/favicon.svg',
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  alternates: {
    canonical: '/',
    types: { 'application/rss+xml': '/blog/rss.xml' },
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: SITE.name,
    locale: SITE.locale,
    title: 'TrimPulse — The all-in-one AI editor agent for creators',
    description: SITE.description,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'TrimPulse — the all-in-one AI editor agent for creators' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TrimPulse — The all-in-one AI editor agent for creators',
    description: SITE.description,
    images: ['/og.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f8faf9' },
    { media: '(prefers-color-scheme: dark)', color: '#070d0b' },
  ],
  width: 'device-width',
  initialScale: 1,
};

const themeScript = `(function(){try{var t=localStorage.getItem('trimpulse-theme')||localStorage.getItem('reelora-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <JsonLd data={[organizationLd(), websiteLd()]} />
      </head>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <CookieNotice />
      </body>
    </html>
  );
}
