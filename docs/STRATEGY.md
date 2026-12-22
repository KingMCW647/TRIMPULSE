# TrimPulse — Strategy, Pricing and Roadmap

_Last updated: 21 December 2026. Competitor prices and API prices are public list prices captured on that date and change often. All revenue, margin and validation targets are hypotheses until real customers test them._

## 1. Market read

The short-form clipping market is crowded at the top and pricey at the entry. The tools creators compare most are OpusClip, Submagic, VEED, Descript, CapCut and Captions. Adjacent tools (InVideo AI, Pictory, Runway, ElevenLabs, HeyGen, Canva) solve generation, voice, avatars or design; they are integrations or later phases, not direct substitutes for a clipping studio.

### Competitor entry plans (public pricing, 21 Dec 2026)

| Product | Entry price | What entry gets | Friction we can remove |
| --- | --- | --- | --- |
| OpusClip Starter | $15/mo | 150 credits (≈ 1 source minute each) | 9:16 only on Starter; 1:1 and 16:9 need Pro |
| Submagic Starter | $19/mo | 45 credits (≈ 15 videos, 2-minute max each) | Credits spent on uploads and individual AI actions |
| VEED Creator | ≈ $25/mo | 500 credits/mo | Credit-per-use meter, no rollover |
| Descript Hobbyist / Creator | ≈ $24 / $35/mo | Transcript-based editing | Priced above entry clip tools; deeper learning curve |
| CapCut Pro | $19.99/mo | General editor + AI tools | Reported price increase of about $103/year; manual editing |
| Captions (Max) | $29.99/mo | AI-powered editing and avatar tools | Highest entry point of the set |

### What the complaints and gaps point to

From public reviews, community threads and pricing pages reviewed during research, the recurring frustrations are:

1. **Opaque credits.** "Credits" are spent on different things (upload minutes, AI actions, exports), so users cannot predict the cost of a video.
2. **Paywalls on basics.** 1080p or non-vertical aspect ratios locked behind higher tiers.
3. **Price changes mid-plan.** Existing users feel punished by jumps.
4. **Clips that miss context.** Picks that start mid-sentence or cut a thought in half erode trust in automation.
5. **Too many switches.** The "all-in-one" promise often means five subscriptions.

### Where TrimPulse competes

- **Simple meter:** 1 credit = 1 uploaded minute. Edits, re-renders, caption styles, music and exports are included. Failed analysis refunds credits. Credits reset monthly, no rollover — stated plainly.
- **Clean entry plan:** $9 Starter includes 1080p, no watermark, all three aspect ratios and all caption styles. This is the sharpest wedge against $15–$29 entry plans.
- **Explained picks:** every clip shows its reasons in plain English and the score is described as a transcript reading, not a virality forecast.
- **Owned compute:** transcription runs locally with an open Whisper model, so there is no per-minute API bill and no user API key. That is what makes $9 work.
- **One workflow done well first:** clipping studio today; adjacent features only when the first one retains users.

## 2. Brand

**TrimPulse** — "trim" + "pulse": trim your long videos to the best moments, and catch the pulse of what lands. The wordmark is uppercase TRIMPULSE: TRIM in white, PULSE in mint (#2EE6A4), with a thin gradient underline. `.com`/social handles should be checked before launch.

Names checked and rejected because they are already used in this space: ClipMint, Clipwright, Cutline, Cutroom, Shortsmith, Roughcut, Excerpt.

> Trademark and domain clearance is a legal step, not a search result. Before spending on brand assets or a domain purchase, run a proper trademark search in your target markets (USPTO, EUIPO, UKIPO) and register the domain. This document does not claim the name is free.

## 3. Pricing hypotheses

1 credit = 1 minute of uploaded source video, rounded up per upload. Editing, re-rendering and exports cost nothing extra. Failed analysis refunds the upload's credits. Credits reset on the 1st of the month; no rollover.

| Plan | Price/mo | Credits | Clips / upload | Max upload | Resolution | Storage | Watermark | Checkout |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Free | $0 | 15 | 3 | 300 MB / 15 min | 720p | 2.5 GB | yes | — |
| Starter | $9 | 120 | 4 | 600 MB / 60 min | 1080p | 25.5 GB | no | Stripe |
| Creator | $19 | 400 | 6 | 1 GB / 120 min | 1080p | 100.5 GB | no | Stripe |
| Pro | $39 | 1000 | 8 | 1.5 GB / 180 min | 1080p | 250.5 GB | no | Stripe |
| Studio | $79 | 2500 | 10 | 2 GB / 240 min | 1080p | 500.5 GB | no | Stripe |
| Agency | $149 | 6000 | 12 | 3 GB / 480 min | 1080p | 1,000.5 GB | no | Stripe |

Deliberate choices:

- **The meter is bounded.** Monthly credits cap compute cost. There is no "unlimited" tier.
- **Free is useful, not unlimited.** 15 minutes is one short video or one test, with a mark and 720p. It is enough to judge quality, not enough to run a channel for free.
- **Upgrades are about volume and upload length**, not about unlocking caption styles or formats. Basic features are never held hostage, because that is a top complaint about competitors.
- **Every paid plan is self-serve (since 22 Dec 2026).** Studio and Agency use the same Stripe Checkout flow and the same server-enforced limits as Starter–Pro. They do not include seats, onboarding or invoicing; do not promise those until they exist.
- **Annual plans and credit packs** are planned for Phase 2 (annual at about 2 months free; credit packs at $5 / 60 minutes with the same margin floor).

## 4. Unit economics

### What was measured in this build

On a 4-shared-vCPU Linux container with Whisper `base.en` (CPU, int8) and FFmpeg from `ffmpeg-static`:

| Operation | Measured |
| --- | --- |
| Transcribe 4:00 of speech (incl. WAV decode) | about 15–20 s wall |
| Analyze 4:00 upload end to end (probe, audio extract, transcribe, score) | about 16–25 s |
| Render 28–32 s clip at 1080×1920 or 720×1280 | 12–14 s |
| Render 32.5 s clip at 720×720 | about 12 s |
| Export size | 2–4.5 MB per 30 s clip |

### Cost model (planning numbers, with a safety buffer)

The buffer (about 5× the measured compute time) covers peak load, retries, free-tier users and idle capacity.

| Cost line | Planning rate | Why |
| --- | --- | --- |
| Analysis compute | $0.005 per source minute | CPU time (Whisper, decode, scoring), failed/retry waste, optional LLM refinement |
| Render compute | $0.0002 per output second | About $0.006 per 30 s clip |
| Storage + egress | ≈ $0.001 per source minute per month | R2/S3-class storage ($0.015/GB-month) with free or cheap egress; 10 MB source + outputs |
| Payments | 2.9% + $0.30 per charge | Stripe standard card rate |
| Fixed | ≈ $45/mo at launch | 4 vCPU / 8 GB app+worker server (about $25–40), domain, backups |

### Margin at full monthly credit usage

Renders assume all credits used and a realistic clip count; even in the extreme case (credits split into the smallest uploads so every upload yields the maximum clips) render cost stays under $0.40 on Starter and under $2 on Agency.

| Plan | Price | Analysis | Renders (typical) | Storage | Stripe | COGS | Gross margin |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Free | $0 | $0.075 | $0.018 | $0.015 | $0 | ≈ $0.11 | n/a (acquisition cost) |
| Starter | $9 | $0.60 | $0.026 | $0.12 | $0.56 | $1.31 | 85% |
| Creator | $19 | $2.00 | $0.038 | $0.40 | $0.85 | $3.29 | 83% |
| Pro | $39 | $5.00 | $0.051 | $1.00 | $1.43 | $7.48 | 81% |
| Studio | $79 | $12.50 | $0.064 | $2.50 | $2.59 | $17.65 | 78% |
| Agency | $149 | $30.00 | $0.077 | $6.00 | $4.62 | $40.70 | 73% (revisit before launch) |

Target band 75–85% is met on Free-through-Studio. Agency is slightly under at full usage (73%) and is now on sale, so revisit its price or credits once real usage is measured (for example $179, or 5,000 credits).

Extreme-render check: Starter credits split into fifteen 8-minute uploads gives 60 clips × 32 s = 1,920 render seconds = $0.38, raising COGS to $1.67 and lowering margin to 81%. Still healthy.

### Stress tests

- **Third-party API fallback** (if local Whisper is ever replaced): OpenAI Whisper $0.006/min + GPT-4o-mini at $0.15/$0.60 per 1M tokens adds about $0.0063/min, i.e. $0.76 on Starter. Starter COGS becomes about $2.07, margin 77%. Deepgram Nova-3 at about $0.0043/min is cheaper still. The credit cap keeps the downside bounded.
- **Abuse and retries:** credit charges happen once per upload; failed analysis refunds automatically; render jobs are deduplicated per clip; media is private to the owner.
- **Free tier cost:** about $0.11 per active free user per month. At a 4% free-to-paid conversion, effective acquisition cost is about $2.75 per paying user — no ad spend required for it to pay for itself.
- **Break-even:** at 82% blended gross margin, about $55 MRR covers the $45 fixed cost (roughly 3–4 paid users).

### Milestones (targets, not forecasts)

| Milestone | Approx. paying customers at $21–24 blended ARPU | Main lever |
| --- | --- | --- |
| Break-even | 3–5 | Launch |
| $1,000 MRR | 40–50 | Activation + conversion on Free |
| $10,000 MRR | 400–500 | Retention, annual plans, referrals |
| $50,000 MRR | 1,800–2,200 | Creator partnerships, SEO, agencies |
| $100,000 MRR | 3,500–4,500 + Agency contracts | Agency tier, seats, API |
| $1M ARR | 10,000+ or higher ARPU mix | Marketplace, teams, API |

## 5. Validation plan

Pricing is a hypothesis. Test it in this order:

1. **Problem interviews (10–15 creators who post at least 3 shorts a week).** Ask what they pay now, what they tried, where clips fail, and how long editing takes. Do not pitch first.
2. **Waitlist / founding offer.** $9 Starter founding price for the first 50 paying users in exchange for feedback. Measures real willingness to pay before ad spend.
3. **Activation metric.** Share of new signups who export at least one clip within 24 hours. Target ≥ 40%. Watch upload → ready → export drop-off per step.
4. **Free-to-paid conversion.** Target ≥ 4% within 30 days. If lower, test more Free credits against a higher clip cap before changing price.
5. **Price tests.** Creator $19 versus $24; Starter 90 versus 120 credits; annual 2 months free. Compare revenue per signup, not conversion alone.
6. **Retention.** Monthly logo churn under 8% for Starter/Creator; check week-4 return rate and credits used in month 2. A plan that is not used will not renew.
7. **Margins.** Track actual cost per account from the admin dashboard's metering and hosting invoices. If COGS passes 25% of revenue for a cohort, cut caps or move that workload to cheaper compute.

Kill or pivot signals: activation under 20% after two onboarding iterations, or month-2 retention under 50% of paid users.

## 6. Growth plan (Phase 2+, not built yet)

Ordered by expected return per hour of work:

1. **Use the product as the funnel.** Every exported clip can carry an optional small mark on Free; publish TrimPulse-made clips on Shorts/TikTok/Reels with a link in bio. The demo clip on the landing page is already produced by TrimPulse.
2. **Comparison and alternative pages.** The landing page already compares public entry plans, dated. Expand into dedicated pages ("TrimPulse vs OpusClip", "Submagic alternatives", etc.) once the product is live and claims can be dated.
3. **Referral credits.** 30 credits to the referrer and 30 to the new user after the first paid charge. Simple, and cheaper than ads.
4. **Affiliate program.** 30% recurring for 12 months, via Stripe coupon codes first, then a partner platform.
5. **Creator partnerships.** Podcasters and coaches with back catalogs. Free Pro months in exchange for a public review; no cash until conversion is measured.
6. **Free standalone tools.** "Clip score" checker for a transcript snippet, or a free SRT restyler. Email capture into the product.
7. **Product Hunt / community launches** once Studio and autosave are battle-tested.
8. **Agency partnerships** once seats and white-label export exist (the Agency plan itself is on sale now).

No paid campaigns until early activation, conversion and retention numbers exist. No claims of guaranteed views or income, ever.

## 7. Roadmap

### Phase 1 — Revenue-ready MVP (this repository)

Auth, uploads, transcript, clip detection with reasons, animated captions (3 styles), 9:16 / 1:1 / 16:9 reframing with focus, trim, music with ducking, autosave, undo/redo, MP4 + cover + SRT export, plans and credit metering, failed-job refunds, Stripe subscription billing (code complete, needs key verification), billing portal, admin metrics, landing / pricing / legal pages, Docker packaging.

Finishing work inside Phase 1 after deployment: Stripe test pass, email receipts and password reset (needs an email provider such as Resend or Postmark), user feedback fixes.

### Phase 2 — Faceless creation and growth

Prompt-to-video generator (script, AI voiceover with paid tiers, stock footage through Pexels/Pixabay at $0, scene-by-scene regeneration), thumbnail studio, brand kits, English + a second language for captions, annual plans and credit packs, referral credits, affiliate tracking, email lifecycle.

### Phase 3 — Automation and publishing

YouTube Data API (incl. Shorts), TikTok Content Posting API, Instagram Graph API (Reels), scheduling and calendar, Channel DNA (saved style, fonts, music preferences, vocab), Creator Autopilot workflows, Content Multiplier (long video → shorts, posts, blog, newsletter, thumbnails), AI editing agent, performance analytics from platform APIs.

### Phase 4 — Expansion

Agency workspaces and seats, white-label exports, template marketplace, public API, multilingual dubbing and voice cloning (consent-based), profit dashboard, Budget Autopilot, enterprise contracts.

## 8. Decision log

| # | Date | Decision | Reason |
| --- | --- | --- | --- |
| D1 | 21 Dec 2026 | Brand **Reelora** (superseded by D13) | Short, pronounceable; other candidates already used. |
| D2 | 21 Dec 2026 | 1 credit = 1 uploaded source minute | Simple, predictable, different from per-action credit systems. |
| D3 | 21 Dec 2026 | Local Whisper (`base.en`, CPU int8) for transcription | No per-minute API bill, no user keys, works on cheap CPU servers. |
| D4 | 21 Dec 2026 | Next.js 16 + SQLite + local disk + in-process worker for MVP | One process to deploy, near-zero fixed cost, easy to back up. Scaling path documented. |
| D5 | 21 Dec 2026 | FFmpeg + ASS subtitles for captions and watermark | One pass render, no drawtext dependency, reliable font shaping. |
| D6 | 21 Dec 2026 | Stripe Checkout with inline `price_data` | Plan changes need no dashboard edits; simpler ops. |
| D7 | 21 Dec 2026 | Phase 1 scope = clipping studio only | Definition of success is a complete upload → clip → edit → export → upgrade loop. |
| D8 | 21 Dec 2026 | Studio and Agency marked "opening soon" (superseded by D12) | Do not sell seats, onboarding or invoicing that do not exist. |
| D9 | 21 Dec 2026 | No "unlimited" tiers, no virality or income promises | Cost control and honesty; credit caps bound COGS. |
| D10 | 21 Dec 2026 | No invented customers, testimonials or metrics | Only real data from the database and real test runs appear in the product. |
| D11 | 21 Dec 2026 | Tact MCP unavailable | No Tact tools were exposed in the build environment; replaced by in-repo docs and checklists. |
| D12 | 22 Dec 2026 | Studio ($79) and Agency ($149) opened for self-serve checkout | User decision. Same Stripe Checkout flow and server-enforced limits as Starter–Pro. No seats, onboarding or invoicing are included. |
| D13 | 22 Dec 2026 | Rebranded to **TRIMPULSE** with a new wordmark logo and mint accent (#2EE6A4) | User decision. Wordmark: TRIM in ink, PULSE in mint, thin gradient underline; favicon is a mint pulse line on black. Domain/trademark check pending (user action). |
