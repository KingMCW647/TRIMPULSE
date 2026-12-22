export type PlanId = 'free' | 'starter' | 'creator' | 'pro' | 'studio' | 'agency';
export type BillingInterval = 'week' | 'month' | 'year';

export const BILLING_INTERVALS: BillingInterval[] = ['week', 'month', 'year'];

export const INTERVAL_META: Record<
  BillingInterval,
  { label: string; adjective: string; suffix: string; cadence: string; months: number }
> = {
  week: { label: 'Weekly', adjective: 'weekly', suffix: '/wk', cadence: 'Billed every week', months: 12 / 52 },
  month: { label: 'Monthly', adjective: 'monthly', suffix: '/mo', cadence: 'Billed every month', months: 1 },
  year: { label: 'Yearly', adjective: 'yearly', suffix: '/yr', cadence: 'Billed once a year', months: 12 },
};

export interface Plan {
  id: PlanId;
  name: string;
  /** monthly price in USD; hypothesis until validated */
  price: number;
  /** price in USD charged once per billing interval */
  prices: Record<BillingInterval, number>;
  tagline: string;
  /** 1 credit = 1 minute of uploaded source video, rounded up per upload */
  credits: number;
  /** maximum clips detected from one upload */
  maxClips: number;
  maxUploadMB: number;
  maxSourceMinutes: number;
  /** longest export side: 1280 = 720p vertical, 1920 = 1080p vertical / 1080p landscape */
  maxOutputSide: number;
  watermark: boolean;
  storageGB: number;
  /** self-serve checkout is available through Stripe */
  selfServe: boolean;
  features: string[];
}

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    prices: { week: 0, month: 0, year: 0 },
    tagline: 'Try the whole studio on one short video.',
    credits: 15,
    maxClips: 3,
    maxUploadMB: 300,
    maxSourceMinutes: 15,
    maxOutputSide: 1280,
    watermark: true,
    storageGB: 2.5,
    selfServe: true,
    features: [
      '15 credits each month',
      'Up to 3 clips per upload',
      '720p exports with a small watermark',
      'All 3 caption styles and music tracks',
      'SRT subtitle file and cover image',
    ],
  },
  {
    id: 'starter',
    name: 'Starter',
    price: 8,
    prices: { week: 2, month: 8, year: 79 },
    tagline: 'For new creators posting their first shorts.',
    credits: 120,
    maxClips: 4,
    maxUploadMB: 600,
    maxSourceMinutes: 60,
    maxOutputSide: 1920,
    watermark: false,
    storageGB: 25.5,
    selfServe: true,
    features: [
      '120 credits each month',
      'Up to 4 clips per upload',
      '1080p exports, no watermark',
      'All caption styles and music tracks',
      'SRT subtitle file and cover image',
    ],
  },
  {
    id: 'creator',
    name: 'Advanced',
    price: 17,
    prices: { week: 4, month: 17, year: 169 },
    tagline: 'For creators who post every week.',
    credits: 400,
    maxClips: 6,
    maxUploadMB: 1024,
    maxSourceMinutes: 120,
    maxOutputSide: 1920,
    watermark: false,
    storageGB: 100.5,
    selfServe: true,
    features: [
      '400 credits each month',
      'Up to 6 clips per upload',
      '1080p exports in 9:16, 1:1 and 16:9',
      'Email support',
      'SRT subtitle file and cover image',
    ],
  },
  {
    id: 'pro',
    name: 'Creator',
    price: 35,
    prices: { week: 8, month: 35, year: 349 },
    tagline: 'For podcasts, streams and weekly series.',
    credits: 1000,
    maxClips: 8,
    maxUploadMB: 1536,
    maxSourceMinutes: 180,
    maxOutputSide: 1920,
    watermark: false,
    storageGB: 250.5,
    selfServe: true,
    features: [
      '1,000 credits each month',
      'Up to 8 clips per upload',
      'Uploads up to 3 hours long',
      'Email support',
      'SRT subtitle file and cover image',
    ],
  },
  {
    id: 'studio',
    name: 'Professional',
    price: 59,
    prices: { week: 15, month: 59, year: 590 },
    tagline: 'For small teams with a heavy posting schedule.',
    credits: 2500,
    maxClips: 10,
    maxUploadMB: 2048,
    maxSourceMinutes: 240,
    maxOutputSide: 1920,
    watermark: false,
    storageGB: 500.5,
    selfServe: true,
    features: [
      '2,500 credits each month',
      'Up to 10 clips per upload',
      'Uploads up to 4 hours long',
      '1080p exports, no watermark',
      'SRT subtitle file and cover image',
    ],
  },
  {
    id: 'agency',
    name: 'Studio',
    price: 68,
    prices: { week: 18, month: 68, year: 690 },
    tagline: 'For agencies that clip for many clients.',
    credits: 6000,
    maxClips: 12,
    maxUploadMB: 3072,
    maxSourceMinutes: 480,
    maxOutputSide: 1920,
    watermark: false,
    storageGB: 1000.5,
    selfServe: true,
    features: [
      '6,000 credits each month',
      'Up to 12 clips per upload',
      'Uploads up to 8 hours long',
      '1080p exports, no watermark',
      'SRT subtitle file and cover image',
    ],
  },
];

export const PAID_PLAN_IDS: PlanId[] = ['starter', 'creator', 'pro', 'studio', 'agency'];

export function getPlan(id: string | null | undefined): Plan {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export function isPlanId(value: string): value is PlanId {
  return PLANS.some((p) => p.id === value);
}

export function isBillingInterval(value: unknown): value is BillingInterval {
  return value === 'week' || value === 'month' || value === 'year';
}

/** Billing interval from untrusted input; falls back to monthly. */
export function getInterval(value: unknown): BillingInterval {
  return isBillingInterval(value) ? value : 'month';
}

/** Price in USD charged once per billing interval. */
export function priceFor(plan: Plan, interval: BillingInterval): number {
  return interval === 'month' ? plan.price : plan.prices[interval];
}

/** Monthly cost of a plan on the given billing interval, rounded to cents. */
export function monthlyEquivalent(plan: Plan, interval: BillingInterval): number {
  return Math.round((priceFor(plan, interval) / INTERVAL_META[interval].months) * 100) / 100;
}

/** Yearly saving in percent compared with twelve monthly payments. */
export function yearlySavingsPct(plan: Plan): number {
  const full = plan.price * 12;
  if (full <= 0) return 0;
  return Math.round((1 - plan.prices.year / full) * 100);
}

export function formatPrice(price: number): string {
  const rounded = Math.round(price * 100) / 100;
  if (rounded === 0) return '$0';
  const hasCents = rounded % 1 !== 0;
  return `$${rounded.toLocaleString('en-US', { minimumFractionDigits: hasCents ? 2 : 0, maximumFractionDigits: 2 })}`;
}

export interface OutputSize {
  width: number;
  height: number;
}

/** Output frame size for an aspect, capped by the plan's maximum long side. */
export function outputSize(aspect: string, maxOutputSide: number): OutputSize {
  const hd = maxOutputSide >= 1920;
  if (aspect === '1:1') {
    return hd ? { width: 1080, height: 1080 } : { width: 720, height: 720 };
  }
  if (aspect === '16:9') {
    return hd ? { width: 1920, height: 1080 } : { width: 1280, height: 720 };
  }
  return hd ? { width: 1080, height: 1920 } : { width: 720, height: 1280 };
}
