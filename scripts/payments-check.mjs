#!/usr/bin/env node
/**
 * TrimPulse payments readiness check. Prints which Stripe settings are present
 * and what is still missing. It never prints secret values.
 * Usage: npm run payments:check   (reads .env / process environment)
 */
import fs from 'node:fs';
import path from 'node:path';

// Load simple KEY=VALUE lines from .env or .env.production if present (no overrides).
for (const name of ['.env.production', '.env.local', '.env']) {
  const file = path.join(process.cwd(), name);
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const [, key, raw] = m;
    if (process.env[key] === undefined && raw && !raw.startsWith('#')) {
      process.env[key] = raw.replace(/^["']|["']$/g, '');
    }
  }
}

const key = (process.env.STRIPE_SECRET_KEY || '').trim();
const webhook = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
const mode = !key ? 'not set' : key.startsWith('sk_live_') ? 'live' : key.startsWith('sk_test_') ? 'test' : key.startsWith('rk_') ? 'restricted' : 'unknown key format';

console.log('TrimPulse payments readiness\n');
console.log(`  STRIPE_SECRET_KEY:     ${key ? `set (${mode} mode)` : 'MISSING'}`);
console.log(`  STRIPE_WEBHOOK_SECRET: ${webhook ? 'set' : 'MISSING'}`);
console.log(`  APP_URL:               ${appUrl || 'MISSING (must be your public https origin)'}`);
console.log(`  Webhook endpoint:      ${appUrl ? `${appUrl}/api/stripe/webhook` : '<APP_URL>/api/stripe/webhook'}`);
console.log('  Webhook events:        checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, invoice.payment_failed');

const ready = Boolean(key && webhook && appUrl && /^https:\/\//.test(appUrl));
if (ready) {
  console.log('\nBilling is ON. Next: run one test-mode checkout on /pricing (card 4242 4242 4242 4242), then confirm the plan changes in /settings and /admin.');
} else {
  console.log('\nBilling is OFF. Set the missing values above, restart the app, then run one test-mode checkout.');
  console.log('Step-by-step guide: docs/PAYMENTS.md');
  process.exitCode = 1;
}
