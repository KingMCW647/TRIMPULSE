# Payments — ready-to-enable Stripe billing

TrimPulse already has the complete self-serve billing path in code. It stays **off** until you add Stripe keys. This guide shows what exists, what to set, and how to test it.

Status today (22 December 2026): **code complete, not yet run against Stripe** (no keys in the build environment). `npm run payments:check` reports what is missing and never prints secret values.

## What is already built

- **Six self-serve plans** in `src/lib/plans.ts`: Free $0, Starter $8, Advanced $17, Creator $35, Professional $59, Studio $68 (USD / month, billed monthly). Each paid plan can also be billed weekly or yearly (for example Starter: $2 a week or $79 a year); yearly costs the least per month. Every limit is enforced by the server, not just shown on the pricing page.
- **Pricing cards** (`/pricing`, `/settings` and the landing page) have a Weekly / Monthly / Yearly switch. They link to `/signup?plan=<id>&interval=<week|month|year>` for visitors and call `POST /api/billing/checkout` with `{ plan, interval }` for signed-in users.
- **Checkout** (`src/lib/stripe.ts`): Stripe Checkout in subscription mode with inline `price_data`. The chosen billing period becomes the Stripe recurring interval (`week`, `month` or `year`) and is kept in subscription metadata. You do **not** need to create products or prices in the Stripe dashboard. Success returns to `/settings?checkout=success`, cancel returns to `/settings?checkout=cancelled`.
- **Billing portal**: `POST /api/billing/portal` opens the Stripe Billing Portal for the signed-in customer, so users change plan, update a card or cancel themselves.
- **Webhook** (`POST /api/stripe/webhook`): verifies the Stripe signature, then applies subscription lifecycle events to the database (plan, status, billing interval, current period end) and restores the user's plan to Free when a subscription ends. Admin MRR converts weekly and yearly subscriptions to their monthly value.
- **Signup hand-off**: when a visitor picks a paid plan and a billing period and creates an account, `AuthForm` opens Stripe Checkout for that plan and period immediately after signup (falling back to `/settings?plan=<id>&interval=<period>` if checkout cannot start).
- **Plan limit enforcement**: credits (1 credit = 1 minute of uploaded video, rounded up per upload), monthly reset, refunds on failed analysis, upload size/length, clip count, storage quota, 720p + mark on Free and 1080p without mark on paid plans.

## 1. Set the environment variables

Put these in `.env.local` (local) or your host's environment / secret store (production):

| Variable | Example | Notes |
| --- | --- | --- |
| `APP_URL` | `https://your-domain.com` | Public https origin. Used for Stripe redirects, checkout return URLs and secure cookies. |
| `SITE_URL` | `https://your-domain.com` | Optional. Origin used for canonicals, sitemap, robots, RSS and `llms.txt`. Falls back to `APP_URL`. |
| `STRIPE_SECRET_KEY` | `sk_test_...` / `sk_live_...` | Enables checkout and the billing portal. Start with the test key. |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` | Verifies webhook events. Without it, webhooks are rejected and plans will not update after payment. |

Never commit these values. Never put them in client-side code.

## 2. Create the webhook endpoint in Stripe

In the Stripe Dashboard → Developers → Webhooks → Add endpoint:

- **Endpoint URL:** `${APP_URL}/api/stripe/webhook` (for example `https://your-domain.com/api/stripe/webhook`)
- **Events to send:**
  - `checkout.session.completed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.payment_failed`
- Copy the endpoint's **signing secret** (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.

For local testing you can use the Stripe CLI instead:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
# use the whsec_... value it prints as STRIPE_WEBHOOK_SECRET
```

## 3. Turn on the Billing Portal

In the Stripe Dashboard → Billing → Customer portal:

- Allow customers to **update payment methods**.
- Allow customers to **cancel subscriptions** (at end of billing period is recommended so they keep access they paid for).
- Allow customers to **switch plans** between the paid plans (Starter, Advanced, Creator, Professional, Studio), or turn switching off if you prefer upgrades only through `/pricing`.
- Add your terms and privacy URLs on the portal settings page.

## 4. Check readiness and restart

```bash
npm run payments:check   # exit code 0 = keys, webhook secret and https APP_URL are all set
npm run build && npm run start
```

`/api/health` reports `{ "ok": true, "database": true }` when the server and SQLite are healthy.

## 5. Test checklist (test mode first)

1. Create a new account from the landing page. Confirm you land in the studio with the Free plan and 15 credits.
2. Open `/pricing` while signed in, pick a billing period (for example Monthly, then try Weekly and Yearly), and click **Upgrade to Starter**. Confirm Stripe Checkout shows the right amount and interval, then pay with test card `4242 4242 4242 4242`, any future expiry, any CVC and any postal code. Repeat once with yearly billing to confirm `/admin` MRR uses the monthly equivalent.
3. Confirm you return to `/settings?checkout=success`, the plan shows **Starter**, credits show 120, and 1080p export is unlocked.
4. Check Stripe Dashboard → Webhooks: `checkout.session.completed` and the subscription events show **200** responses. In `/admin`, the plan counts and recent users update.
5. Open the **Manage billing** button in `/settings` → the Stripe Billing Portal opens. Change plan (for example to Creator) and confirm the new plan and credits appear in `/settings` after returning.
6. Cancel the subscription in the portal. Confirm the account keeps its paid plan until `current_period_end`, then returns to Free limits.
7. Simulate a failed payment (`invoice.payment_failed`) and confirm the status updates without deleting the user's files.
8. Sign up with a paid plan picked from `/pricing` and confirm the flow goes signup → Checkout → `/settings`.
9. Repeat steps 1–3 in **live mode** with a real card for the lowest plan, then refund it from Stripe if you wish.

Never ship with test keys in production, and never ship with the webhook secret missing.

## 6. What is not included yet

- In-app invoice history (users use the Billing Portal / Stripe receipts).
- Annual plans, one-time credit packs, coupons in the UI, VAT/tax handling beyond Stripe's own tax settings.
- Email receipts from TrimPulse (Stripe can send receipts if enabled in the Dashboard).
- Refund automation. Refund in the Stripe Dashboard; to remove paid access immediately, cancel the subscription there.

## Security notes

- Card data never touches the TrimPulse server; Checkout and the Billing Portal are hosted by Stripe.
- Webhook handlers verify the Stripe signature against `STRIPE_WEBHOOK_SECRET` and reject unsigned requests.
- The server never trusts a client-sent plan or price: `/api/billing/checkout` accepts only plan ids from `src/lib/plans.ts` and builds the price server-side.
