# TrimPulse

**The all-in-one AI editor agent for creators.** Upload one long video and TrimPulse transcribes it, finds the strongest moments, cuts the clips, adds word-timed captions, reframes to 9:16 / 1:1 / 16:9, adds music that ducks under the voice, and exports MP4, SRT and a cover image.

This repository is a **full-stack, multi-page revenue-ready MVP**: a working editor-agent studio, accounts, plans, credits, Stripe Checkout + Billing Portal integration (code complete, not yet run against live Stripe), a SQLite database with a setup script, an admin dashboard with a contact inbox, a multi-page marketing site (landing, features, pricing, blog with RSS, about, FAQ, contact, cookie policy, privacy, terms) and SEO / AEO / GEO groundwork (canonicals, Open Graph, JSON-LD, sitemap, robots, llms.txt). Later phases (faceless video generation, publishing, Channel DNA, Autopilot, Agency workspaces) are specified in [docs/STRATEGY.md](docs/STRATEGY.md) and are **not built yet**.

---

## What works today (verified locally)

- Sign up, log in, log out, sessions, password hashing (scrypt).
- Upload MP4 / MOV / WebM with streaming to disk, duration/size limits per plan, credit metering, storage quota.
- Local speech-to-text with faster-whisper (`base.en`, CPU, int8) and word-level timestamps. No API keys needed.
- Clip detection: sentence-level scoring with plain-English reasons, titles, hooks, descriptions, hashtags. Optional LLM refinement when `OPENAI_API_KEY` is set (off by default).
- Studio editor: video preview with live caption overlay, transport and scrub, trim handles, aspect ratio (9:16, 1:1, 16:9), crop focus, three caption styles (Punch, Clean, Karaoke), caption on/off, caption text editing, three original music beds with automatic ducking, undo/redo, autosave.
- Export through FFmpeg: H.264 + AAC MP4 rendered at plan resolution (720p on Free with a corner mark, 1080p on paid plans), cover JPG, SRT subtitles, copy-ready caption text. Export jobs are deduplicated.
- Private media: `/api/media/...` requires the owner's session and supports HTTP Range requests.
- Billing: Stripe Checkout (subscription), Billing Portal, and webhook handling for subscription lifecycle and failed payments. **Code is written but has not been exercised against Stripe** (no keys in the build environment). Billing UI stays disabled until keys are set.
- Admin dashboard at `/admin` with real database metrics (users, plans, projects, clips, renders, credits, optional cost model). First registered account becomes admin.
- Marketing site (multi-page): landing, features, pricing, blog index, 6 posts and RSS feed, about, FAQ, contact (stored in SQLite and shown in `/admin`), cookie policy, privacy policy, terms of service, sitemap, robots.txt and `/llms.txt`.
- SEO / AEO: canonical URLs, Open Graph and Twitter cards, JSON-LD (Organization, WebSite, SoftwareApplication with offers, FAQPage, BlogPosting, BreadcrumbList, ItemList), answer-first blog and FAQ copy.
- Database setup: `npm run db:setup` creates or upgrades `data/app.db` in place (idempotent, 8 tables). `npm run payments:check` shows which Stripe settings are still missing without printing secret values.
- Signup flow: hero signup form, signup page with plan hand-off (paid plan opens Stripe Checkout right after account creation), consent line, inline validation.
- Cookies: `trimpulse_session` (essential sign-in, 30 days), `trimpulse_cookie_consent` (set when the cookie notice is accepted, 12 months), theme preference in localStorage `trimpulse-theme` (the old key is still read once). The cookie notice banner shows on first visit and can be reopened with "Cookie settings" in the footer.

## What is NOT verified or NOT built

- **Production deployment**: no hosting account or credentials were available. See [docs/PRODUCTION.md](docs/PRODUCTION.md). The Docker image was not built in the build sandbox (no Docker daemon there).
- **Stripe live/test transactions**: checkout, portal and webhook flows need your Stripe keys and one test-mode pass.
- **Optional LLM clip refinement**: implemented behind `OPENAI_API_KEY`, not exercised.
- **Email**: no transactional email (verification, password reset, receipts) and no email notification for contact messages. Password reset is not implemented.
- **Social proof**: no testimonials, customer counts or case studies are shown because none exist yet. Add real ones only when customers opt in (see `TODO.md`).
- **Legal review**: the privacy, cookie and terms pages describe what the code actually does, but a lawyer should review them and add the operator's legal entity details before launch.
- **Phase 2–4 features**: AI video generator, faceless automation, publishing to social platforms, analytics, Channel DNA, Autopilot, Content Multiplier, AI editing agent, thumbnails, marketplace, API. These are roadmap items, not stubs in the product.

## Freebuff Sites (hosted website)

Production URL: <https://trimpulse-nt40aj.freebuff.site>. Preview URL: <https://trimpulse-nt40aj-preview.freebuff.site>. Both run the same OpenNext build on Cloudflare Workers.

- **Live there:** landing, features, pricing, blog and posts, about, FAQ, contact (form disabled on the hosted site), cookie policy, privacy, terms, sitemap, robots.txt, `/llms.txt` and `/blog/rss.xml`. These pages show a "Website only" notice.
- **Not available there:** sign-up, sign-in, uploads, speech-to-text, clip export and billing. `/login` and `/signup` show a notice instead of a form, studio pages redirect to the landing page, and studio API routes return HTTP 503 with `code: "preview_only"`. `/api/health` reports `runtime: "workers-site"`.
- **Why:** the studio needs native SQLite (`better-sqlite3`), FFmpeg, a Python worker and files on disk. A Cloudflare Worker has none of these. The full product needs the Node/Docker host in [docs/PRODUCTION.md](docs/PRODUCTION.md).
- **Version note:** Sites pins `@opennextjs/cloudflare` 1.20.12, which fails with Next.js 16.5, so this repo uses Next.js 16.4.6. Next.js 16.5.2+ has the December 2026 security fixes; move back to 16.5.x on your own Node host (and use OpenNext 1.21.2+ if you use OpenNext there).

## Quick start (local)

Requirements: Node.js 22+ (24 tested), Python 3.10+ with `venv`, ~2 GB free disk for the Whisper model.

```bash
npm install
npm run db:setup          # creates/upgrades data/app.db (also happens on first request)
npm run worker:setup      # creates worker/.venv with faster-whisper
npm run build
npm run start             # http://localhost:3000
```

Open http://localhost:3000, create an account (the first account is admin), upload a video, wait for analysis (about 15–30 s for 4–5 minutes of audio on 4 shared vCPUs), open a clip in the Studio, edit, export.

Development mode: `npm run dev`. Type check: `npm run typecheck`. Payments readiness: `npm run payments:check`.

FFmpeg and ffprobe come from `ffmpeg-static` / `ffprobe-static`; you do not need a system install.

### Environment

Copy `.env.example` to `.env.local` and edit as needed. Everything has a working default except Stripe (billing stays disabled until both Stripe variables are set).

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_URL` | `http://localhost:3000` | Public URL. Used for Stripe redirects and secure cookies. |
| `SITE_URL` | `APP_URL`, then production URL | Public origin used in canonicals, sitemap, robots, RSS and `llms.txt`. Set it to your custom domain in production. |
| `DATA_DIR` | `./data` | SQLite database, uploads, renders, posters, temp files. |
| `WHISPER_MODEL` | `base.en` | `tiny.en`, `base.en` or `small.en`. |
| `PYTHON_BIN` | unset | Python that has faster-whisper. `npm run dev` and `npm run start` put `worker/.venv/bin` first on `PATH`, so the virtualenv from `npm run worker:setup` is used without this variable. |
| `OPENAI_API_KEY` | unset | Enables optional LLM refinement of clip picks. |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model used when refinement is on. |
| `STRIPE_SECRET_KEY` | unset | Enables Checkout and Billing Portal. |
| `STRIPE_WEBHOOK_SECRET` | unset | Verifies webhook events. |
| `ADMIN_EMAILS` | unset | Extra admin emails (comma separated). |
| `HF_HOME` | system cache | Where the Whisper model is cached (Docker image uses `/opt/hf`). |

## Plans (pricing hypothesis)

1 credit = 1 minute of uploaded source video, rounded up per upload. Edits, re-renders and exports are included. Failed analysis refunds credits. Credits reset monthly, no rollover, whatever the billing period.

Paid plans can be billed weekly, monthly or yearly (yearly costs the least per month):

| Plan | Monthly | Weekly | Yearly | Credits / mo | Clips per upload | Export | Max upload | Self-serve |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Free | $0 | — | — | 15 | 3 | 720p + watermark | 300 MB / 15 min | yes |
| Starter | $8 | $2 | $79 | 120 | 4 | 1080p | 600 MB / 60 min | yes |
| Advanced | $17 | $4 | $169 | 400 | 6 | 1080p | 1 GB / 120 min | yes |
| Creator | $35 | $8 | $349 | 1000 | 8 | 1080p | 1.5 GB / 180 min | yes |
| Professional | $59 | $15 | $590 | 2500 | 10 | 1080p | 2 GB / 240 min | yes |
| Studio | $68 | $18 | $690 | 6000 | 12 | 1080p | 3 GB / 480 min | yes |

All six plans are self-serve through Stripe Checkout. Professional and Studio use the same checkout flow and the same server-enforced limits as Starter–Creator; they do not include seats, onboarding or invoicing. Limits live in `src/lib/plans.ts`. Unit economics and the reasoning behind these numbers are in [docs/STRATEGY.md](docs/STRATEGY.md).

## Project layout

```
src/app/            Next.js App Router pages and API routes
  page.tsx          Landing page (AI editor agent)
  features/ about/ faq/ contact/   Marketing pages
  pricing/          Plans and comparison table
  blog/             Blog index, posts and rss.xml
  privacy/ terms/ cookies/         Legal pages
  login/ signup/    Auth pages
  dashboard/        Projects and upload
  studio/[id]/      Clip editor
  settings/         Usage, plan, billing
  admin/            Internal metrics + contact inbox
  sitemap.ts, robots.ts, llms.txt/ SEO and AI-discovery routes
  api/              auth, contact, me, projects, clips, media, billing, stripe/webhook, health
src/components/     UI components (SiteNav, QuickSignupForm, AuthForm, ContactForm, StudioClient, DashboardClient, PricingCards, ...)
src/content/        Copy sources: features.ts, faq.ts, blog.ts
src/lib/            Domain logic
  db.ts, schema.ts  SQLite connection, helpers and idempotent schema
  seo.ts, site.ts   Metadata builders, JSON-LD builders, canonical site URL
  auth.ts           Sessions, password hashing (scrypt)
  plans.ts          Plan definitions and output sizes
  usage.ts          Credits, monthly reset, refunds, storage quota
  detect.ts         Transcript -> ranked clips (heuristics + optional LLM)
  captions.ts       Caption pages, SRT, ASS subtitle generation
  render.ts         FFmpeg filter graph (crop, captions, watermark, audio mix)
  worker.ts         In-process job queue (analyze, render), recovery, refunds
  transcribe.ts     Spawns worker/transcribe.py (faster-whisper)
  runtime.ts        Hosting check (Node server vs hosted Worker site) and hosted-site notice text
  stripe.ts, billing.ts  Subscriptions, checkout, portal, webhook sync
  rate-limit.ts, http.ts, storage.ts, serialize.ts, metrics.ts, music.ts
worker/             transcribe.py + .venv (not committed)
scripts/            setup-worker.sh, make_music.py (synthesizes public/music/*.mp3), db-init.mts, payments-check.mjs
public/             fonts/ (OFL), music/ (original, synthesized), favicon.svg, og.png
docs/               STRATEGY.md, ARCHITECTURE.md, PRODUCTION.md, PAYMENTS.md
Dockerfile, docker-compose.yml
```

## Documentation

- [docs/STRATEGY.md](docs/STRATEGY.md) — market research, brand, pricing hypotheses, unit economics, validation plan, roadmap, decision log.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — how the system works, data model, jobs, security, cost controls, scaling path.
- [docs/PRODUCTION.md](docs/PRODUCTION.md) — how to deploy, configure Stripe, back up, and what to check before launch.
- [docs/PAYMENTS.md](docs/PAYMENTS.md) — what is already built for billing, how to turn Stripe on, and the test checklist.

## Assets and licenses

- Fonts in `public/fonts`: Anton, Barlow Condensed, Inter Tight, Instrument Serif, Newsreader — SIL Open Font License (license files included).
- Music beds in `public/music`: original tracks synthesized with `scripts/make_music.py`. No third-party samples.

## Tooling note

The UI/UX redesign, copy structure and page audits were run through Tact MCP (design spec, before/after page audits, verify-fix loop, run finish). Open items live in `TODO.md` and the docs above.
