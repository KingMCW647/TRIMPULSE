# TODO — TrimPulse

Open items after the 22 Dec 2026 redesign (Tact run `artf0753923dd424`, recorded as partial) and the earlier run (`c579808a`).

## Before launch

- [x] Publish the production website on Freebuff Sites (`https://trimpulse-nt40aj.freebuff.site`, marketing pages only; production wording and canonical URLs). The full studio (sign-up, uploads, billing) still needs the items below.
- [ ] Set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `APP_URL` and `SITE_URL`, then run `npm run payments:check` and one test-mode checkout on `/pricing` (see `docs/PAYMENTS.md`). (trimpulse)
- [ ] Deploy the full Node studio to your Docker host with a persistent disk and custom domain. (trimpulse)
- [ ] Have a lawyer review `/privacy`, `/cookies` and `/terms`, and add the operator's legal entity name and address. (trimpulse)
- [ ] Add email delivery for contact messages (messages are stored in SQLite and listed in `/admin`; no email is sent). (trimpulse)
- [ ] Add real testimonials, customer numbers or case studies only when customers agree to be named. None are shown today. (trimpulse)
- [ ] Measure visit-to-signup conversion with real traffic; no analytics are installed and there is no traffic yet. (trimpulse)

## Nice to have

- [x] Publish the new Freebuff Sites preview (`https://trimpulse-nt40aj-preview.freebuff.site`) and unpublish the old preview URL (`untitled-pr33cy-preview`).
- [ ] Password reset flow (no email service connected yet).
- [ ] Re-run Tact `audit_page` once real social proof exists (current live landing: grade A, 90–93/100; remaining findings are missing proof, testimonials and variable preview TTFB).
