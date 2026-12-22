# TrimPulse — Production Guide

This guide takes the repository from "builds locally" to "live on your domain with billing". Nothing here was executed for you: deployment needs your hosting account, domain and Stripe keys. The Docker image has not been built inside the build sandbox (no Docker daemon there), so treat the first `docker compose up --build` as the first real test of the image.

> **Not for Cloudflare Workers / Freebuff Sites production.** Workers cannot run native SQLite, FFmpeg, Python or a local disk. The Sites production site at <https://trimpulse-nt40aj.freebuff.site> (and its preview at <https://trimpulse-nt40aj-preview.freebuff.site>) hosts the marketing pages only; see the README. Use a Docker host with a persistent disk for the studio.

## 1. What you need

- A Linux host with Docker (4 vCPU, 8 GB RAM, 40 GB SSD is comfortable; 2 vCPU / 4 GB works for early traffic) **or** a container host that supports a Dockerfile plus a persistent disk (Render, Railway, Fly.io, Hetzner, DigitalOcean App Platform).
- A domain (optional for testing, required for Stripe live mode and cookies over HTTPS).
- A Stripe account (test mode first).
- Optional: an OpenAI API key for LLM-refined clip picks.

Run **one instance only**. The database is SQLite and the job queue lives in the same process; two replicas would race on jobs and files. Scale up by moving to an external store and queue first (see `docs/ARCHITECTURE.md`).

## 2. Deploy with Docker Compose (recommended: any VPS)

On the server:

```bash
# 1. Install Docker Engine + compose plugin for your distro, then:
git clone <your-repo-url> trimpulse && cd trimpulse   # or copy this folder with rsync/scp

# 2. Create the production env file
cat > .env.production <<'EOF'
APP_URL=https://trimpulse.example.com
DATA_DIR=/data
WHISPER_MODEL=base.en
# STRIPE_SECRET_KEY=sk_test_...
# STRIPE_WEBHOOK_SECRET=whsec_...
# ADMIN_EMAILS=you@example.com
# OPENAI_API_KEY=
EOF
chmod 600 .env.production

# 3. Build and start (first build installs Python deps and bakes the Whisper model; allow 5-10 minutes)
docker compose up -d --build

# 4. Check health
curl -s http://127.0.0.1:3000/api/health
docker compose logs -f --tail=100
```

Data lives in the named volume `trimpulse-data` mounted at `/data` (SQLite `app.db`, `uploads/`, `renders/`, `posters/`, `tmp/`).

### TLS reverse proxy (Caddy example)

```
trimpulse.example.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:3000
}
```

Caddy gets certificates automatically. If you use nginx, allow large uploads (`client_max_body_size 3g;`), long request timeouts for uploads (`proxy_read_timeout 600s;`), and pass `Host`/`X-Forwarded-Proto` headers. Then set `APP_URL=https://trimpulse.example.com` and `docker compose up -d` to apply env changes.

### Render / Railway / Fly notes

- Use the repository Dockerfile. Set the same environment variables in the dashboard.
- Attach a persistent disk/volume mounted at `/data` (size 20–50 GB to start). Without a persistent disk, every deploy wipes accounts, uploads and renders.
- Use exactly one instance. Disable zero-downtime multi-instance rollouts if the platform supports that toggle; a brief restart on deploy is fine because the worker cleans up interrupted jobs on boot.
- Memory: at least 4 GB. Transcription loads `base.en` (about 0.5–1 GB RAM per process) and FFmpeg renders use the rest.

## 3. Stripe (test mode first, then live)

Billing stays disabled in the UI until `STRIPE_SECRET_KEY` is set. Plan prices are defined in code (`PLANS` in `src/lib/plans.ts`) and sent to Stripe Checkout as inline `price_data`, so you do **not** need to create products or prices in the Stripe dashboard.

1. In Stripe Dashboard → Developers → API keys, copy the **test** secret key into `STRIPE_SECRET_KEY` (locally in `.env.local`, on the server in `.env.production`). Restart the app.
2. Forward webhooks locally:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```
   Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET` and restart. (On a server, create a webhook endpoint instead, see step 5.)
3. Configure the **Customer portal**: Stripe Dashboard → Settings → Billing → Customer portal. Allow customers to cancel subscriptions, update payment methods and view invoice history. Add your Terms and Privacy URLs (`https://yourdomain/terms`, `/privacy`).
4. Test the flow with test card `4242 4242 4242 4242`, any future date and any CVC:
   - Sign up, open Settings or Pricing, click upgrade to Starter.
   - Pay on Stripe Checkout. You should land on `/settings?checkout=success` and see plan Starter.
   - Open the billing portal from Settings, cancel, confirm the account returns to Free.
   - Trigger a failed renewal (Stripe test clock or card `4000 0000 0000 0341`) and confirm the webhook logs and account state.
5. Go live: activate the Stripe account, create a **live** webhook endpoint `https://YOUR_DOMAIN/api/stripe/webhook` subscribed to:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_failed`

   Put the live secret key and the live endpoint's signing secret in `.env.production`, set `APP_URL=https://YOUR_DOMAIN`, and restart.
6. Known limits of the billing code as shipped: it has not been run against Stripe yet; verify the five webhook events above, the checkout success redirect, the portal redirect, plan changes and the downgrade behavior with real test-mode events before going live. Refunds/cancellations of individual payments are handled in the Stripe dashboard; the account plan follows subscription status from webhooks.

## 4. Accounts and admin

- The **first account that signs up becomes admin**. Create your own account immediately after deploy, before sharing the URL.
- Add more admins with `ADMIN_EMAILS=a@b.com,c@d.com` or by updating `users.role` to `admin`.
- `/admin` shows real metrics from the database: users and plan mix, projects and statuses, clips, renders, credits, optional cost model. It does not collect bank, MRR or churn data — those come from Stripe and your accounting.
- All six plans are self-serve. Studio and Professional use the same Stripe Checkout flow and enforced limits as Starter–Creator. They do not include seats, onboarding or invoicing; do not promise those until built.

## 5. Email (not included)

There is no email sending yet: no verification, password reset, receipts or payment-failure notices. Before charging real customers at any volume, add a transactional provider (for example Resend or Postmark — free tiers cover early volume) and wire: password reset, payment failed, subscription cancelled, export is a nice-to-have. Stripe can send receipts itself if you enable "Successful payments" emails in Stripe settings — do that on day one.

Update `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` with your legal entity, contact email and jurisdiction before launch.

## 6. Operations

### Backups

Back up two things on a schedule: the SQLite database and the `uploads/` + `renders/` + `posters/` folders.

Simple nightly backup on the host (cron, 03:15 UTC), while the container runs:

```bash
docker compose exec -T trimpulse node -e "
const D=require('better-sqlite3');const db=new D('/data/app.db');
db.backup('/data/backup-app.db').then(()=>{db.close();process.exit(0)}).catch(e=>{console.error(e);process.exit(1)});
"
docker run --rm -v trimpulse_trimpulse-data:/data:ro -v /var/backups/trimpulse:/backup alpine \
  tar czf /backup/trimpulse-$(date +%F).tgz -C /data backup-app.db uploads renders
rm -f /data/backup-app.db   # inside the volume; or keep and rotate
```

(Adjust the volume name to `docker volume ls`.) Copy backups off the machine (object storage or another provider) and test a restore once. Temporary files in `tmp/` do not need backup.

### Update the app

```bash
git pull            # or rsync the new code
docker compose up -d --build
```

Running jobs are recovered on boot (interrupted analysis is retried or refunded; interrupted renders are marked failed and can be re-run from the Studio).

### Monitoring

- Health check: `GET /api/health` returns `{ "ok": true }` when the database is reachable. Point your uptime monitor at it.
- Logs: `docker compose logs -f trimpulse`. Watch for `[worker]` errors and 5xx responses.
- Set a billing alert on your hosting account.
- `/admin` is the product-level dashboard (users, plans, uploads, renders, credits, cost estimate).

### Disk and cleanup

Uploads, renders and posters stay until the user deletes a project. Storage quotas per plan are enforced in the app, but check disk usage weekly (`df -h`, `docker system df`). `DATA_DIR/tmp` is cleaned after each job; orphaned files there are safe to delete when no job is running.

## 7. Pre-launch checklist

- [ ] `cp .env.example .env.local` equivalent exists on the server as `.env.production` with strong unique values; `.env.production` is not committed.
- [ ] `APP_URL` is the HTTPS domain; HTTP redirects to HTTPS at the proxy.
- [ ] First account registered by you; `/admin` loads and shows your account.
- [ ] Real upload → analysis → studio edit → export works on the server (watch one full job in the logs).
- [ ] Free plan limits verified (720p, corner mark, 3 clips, 15 credits).
- [ ] Credits refund on a forced failure (stop the worker or upload a video with no audio to see the failure path).
- [ ] Stripe test-mode pass: upgrade, portal, cancel, failed payment; then live keys and live webhook.
- [ ] Stripe receipts enabled in the dashboard, or your own email receipts.
- [ ] Legal pages updated with your entity, contact email and jurisdiction.
- [ ] Backups scheduled and a restore tested.
- [ ] Uptime check on `/api/health`.
- [ ] Trademark and domain clearance done for the TrimPulse name.

## 8. When to change infrastructure

Move off single-box SQLite when any of these becomes true: you need more than one app instance, uploads exceed the disk you can attach, render queues delay analysis by more than a minute at peak, or you add real-time collaboration/team seats. The steps are in `docs/ARCHITECTURE.md` ("Scaling path").
