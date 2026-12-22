import type { Metadata } from 'next';
import type { FaqItem } from '@/content/faq';
import { PLANS } from './plans';
import { SITE, absUrl, siteUrl } from './site';

export type JsonLdObject = Record<string, unknown>;

export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  type?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  tags?: string[];
  noIndex?: boolean;
  /** Use the title as-is in social cards (no "· TrimPulse" suffix). */
  fullTitle?: string;
}): Metadata {
  const url = absUrl(input.path);
  const socialTitle = input.fullTitle ?? `${input.title} · ${SITE.name}`;
  return {
    title: input.fullTitle ? { absolute: input.fullTitle } : input.title,
    description: input.description,
    keywords: input.keywords,
    alternates: { canonical: url },
    robots: input.noIndex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type: input.type ?? 'website',
      url,
      siteName: SITE.name,
      locale: SITE.locale,
      title: socialTitle,
      description: input.description,
      images: [{ url: absUrl('/og.png'), width: 1200, height: 630, alt: `${SITE.name} — ${SITE.tagline}` }],
      ...(input.type === 'article'
        ? {
            publishedTime: input.publishedTime,
            modifiedTime: input.modifiedTime,
            authors: input.authors,
            tags: input.tags,
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: input.description,
      images: [absUrl('/og.png')],
    },
  };
}

// ---- JSON-LD builders ------------------------------------------------------

export function organizationLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl()}/#organization`,
    name: SITE.name,
    url: siteUrl(),
    logo: absUrl('/favicon.svg'),
    description: SITE.description,
  };
}

export function websiteLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl()}/#website`,
    name: SITE.name,
    url: siteUrl(),
    inLanguage: 'en',
    description: SITE.description,
    publisher: { '@id': `${siteUrl()}/#organization` },
  };
}

export function softwareApplicationLd(): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: SITE.name,
    url: siteUrl(),
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Web browser',
    description: SITE.description,
    featureList: [
      'AI moment finder with readable reasons',
      'Word-timed captions in three styles',
      'Reframe to 9:16, 1:1 and 16:9',
      'Music tracks that lower under speech',
      'MP4, SRT and cover image export',
    ],
    offers: PLANS.map((plan) => ({
      '@type': 'Offer',
      name: `${plan.name} plan`,
      description: plan.tagline,
      price: plan.price.toFixed(2),
      priceCurrency: 'USD',
      url: absUrl('/pricing'),
      availability: 'https://schema.org/InStock',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: plan.price.toFixed(2),
        priceCurrency: 'USD',
        billingIncrement: 1,
        unitCode: 'MON',
      },
    })),
  };
}

export function faqPageLd(faqs: FaqItem[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absUrl(item.path),
    })),
  };
}

export function articleLd(input: {
  title: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
  author: string;
  keywords?: string[];
  section?: string;
}): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: input.title,
    description: input.description,
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    inLanguage: 'en',
    mainEntityOfPage: { '@type': 'WebPage', '@id': absUrl(input.path) },
    author: { '@type': 'Organization', name: input.author, url: siteUrl() },
    publisher: {
      '@type': 'Organization',
      name: SITE.name,
      url: siteUrl(),
      logo: { '@type': 'ImageObject', url: absUrl('/favicon.svg') },
    },
    ...(input.keywords ? { keywords: input.keywords.join(', ') } : {}),
    ...(input.section ? { articleSection: input.section } : {}),
  };
}

export function itemListLd(input: { name: string; items: { name: string; path: string }[] }): JsonLdObject {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: input.name,
    itemListElement: input.items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      url: absUrl(item.path),
    })),
  };
}
